import { expect, test } from "@playwright/test";
import { handleContact } from "../lib/contact-server";
import { personal, projects, techGroups } from "../lib/portfolio";

const origin = "http://localhost:3000";
const inquiry = {
  name: "Test Visitor",
  email: "visitor@example.test",
  type: "Project Inquiry",
  message: "I’d like to discuss a demo project.",
  website: "",
};
const fakeEnv = {
  RESEND_API_KEY: "fixture-resend-token",
  CONTACT_FROM_EMAIL: "contact@example.test",
  UPSTASH_REDIS_REST_URL: "https://fixture.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "fixture-redis-token",
  CONTACT_RATE_LIMIT_SECRET: "fixture-secret-for-contact-tests-only",
  VERCEL: "1",
};

function request(payload: unknown, headers: Record<string, string> = {}) {
  return new Request(`${origin}/api/contact`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}

test("contact handler validates requests and fails closed when protection is unavailable", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls++;
    throw Error("Network disabled in test");
  };
  for (const [payload, headers, status] of [
    [{ ...inquiry, email: "invalid" }, {}, 422],
    [{ ...inquiry, name: "" }, {}, 422],
    [{ ...inquiry, email: "visitor@example.test\r\nBCC: another@example.test" }, {}, 422],
    [{ ...inquiry, website: "spam" }, {}, 400],
    [{ ...inquiry, message: "a".repeat(17_000) }, {}, 413],
    [inquiry, { Origin: "https://elsewhere.example.test" }, 403],
    [inquiry, { "Content-Type": "text/plain" }, 415],
  ] as const) {
    expect((await handleContact(request(payload, headers), fakeEnv, fetcher)).status).toBe(status);
  }
  expect((await handleContact(request(inquiry), {}, fetcher)).status).toBe(503);
  expect(calls).toBe(0);
  const failed = await handleContact(request(inquiry), fakeEnv, fetcher);
  expect(failed.status).toBe(503);
  expect(calls).toBe(1);
  expect(await failed.text()).not.toContain("fixture");
});

test("durable limiter and mocked provider gate contact acceptance and retries", async () => {
  let limited = 47;
  let deliveryStatus = 200;
  const deliveries: Array<{ key: string | null; body: Record<string, unknown> }> = [];
  const send: typeof fetch = async (target, data) => {
    if (target === fakeEnv.UPSTASH_REDIS_REST_URL) {
      const command = JSON.parse(String(data?.body));
      expect(command[0]).toBe("EVAL");
      expect(command[3]).not.toContain("203.0.113.1");
      return Response.json({ result: limited });
    }
    expect(target).toBe("https://api.resend.com/emails");
    deliveries.push({
      key: new Headers(data?.headers).get("Idempotency-Key"),
      body: JSON.parse(String(data?.body)),
    });
    return Response.json(
      deliveryStatus === 200 ? { id: "fixture-email-id" } : { message: "provider details" },
      { status: deliveryStatus },
    );
  };
  const invoke = () =>
    handleContact(request(inquiry, { "x-vercel-forwarded-for": "203.0.113.1" }), fakeEnv, send);
  const blocked = await invoke();
  expect(blocked.status).toBe(429);
  expect(blocked.headers.get("retry-after")).toBe("47");
  expect(deliveries).toHaveLength(0);
  limited = 0;
  deliveryStatus = 502;
  const failed = await invoke();
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain("provider details");
  deliveryStatus = 200;
  const accepted = await invoke();
  expect(await accepted.json()).toEqual({ accepted: true });
  expect(deliveries[0].key).toMatch(/^portfolio\/[0-9a-f]{64}$/);
  expect(deliveries[1].key).toBe(deliveries[0].key);
  expect(deliveries[1].body).toMatchObject({
    from: fakeEnv.CONTACT_FROM_EMAIL,
    to: [personal.email],
    reply_to: inquiry.email,
  });
});

test("contact form validates fields and opens a complete WhatsApp draft", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let emailRequests = 0;
  let drafts = 0;
  await page.route("**/api/contact", async (route) => {
    emailRequests++;
    return route.fulfill({ json: { available: false } });
  });
  await page.route("https://wa.me/**", async (route) => {
    drafts++;
    return route.fulfill({ body: "WhatsApp draft intercepted" });
  });
  await page.goto("/#contact");
  const form = page.getByRole("form", { name: "Let’s start a conversation." });
  const send = form.getByRole("button", { name: "Send Inquiry" });
  await send.click();
  const name = form.getByLabel("Full name");
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await name.fill(inquiry.name);
  const email = form.getByLabel("Email address");
  await expect(email).toHaveCSS("cursor", "text");
  await email.fill("invalid");
  await form.getByLabel("Inquiry type").selectOption(inquiry.type);
  const message = form.getByLabel("Message");
  const draftMessage = "I'd like to discuss a café site & booking.\nCan we talk tomorrow? 👋";
  await message.fill(draftMessage);
  await send.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(message).toHaveValue(draftMessage);
  expect(drafts).toBe(0);

  await email.fill(inquiry.email);
  await Promise.all([page.waitForURL("https://wa.me/**"), send.press("Enter")]);
  const url = new URL(page.url());
  expect(url.pathname).toBe("/919510300945");
  expect(url.searchParams.get("text")).toContain(
    `Full name: ${inquiry.name}\nEmail address: ${inquiry.email}\nInquiry type: ${inquiry.type}\n\nMessage:\n${draftMessage}`,
  );
  expect(drafts).toBe(1);
  expect(emailRequests).toBe(0);
});

test("featured links, hero spacing, narrow layout and staging headers", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        return kind === "webgl2" ? null : Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  const response = await page.goto("/");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  const requestOrigin = new URL(page.url()).origin;
  const rejectedTrap = await page.request.post("/api/contact", {
    headers: { Origin: requestOrigin },
    data: { ...inquiry, website: "filled" },
  });
  expect(rejectedTrap.status()).toBe(400);
  for (const project of projects) {
    const link = page.getByRole("link", {
      name: `Visit website for ${project.name} (opens in a new tab)`,
    });
    await expect(link).toHaveAttribute("href", project.url);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  for (const width of [320, 375, 390, 430, 768, 1024, 1366, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 820 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    if (width >= 1000) {
      const gap = await page.evaluate(() => {
        const box = (name: string) => document.querySelector(name)!.getBoundingClientRect();
        return box(".hero-scroll").top - box(".hero-actions").bottom;
      });
      expect(gap).toBeGreaterThan(24);
    }
  }
  await page.goto("/page-that-does-not-exist");
  await expect(page.getByRole("heading", { name: "Page unavailable." })).toBeVisible();
  await page.getByRole("link", { name: "Back to portfolio" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("stack travel gives each category a balanced interval and manual selection holds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/#stack");
  await expect
    .poll(() =>
      page.locator("#stack").evaluate((section) => {
        const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        return Math.abs(section.getBoundingClientRect().top - offset);
      }),
    )
    .toBeLessThan(3);
  const track = page.locator(".stack-track[data-scroll='enabled']");
  const composition = track.locator(".stack-composition");
  await expect(composition).toHaveAttribute("data-category", "Frontend");
  const travel = await track.evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));
  expect(travel).toBeGreaterThanOrEqual(400);
  const move = (index: number) =>
    track.evaluate(
      (node, part) => {
        const content = node.querySelector<HTMLElement>(".stack-composition")!;
        const start =
          scrollY + node.getBoundingClientRect().top - parseFloat(getComputedStyle(content).top);
        window.scrollTo({
          top: start + parseFloat(getComputedStyle(node).paddingBottom) * part,
          behavior: "instant",
        });
      },
      (index + 0.5) / techGroups.length,
    );
  for (const index of [0, 1, 2, 3, 4, 5, 2, 0]) {
    await move(index);
    await expect(composition).toHaveAttribute("data-category", techGroups[index].name);
  }
  await composition.getByRole("button", { name: "Databases", exact: true }).click();
  await move(4);
  await expect(composition).toHaveAttribute("data-category", "Databases");
  const follow = composition.getByRole("button", { name: "Follow scroll" });
  await follow.evaluate((button) => button.focus({ preventScroll: true }));
  await follow.press("Enter");
  await expect(composition).toHaveAttribute("data-category", "Integrations");
  const following = await page.evaluate(() => scrollY);
  await page.keyboard.press("Control+k");
  const command = page.getByRole("textbox", { name: "Search destinations" });
  await command.fill("light mode");
  await command.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(composition).toHaveAttribute("data-category", "Integrations");
  await expect(follow).toHaveAttribute("aria-pressed", "true");
  expect(Math.abs((await page.evaluate(() => scrollY)) - following)).toBeLessThan(2);
});

test("pointer spotlight follows the mouse and respects reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto("/#contact");
  await page.waitForFunction(() =>
    document.querySelector<HTMLElement>(".atmosphere")?.style.getPropertyValue("--ambient-color"),
  );
  const atmosphere = page.locator(".atmosphere");
  await page.mouse.move(250, 360);
  await expect(atmosphere).toHaveAttribute("data-spotlight", "on");
  await page.mouse.move(1050, 430);
  await expect
    .poll(() =>
      atmosphere.evaluate((node) =>
        parseFloat((node as HTMLElement).style.getPropertyValue("--light-x")),
      ),
    )
    .toBeGreaterThan(1000);
  await page.getByLabel("Email address", { exact: true }).hover();
  await expect(page.getByLabel("Email address", { exact: true })).toHaveCSS("cursor", "text");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(atmosphere).toHaveAttribute("data-spotlight", "off");
});

test("the stack shows the selected logo in the center with and without WebGL", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#stack");

  const stack = page.locator("#stack");
  const stage = stack.locator(".stack-stage");
  const core = stage.locator(".stack-core-logo");
  async function expectLogo(name: string) {
    const selected = stack.getByRole("button", { name, exact: true });
    await expect(selected).toHaveAttribute("aria-pressed", "true");
    const path = await selected.locator("svg path").getAttribute("d");
    expect(path).toBeTruthy();
    await expect(core.locator("svg")).toBeVisible();
    await expect(core.locator("svg path")).toHaveAttribute("d", path!);
  }

  await expect(stage).toHaveAttribute("data-renderer", "webgl", { timeout: 25000 });
  await expectLogo("HTML5");
  await stack.getByRole("button", { name: "React.js", exact: true }).click();
  await expectLogo("React.js");
  await stack.getByRole("button", { name: "Backend", exact: true }).click();
  await expectLogo("Node.js");
  await stack.getByRole("button", { name: "REST APIs", exact: true }).click();
  await expect(core.locator(".tech-initial")).toHaveText("RE");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(stage).toHaveAttribute("data-renderer", "preview");
  await stack.getByRole("button", { name: "Frontend", exact: true }).click();
  await expectLogo("HTML5");
});
