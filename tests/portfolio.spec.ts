import { expect, test, type Locator, type Page } from "@playwright/test";

const studies = [
  ["BEIGE AI", "beige-ai", "https://beige.app/"],
  [
    "Ayurved College Management System",
    "ayurved-college-management",
    "https://apm.nextgengurukul.com/",
  ],
  ["AyuManager Pro", "ayumanager-pro", "https://www.ayumanagerpro.com/"],
  ["Shreeji Furniture", "shreeji-furniture", "https://shreeji-furniture-xi.vercel.app/"],
];

function browserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(`${message.text()} ${message.location().url}`.trim());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function assertNoOverflow(page: Page) {
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
}

async function frameDifference(page: Page, first: Buffer, second: Buffer) {
  const frames = [first, second].map((frame) => frame.toString("base64"));
  return page.evaluate(async (frames) => {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 108;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const raster = await Promise.all(
      frames.map(async (frame) => {
        const image = new Image();
        image.src = "data:image/png;base64," + frame;
        await image.decode();
        return image;
      }),
    );
    const pixels = raster.map((image) => {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    });
    const difference = pixels[0].reduce(
      (sum, channel, i) => sum + Math.abs(channel - pixels[1][i]),
      0,
    );
    return difference / pixels[0].length;
  }, frames);
}

function visualFrame(stage: Locator) {
  return stage.screenshot({
    style: ".atmosphere-field, .custom-cursor { visibility: hidden !important; }",
  });
}

test("desktop smooth scroll works over the inline studio and respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis-active\b/);

  const studio = page.getByRole("dialog", { name: "Developer workspace" });
  await expect(studio).toBeVisible();
  expect(await studio.evaluate((element) => element.matches(":modal"))).toBe(false);
  await studio.locator(".studio-display").hover();
  await page.mouse.wheel(0, 240);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(120);

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page).toHaveURL(/#work$/);
  const work = page.locator("#work");
  await expect(work.getByRole("heading", { level: 2 })).toBeFocused();
  await expect
    .poll(() =>
      work.evaluate((element) => {
        const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        return Math.abs(element.getBoundingClientRect().top - offset);
      }),
    )
    .toBeLessThan(3);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis-active\b/);
});

async function findTarget(
  page: Page,
  point: (x: number, y: number) => { x: number; y: number },
  x: number,
  y: number,
  label: string,
) {
  const hint = page.locator(".studio-hint");
  for (const [dx, dy] of [
    [0, 0],
    [0, -0.028],
    [0, 0.028],
    [-0.035, 0],
    [0.035, 0],
    [-0.03, -0.035],
    [0.03, -0.035],
    [-0.03, 0.035],
    [0.03, 0.035],
    [0, -0.057],
    [0, 0.057],
  ]) {
    const location = point(x + dx, y + dy);
    await page.mouse.move(location.x, location.y);
    const correct = (await hint.textContent({ timeout: 170 }).catch(() => "")) === label;
    if (correct) return location;
  }
  throw new Error("Could not find physical workspace target: " + label);
}

test("desktop workspace supports drag, reset, object actions and monitor navigation", async ({
  page,
}) => {
  const errors = browserErrors(page);
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.addInitScript(() => sessionStorage.setItem("portfolio-studio-seen", "1"));
  await page.goto("/");
  await expect(page.locator('.studio[data-mode="live"]')).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeHidden();
  const stage = page.locator(".studio-display");
  const bounds = (await stage.boundingBox())!;
  const point = (x: number, y: number) => ({
    x: bounds.x + bounds.width * x,
    y: bounds.y + bounds.height * y,
  });
  const dragFrom = point(0.48, 0.73);
  const dragTo = point(0.64, 0.66);
  const initial = await visualFrame(stage);
  await page.mouse.move(dragFrom.x, dragFrom.y);
  await page.mouse.down();
  await page.mouse.move(dragTo.x, dragTo.y, { steps: 4 });
  await page.mouse.up();
  expect(await frameDifference(page, initial, await visualFrame(stage))).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect
    .poll(async () => frameDifference(page, initial, await visualFrame(stage)), { timeout: 15_000 })
    .toBeLessThan(0.8);
  const lampPosition = await findTarget(page, point, 0.65, 0.33, "Turn desk lamp off");
  await page.mouse.click(lampPosition.x, lampPosition.y);
  await page.getByText("Studio controls", { exact: true }).click();
  const lamp = page.getByRole("button", { name: "Desk lamp", exact: true });
  const tower = page.getByRole("button", { name: "Tower lighting", exact: true });
  const keyboard = page.getByRole("button", { name: "Keyboard activity", exact: true });
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await tower.click();
  await expect(tower).toHaveAttribute("aria-pressed", "false");
  await tower.click();
  await keyboard.click();
  await expect(keyboard).toHaveAttribute("aria-pressed", "true");
  await keyboard.click();
  await keyboard.press("Escape");
  await expect(page.getByText("Studio controls", { exact: true })).toBeFocused();
  await assertNoOverflow(page);
  await page.mouse.move(point(0.86, 0.7).x, point(0.86, 0.7).y);
  await expect(page.locator(".custom-cursor")).toHaveAttribute("data-visible", "true");
  await expect(page.locator(".custom-cursor")).toHaveCSS("pointer-events", "none");
  await page.getByRole("button", { name: "Monitors", exact: true }).click();
  await expect(page.getByRole("button", { name: "Monitors", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(async () => frameDifference(page, initial, await visualFrame(stage)))
    .toBeGreaterThan(2);

  const studio = page.locator(".studio");
  await expect(studio).toHaveAttribute("data-camera", "manual");
  await page.mouse.move(30, 430);
  const cursor = page.locator(".custom-cursor");
  await expect(cursor).toHaveAttribute("data-visible", "true");
  await page.mouse.wheel(0, 280);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(210);
  await expect(studio).toHaveAttribute("data-camera", "manual");
  await expect(cursor).toHaveAttribute("data-visible", "true");
  await page.getByRole("button", { name: "Follow scroll", exact: true }).first().click();
  await expect(studio).toHaveAttribute("data-camera", "auto");
  await page.evaluate(() => window.scrollTo({ top: 470, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(470);
  await expect
    .poll(async () => Number(await studio.getAttribute("data-story-frame")), { timeout: 10000 })
    .toBeGreaterThan(65);
  await page.evaluate(() => window.scrollTo({ top: 280, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(280);
  await expect
    .poll(async () => Number(await studio.getAttribute("data-story-frame")), { timeout: 10000 })
    .toBeLessThan(64);
  await expect
    .poll(async () => Number(await studio.getAttribute("data-story-frame")))
    .toBeGreaterThan(24);
  const forwardFrame = Number(await studio.getAttribute("data-story-frame"));
  await page.mouse.move(28, 440);
  await page.mouse.wheel(0, -220);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(200);
  await expect
    .poll(async () => Number(await studio.getAttribute("data-story-frame")))
    .toBeLessThan(forwardFrame - 8);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect
    .poll(async () => Number(await studio.getAttribute("data-story-frame")))
    .toBeLessThan(12);

  const track = page.locator(".stack-track");
  await track.evaluate((element) => {
    const pin = element.querySelector<HTMLElement>(".stack-composition")!;
    const start =
      element.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(pin).top);
    window.scrollTo({
      top: start + (element.clientHeight - pin.clientHeight) * 0.83,
      behavior: "instant",
    });
  });
  await expect(page.locator('.stack-stage[data-renderer="webgl"]')).toBeVisible({
    timeout: 20_000,
  });
  const stack = page.locator(".stack-composition");
  await expect(stack).toHaveAttribute("data-category", /Integrations|Mobile Development/);
  await page.mouse.wheel(0, -285);
  await expect(stack).toHaveAttribute("data-category", /Frontend|Backend|Databases/);
  await page.getByRole("button", { name: "Databases" }).click();
  await page.getByRole("button", { name: "MongoDB" }).click();
  await expect(page.getByRole("heading", { name: "MongoDB" })).toBeVisible();
  const artwork = page.locator(".project-feature-art").first();
  await artwork.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await expect
    .poll(async () => {
      const project = await artwork.boundingBox();
      const x = project!.x + project!.width * 0.6;
      const y = project!.y + project!.height * 0.4;
      return page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.id, [x, y]);
    })
    .toBe("study-beige-ai");
  const project = await artwork.boundingBox();
  await page.mouse.move(project!.x + project!.width * 0.6, project!.y + project!.height * 0.4);
  await expect(page.locator(".cursor-label")).toHaveText("VIEW PROJECT");

  for (const [label, id, x, y] of [
    ["Projects", "work", 0.38, 0.43],
    ["Technology stack", "stack", 0.515, 0.43],
    ["About me", "about", 0.65, 0.425],
  ] as const) {
    await page.goto("/");
    await expect(page.locator('.studio[data-mode="live"]')).toBeVisible({ timeout: 40_000 });
    await page.mouse.move(2, 75);
    const location = await findTarget(page, point, x, y, label);
    await page.mouse.click(location.x, location.y);
    await expect(page).toHaveURL(new RegExp("#" + id + "$"));
    await expect(page.locator("#" + id + " h2")).toBeFocused();
  }

  const timing = await page.evaluate(() => {
    const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    return {
      paint: performance
        .getEntriesByType("paint")
        .map(({ name, startTime }) => ({ name, timeMs: Math.round(startTime) })),
      domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd),
      jsTransferBytes: performance
        .getEntriesByType("resource")
        .filter(
          (resource): resource is PerformanceResourceTiming =>
            resource instanceof PerformanceResourceTiming && resource.name.endsWith(".js"),
        )
        .reduce((total, resource) => total + resource.transferSize, 0),
    };
  });
  console.log("Local unthrottled desktop timing", timing);
  expect(errors).toEqual([]);
});

test("public project captures, contact links and case-study routes", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, kind: string, ...options: unknown[]) {
        if (kind === "webgl2") return null;
        return Reflect.apply(getContext, this, [kind, ...options]);
      },
    });
  });
  const errors = browserErrors(page);
  await page.goto("/");
  await expect(page.locator('.studio[data-mode="fallback"]')).toBeVisible();
  const poster = page.locator(".studio-poster");
  await expect(poster).toHaveCSS("background-image", /studio-preview\.webp/);
  const posterUrl = new URL("/studio-preview.webp", page.url());
  expect((await page.request.get(posterUrl.href)).ok()).toBe(true);
  await expect(
    page.getByRole("link", { name: "Send an email to parthpanchal.tech@gmail.com" }),
  ).toHaveAttribute("href", "mailto:parthpanchal.tech@gmail.com");
  const whatsapp = new URL(
    (await page.getByRole("link", { name: "Chat on WhatsApp" }).getAttribute("href"))!,
  );
  expect(whatsapp.pathname).toBe("/919510300945");
  expect(whatsapp.searchParams.get("text")).toContain("I came across your developer portfolio");
  await expect(page.getByRole("link", { name: "+91 9510300945" })).toHaveAttribute(
    "href",
    "tel:+919510300945",
  );
  await page.getByText("Studio controls", { exact: true }).click();
  await page
    .getByLabel("Workspace controls")
    .getByRole("link", { name: "Technology stack", exact: true })
    .click();
  await expect(page).toHaveURL(/#stack$/);
  await page.getByRole("button", { name: "Databases" }).click();
  await page.getByRole("button", { name: "MySQL", exact: true }).click();
  await expect(page.getByRole("heading", { name: "MySQL" })).toBeVisible();

  for (const width of [375, 390, 768, 1024, 1366, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await assertNoOverflow(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });

  const roles = page.locator("#experience article");
  await expect(roles).toHaveCount(2);
  await expect(roles.nth(0)).toContainText("Shambhavi Technovation");
  await expect(roles.nth(0)).toContainText("MERN Stack Developer");
  await expect(roles.nth(0)).toContainText("Present");
  await expect(roles.nth(0)).toContainText("Developer & Product Owner for AyuManager Pro");
  await expect(roles.nth(1)).toContainText("Revurge");
  await expect(roles.nth(1)).toContainText("Full-Stack Developer");
  await expect(roles.nth(1)).toContainText("Present");
  await expect(roles.nth(1).getByRole("link", { name: "Company website" })).toHaveAttribute(
    "href",
    "https://revurge.com/",
  );

  for (const [name, slug, url] of studies) {
    await page.getByRole("link", { name: `View case study for ${name}` }).click();
    await expect(page).toHaveURL(new RegExp(`/projects/${slug}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name + ".");
    await expect(page.getByRole("link", { name: "Visit website" })).toHaveAttribute("href", url);
    if (slug === "ayumanager-pro") {
      await expect(page.getByRole("link", { name: "Shambhavi Technovation" })).toHaveAttribute(
        "href",
        "/#shambhavi",
      );
    }
    if (slug === "beige-ai") {
      await expect(page.getByRole("link", { name: "Revurge", exact: true })).toHaveAttribute(
        "href",
        "/#revurge",
      );
    }
    const tabs = page.getByRole("tablist").getByRole("tab");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await tabs.first().press("ArrowRight");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    const screenshot = page.locator(".gallery-capture img");
    await screenshot.scrollIntoViewIfNeeded();
    await expect
      .poll(() => screenshot.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(100);
    await page.getByRole("button", { name: "Enlarge project screenshot" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Zoom in" }).click();
    await expect(dialog.locator("output")).toHaveText("125%");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Enlarge project screenshot" })).toBeFocused();
    await page.getByRole("link", { name: "Back to projects", exact: true }).click();
    await expect(page).toHaveURL(/\/(?:#stack|#work)?$/);
    await expect(page.getByRole("link", { name: `View case study for ${name}` })).toBeFocused();
  }
  expect(errors).toEqual([]);
});

test("stationary pointer refreshes across scroll and project navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const cursor = page.locator(".custom-cursor");
  const locator = page.locator(".project-feature-art").first();
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const x = box!.x + box!.width * 0.45;
  const y = box!.y + Math.min(box!.height * 0.38, 300);
  await page.mouse.move(x, y);
  await expect(cursor).toHaveAttribute("data-kind", "project");
  const sourceY = await page.evaluate(() => scrollY);
  const targetLink = () =>
    page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.id, [x, y]);
  await expect.poll(targetLink).toBe("study-beige-ai");
  await page.mouse.wheel(0, 650);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(sourceY + 500);
  await expect(cursor).toHaveAttribute("data-visible", "true");
  expect(
    await page.evaluate(
      ([x, y]) => getComputedStyle(document.elementFromPoint(x, y)!).cursor,
      [x, y],
    ),
  ).toBe("none");
  await page.mouse.wheel(0, -650);
  await expect.poll(targetLink).toBe("study-beige-ai");
  await expect(cursor).toHaveAttribute("data-kind", "project");
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/beige-ai$/);
  await expect(cursor).toHaveAttribute("data-visible", "true");
  await page.getByRole("button", { name: "Enlarge project screenshot" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Zoom in" }).hover();
  await expect(dialog.locator(".custom-cursor")).toHaveAttribute("data-visible", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("body > .custom-cursor")).toBeAttached();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(cursor).toBeHidden();
});

test("graphics preference, request trace and browser Back preserve their state", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("Studio controls", { exact: true }).click();
  await page.getByLabel("Graphics quality").selectOption("performance");
  await expect(page.locator(".studio")).toHaveAttribute("data-quality", "low");
  await page.reload();
  await page.getByText("Studio controls", { exact: true }).click();
  await expect(page.getByLabel("Graphics quality")).toHaveValue("performance");
  await page.getByText("Studio controls", { exact: true }).click();

  const architecture = page.locator("#architecture");
  await architecture.getByRole("button", { name: "Simulate request" }).click();
  const stages = architecture.getByRole("list", { name: "Request stages" });
  await expect(
    stages.locator('li:first-child:is([aria-current="step"], [data-complete="true"])'),
  ).toHaveText("Frontend");
  await expect(stages.locator('[aria-current="step"]')).toHaveText("Respond", { timeout: 12000 });
  await architecture.getByRole("button", { name: "Integrations" }).click();
  await expect(architecture.getByRole("heading", { name: "Integrations" })).toBeVisible();

  const project = page.getByRole("link", { name: "View case study for AyuManager Pro" });
  await project.click();
  await expect(page).toHaveURL(/ayumanager-pro$/);
  await page.goBack();
  await expect(project).toBeFocused();
});

test("live demos, command menu, and contact copy", async ({ page, context, request }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = browserErrors(page);
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const quick = page.getByRole("dialog", { name: "Go to" });
  await expect(quick).toBeVisible();
  await quick.getByRole("textbox", { name: "Search destinations" }).fill("developer lab");
  await quick.getByRole("textbox", { name: "Search destinations" }).press("Enter");
  await expect(page).toHaveURL(/#lab$/);
  await expect(quick).toBeHidden();
  const lab = page.locator("#lab");
  const cards = lab.getByRole("article");
  await expect(cards).toHaveCount(2);
  await expect(lab.getByRole("tablist")).toHaveCount(0);
  await expect(lab.getByRole("heading", { name: "Terrain study" })).toHaveCount(0);

  const apiToggle = cards.filter({ hasText: "Try an API" }).getByRole("button", { name: "Try it" });
  await expect(apiToggle).toHaveAttribute("aria-expanded", "true");
  const api = lab.getByRole("region", { name: "Try an API demo" });
  const stage = api.locator(".api-visual-stage");
  await expect(stage).toHaveAttribute("data-stage", "idle");
  await expect(stage.locator("canvas")).toHaveCount(0);
  for (const node of ["Browser", "Server", "Database"]) {
    await expect(stage.getByText(node, { exact: true })).toBeVisible();
  }
  const actions = api.getByRole("group", { name: "API actions" });
  const preview = api.locator(".response-window");
  for (const [label, status, sample] of [
    [/Get patients/, "200", "PT-101"],
    [/Create booking/, "201", "APT-408"],
    [/Check slots/, "200", "09:30 AM"],
    [/Cancel visit/, "200", "Cancelled"],
  ] as const) {
    const action = actions.getByRole("button", { name: label });
    await action.click();
    await expect(action).toHaveAttribute("aria-pressed", "true");
    await expect(stage).toHaveAttribute("data-stage", "done");
    await expect(preview).toContainText(`HTTP ${status}`);
    await expect(preview).toContainText(sample);
  }
  await api.getByRole("button", { name: "Close demo" }).click();
  await expect(api).toBeHidden();
  await expect(apiToggle).toHaveAttribute("aria-expanded", "false");
  await apiToggle.click();
  await expect(stage).toHaveAttribute("data-stage", "idle");

  for (const [id, status, expected] of [
    ["studio-light", 200, "studio-light"],
    ["missing-record", 404, "not_found"],
    ["invalid id", 422, "invalid_id"],
  ] as const) {
    const response = await request.get("/api/lab/requests", { params: { id } });
    expect(response.status()).toBe(status);
    expect(await response.text()).toContain(expected);
  }

  await cards
    .filter({ hasText: "Book an Appointment" })
    .getByRole("button", { name: "Try it" })
    .click();
  const booking = lab.getByRole("region", { name: "Book an Appointment demo" });
  await expect(api).toBeHidden();
  const pass = booking.locator(".booking-summary");
  await expect(pass).toContainText("Clinic Pass / Token #A-14");
  const stepper = booking.getByRole("list", { name: "Appointment flow stages" });
  const currentStep = stepper.locator('[aria-current="step"] .booking-label');
  await expect(currentStep).toHaveText("Requested");
  for (const [action, status] of [
    ["Confirm appointment", "Confirmed"],
    ["Start consultation", "Consultation"],
    ["Move to billing", "Billing"],
    ["Mark as done", "Done"],
  ]) {
    await booking.getByRole("button", { name: action, exact: true }).click();
    await expect(currentStep).toHaveText(status);
    await expect(pass.locator(".booking-badge")).toHaveText(status);
  }
  await expect(booking.locator(".booking-stage-title")).toHaveText("Done");
  await booking.getByRole("button", { name: "Reset flow" }).click();
  await expect(booking.locator(".booking-stage-title")).toHaveText("Requested");

  await page.getByRole("button", { name: "Copy email" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "parthpanchal.tech@gmail.com",
  );
  expect(errors).toEqual([]);
});

test("mobile touch layout, reduced motion and keyboard menu", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = browserErrors(page);
  await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3100");
  await expect(page.locator('.studio[data-mode="live"][data-quality="low"]')).toBeVisible({
    timeout: 40_000,
  });
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeHidden();
  expect(await page.locator("html").evaluate((node) => getComputedStyle(node).scrollBehavior)).toBe(
    "auto",
  );
  await assertNoOverflow(page);

  const stage = page.locator(".studio-display");
  const start = await stage.screenshot();
  const box = (await stage.boundingBox())!;
  const session = await context.newCDPSession(page);
  const y = Math.round(box.y + box.height * 0.68);
  const x = Math.round(box.x + box.width * 0.44);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (const delta of [15, 35, 65, 100]) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + delta, y }],
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect(await frameDifference(page, start, await stage.screenshot())).toBeGreaterThan(1);

  const menu = page.getByRole("button", { name: "Open menu" });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.tap();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Education" })
    .tap();
  await expect(page).toHaveURL(/#education$/);
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeHidden();
  await expect(page.locator(".custom-cursor")).toBeHidden();
  expect(errors).toEqual([]);
  await context.close();
});

test("daylight relights the same live workspace and retains its manual camera and lamp", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.addInitScript(() => sessionStorage.setItem("portfolio-studio-seen", "1"));
  await page.goto("/");
  const studio = page.locator('.studio[data-mode="live"]');
  await expect(studio).toBeVisible({ timeout: 40_000 });
  const stage = studio.locator(".studio-display");
  const canvas = await stage.locator("canvas").elementHandle();
  const monitors = page.getByRole("button", { name: "Monitors", exact: true });
  await monitors.click();
  await expect(studio).toHaveAttribute("data-camera", "manual");
  await page.getByText("Studio controls", { exact: true }).click();
  const lamp = page.getByRole("button", { name: "Desk lamp", exact: true });
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await page.waitForTimeout(600);
  const midnight = await visualFrame(stage);

  const theme = page.getByRole("button", { name: /^Theme preference,/ });
  await theme.click();
  await page
    .getByRole("group", { name: "Theme preference" })
    .getByRole("button", { name: "Light" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect
    .poll(async () => frameDifference(page, midnight, await visualFrame(stage)))
    .toBeGreaterThan(12);
  await expect(monitors).toHaveAttribute("aria-pressed", "true");
  await expect(studio).toHaveAttribute("data-camera", "manual");
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  expect(
    await canvas!.evaluate((node) => node === document.querySelector(".studio-display canvas")),
  ).toBe(true);

  await page.evaluate(async () => {
    for (const appearance of ["dark", "light", "dark"]) {
      localStorage.setItem("portfolio-theme", appearance);
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "portfolio-theme",
          newValue: appearance,
          storageArea: localStorage,
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 70));
    }
  });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(async () => frameDifference(page, midnight, await visualFrame(stage)))
    .toBeLessThan(1);
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
});
