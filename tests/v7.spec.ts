import { expect, test, type Page } from "@playwright/test";
import { projects } from "../lib/portfolio";
import { themeColors, themeKey, themeNames, type Theme } from "../lib/theme";

async function choose(page: Page, theme: Theme) {
  await expect(page.locator("html")).toHaveAttribute("data-graphics", /^(low|medium|high)$/);
  const trigger = page.getByRole("button", { name: /^Theme preference,/ });
  await expect(trigger).toBeVisible();
  const bounds = (await trigger.boundingBox())!;
  // The sticky header is already visible. A scroll-into-view action can move the page.
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page
    .getByRole("group", { name: "Theme preference", exact: true })
    .getByRole("button", { name: themeNames[theme], exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", theme);
}

async function noWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...options: unknown[]
    ) {
      if (kind.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [kind, ...options]);
    } as typeof original;
  });
}

test("persisted theme applies before hydration on a direct case study and survives history", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
  });
  await noWebGL(page);
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/projects/beige-ai");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await choose(page, "light");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    themeColors.light,
  );
  await expect(root).toHaveCSS("color-scheme", "light");

  const assets = /\/_next\/static\/.*\.js(?:\?.*)?$/;
  await page.route(assets, (route) => route.abort());
  // Only the head bootstrap can apply the preference while hydration scripts are blocked.
  await page.goto("/projects/ayumanager-pro");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(245, 242, 236)");
  await expect(page.locator('link[rel="preload"][href*="studio-preview"]')).toHaveCount(0);
  await page.unroute(assets);
  await page.reload();
  await expect(page.getByRole("button", { name: "Theme preference, Light" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/beige-ai$/);
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.goto("/");
  await expect(page.locator('link[rel="preload"][href*="studio-preview"]')).toHaveAttribute(
    "href",
    "/studio-preview-daylight.webp",
  );
  expect(errors).toEqual([]);
});

test("theme commands, System changes, and the navbar share the selected preference", async ({
  page,
  context,
}) => {
  await noWebGL(page);
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const root = page.locator("html");
  const trigger = page.getByRole("button", { name: /^Theme preference,/ });
  await trigger.focus();
  const quick = page.getByRole("dialog", { name: "Go to" });
  // The key listener is installed during hydration, after the static navigation is visible.
  await expect(async () => {
    if (!(await quick.isVisible())) await page.keyboard.press("Control+k");
    await expect(quick).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 7000 });
  const search = quick.getByRole("textbox", { name: "Search destinations" });
  await search.fill("system theme");
  await search.press("ArrowDown");
  const system = quick.getByRole("button", { name: "Use System Theme" });
  await expect(system).toBeFocused();
  await system.press("Enter");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName("Theme preference, System");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.keyboard.press("Meta+k");
  await expect(quick.getByText("Theme preference · System")).toBeVisible();
  await search.press("Escape");
  await expect(trigger).toBeFocused();
  await choose(page, "light");
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "light");

  const second = await context.newPage();
  await second.goto("/projects/shreeji-furniture");
  await second.evaluate((key) => localStorage.setItem(key, "dark"), themeKey);
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(trigger).toHaveAccessibleName("Theme preference, Dark");
  await second.close();
});

test("theme changes retain interactive state, an active request, and the WhatsApp draft", async ({
  page,
}) => {
  await noWebGL(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#architecture");
  const trace = page.getByRole("button", { name: "Simulate request" });
  await trace.click();
  await choose(page, "light");
  await expect(
    page.getByRole("list", { name: "Request stages" }).locator('[aria-current="step"]'),
  ).toHaveText("Respond");

  const stack = page.locator("#stack");
  const selected = stack.getByRole("button", { name: "Backend" });
  await selected.click();
  const scroll = await page.evaluate(() => scrollY);
  await choose(page, "dark");
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  expect(Math.abs((await page.evaluate(() => scrollY)) - scroll)).toBeLessThan(2);

  const lab = page.locator("#lab");
  const height = lab.getByRole("slider", { name: /Height/ });
  await height.press("End");
  await choose(page, "light");
  await expect(height).toHaveValue("1.55");
  await lab.getByRole("tab", { name: /Request inspector/ }).click();
  let releaseRequest = () => {};
  const pending = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });
  await page.route("**/api/lab/requests?*", async (route) => {
    await pending;
    await route.continue();
  });
  try {
    await lab.getByRole("button", { name: "Send request" }).click();
    await expect(lab.locator(".response-window")).toHaveAttribute("aria-busy", "true");
    await choose(page, "dark");
    await expect(lab.locator(".response-window")).toHaveAttribute("aria-busy", "true");
  } finally {
    releaseRequest();
  }
  await expect(lab.locator(".response-window .json-key").first()).toBeVisible();
  await expect(lab.locator(".response-window")).toContainText("studio-light");
  await lab.getByRole("tab", { name: /Review state machine/ }).click();
  await lab.getByRole("button", { name: "Submit for review" }).click();
  await choose(page, "light");
  await expect(lab.locator(".review-state strong")).toHaveText("In review");

  const form = page.getByRole("form", { name: "Let’s start a conversation." });
  await form.getByRole("button", { name: "Send Inquiry" }).click();
  const name = form.getByLabel("Full name");
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await choose(page, "dark");
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await name.fill("Theme Test");
  await form.getByLabel("Email address").fill("visitor@example.test");
  await form.getByLabel("Inquiry type").selectOption("Project Inquiry");
  const message = form.getByLabel("Message");
  await message.fill("This draft should survive changing the appearance of the portfolio.");
  await choose(page, "light");
  await expect(message).toHaveValue(/This draft/);
  await page.route("https://wa.me/**", (route) => route.fulfill({ body: "Draft intercepted" }));
  await form.getByRole("button", { name: "Send Inquiry" }).click();
  await page.waitForURL("https://wa.me/**");
  expect(new URL(page.url()).searchParams.get("text")).toContain("This draft should survive");
});

test("both palettes fit the navigation and case studies at the specified widths", async ({
  page,
}) => {
  await noWebGL(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const widths = [320, 375, 390, 430, 768, 1024, 1366, 1440, 1920, 2560];
  for (const theme of ["dark", "light"] as const) {
    await choose(page, theme);
    for (const route of ["/", ...projects.map(({ slug }) => `/projects/${slug}`)]) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const trigger = document.querySelector(".theme-trigger")!.getBoundingClientRect();
                const actions = document.querySelector(".nav-actions")!.getBoundingClientRect();
                const brand = document.querySelector(".nav-inner .brand")!.getBoundingClientRect();
                return {
                  fits: document.documentElement.scrollWidth <= innerWidth,
                  tap: trigger.width,
                  navFits: actions.left >= brand.right && actions.right <= innerWidth,
                };
              }),
            { message: `Layout for ${theme} at ${route}, ${width}px` },
          )
          .toEqual({ fits: true, navFits: true, tap: 44 });
      }
    }
  }
});
