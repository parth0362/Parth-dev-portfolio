import { expect, test, type Page } from "@playwright/test";
import { experience, personal, projects } from "../lib/portfolio";
import { lightingNames, lightingPresets } from "../lib/studio";

async function openFromQuickNavigation(page: Page, name: string) {
  const dialog = page.getByRole("dialog", { name: "Go to" });
  await expect(async () => {
    if (!(await dialog.isVisible())) await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 7000 });
  const search = dialog.getByRole("textbox", { name: "Search destinations" });
  await search.fill(name);
  await expect(dialog.getByRole("button", { name, exact: true })).toBeVisible();
  await search.press("Enter");
  await expect(dialog).toBeHidden();
}

async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...options: unknown[]
    ) {
      return type.startsWith("webgl") ? null : Reflect.apply(original, this, [type, ...options]);
    } as typeof original;
  });
}

test("studio presets relight the same canvas and exploration restores focus and scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator('.studio[data-mode="live"]');
  await expect(scene).toBeVisible({ timeout: 40_000 });
  const canvas = scene.locator("canvas");
  const original = await canvas.elementHandle();
  const trigger = page.getByRole("button", { name: "Explore my studio" });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.evaluate((button) => button.focus({ preventScroll: true }));
  const scroll = await page.evaluate(() => scrollY);
  await trigger.press("Enter");

  const modal = page.getByRole("dialog", { name: "Explore my studio" });
  await expect(modal.getByRole("button", { name: "Exit studio" })).toBeFocused();
  await expect(modal.locator("canvas")).toBeVisible();
  expect(
    await original?.evaluate((node) => node === document.querySelector(".studio-canvas canvas")),
  ).toBe(true);
  const controls = modal.getByText("Studio controls", { exact: true });
  await controls.click();
  const lighting = modal.getByLabel("Studio lighting");
  await expect(lighting).toHaveValue("theme");
  const frames: Buffer[] = [];
  for (const preset of lightingPresets) {
    await lighting.selectOption(preset);
    await expect(scene).toHaveAttribute("data-lighting", preset);
    await expect(modal.locator(".lighting-select p")).toHaveText(lightingNames[preset]);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    frames.push(
      await canvas.screenshot({
        style: ".custom-cursor, .studio-action-list { visibility: hidden }",
      }),
    );
  }
  expect(new Set(frames.map((frame) => frame.toString("base64"))).size).toBe(4);
  await lighting.selectOption("golden");
  await controls.press("Escape");
  const lamp = modal.getByRole("button", { name: "Lamp", exact: true });
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await modal.getByRole("button", { name: "Theme preference, Dark" }).click();
  await modal
    .getByRole("group", { name: "Theme preference", exact: true })
    .getByRole("button", { name: "Light", exact: true })
    .click();
  await expect(scene).toHaveAttribute("data-lighting", "golden");
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await controls.click();
  await lighting.selectOption("theme");
  await expect(scene).toHaveAttribute("data-lighting", "daylight");
  await controls.press("Escape");
  await modal.getByRole("button", { name: "Project monitor" }).click();
  await expect(modal.getByRole("heading", { name: "Selected work" })).toBeFocused();
  await modal.getByText("Explore features", { exact: false }).first().click();
  await expect(modal.getByRole("tab", { name: "Lead" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(Math.abs((await page.evaluate(() => scrollY)) - scroll)).toBeLessThan(3);
  await expect(scene).toHaveAttribute("data-lighting", "daylight");
});

test("terminal handles the allowlisted commands, history, clipboard, routing, and Escape", async ({
  page,
  context,
}) => {
  await disableWebGL(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const quick = page.getByRole("button", { name: "Open quick navigation" });
  await quick.focus();
  await openFromQuickNavigation(page, "Open Developer Terminal");
  const terminal = page.getByRole("dialog", { name: "PP Terminal" });
  const command = terminal.getByRole("textbox", { name: /Terminal command/ });
  const output = terminal.getByRole("log");
  await expect(command).toBeFocused();
  const run = async (value: string) => {
    await command.fill(value);
    await command.press("Enter");
  };
  for (const [name, text] of [
    ["help", "Show current roles"],
    ["about", personal.location],
    ["projects", "Shreeji Furniture"],
    ["skills", "TypeScript"],
    ["experience", experience[1].company],
    ["education", "Silver Oak University"],
    ["contact", personal.email],
    ["theme", "Carbon Studio"],
    ["theme light", "Theme preference: Light."],
    ["theme dark", "Theme preference: Dark."],
    ["theme system", "Theme preference: System."],
    ["copy email", "Email copied."],
    ["help && clear", "Unknown command."],
  ]) {
    await run(name);
    await expect(output).toContainText(text);
  }
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(personal.email);
  await command.fill("unfinished");
  await command.press("ArrowUp");
  await expect(command).toHaveValue("help && clear");
  await command.press("ArrowDown");
  await expect(command).toHaveValue("unfinished");
  await run("clear");
  await expect(output.locator(".terminal-entry")).toHaveCount(0);
  await run("exit");
  await expect(terminal).toBeHidden();
  await expect(quick).toBeFocused();

  await openFromQuickNavigation(page, "Open Developer Terminal");
  await command.press("Escape");
  await expect(terminal).toBeHidden();
  await expect(quick).toBeFocused();
  for (const [alias, slug] of [
    ["beige", "beige-ai"],
    ["college", "ayurved-college-management"],
    ["ayumanager", "ayumanager-pro"],
    ["shreeji", "shreeji-furniture"],
  ]) {
    await openFromQuickNavigation(page, "Open Developer Terminal");
    await run("open " + alias);
    await expect(page).toHaveURL(new RegExp("/projects/" + slug + "$"));
  }
  await openFromQuickNavigation(page, "Open Developer Terminal");
  await run("lab");
  await expect(page).toHaveURL(/\/#lab$/);
  await openFromQuickNavigation(page, "Open Developer Terminal");
  await run("studio");
  await expect(page.getByRole("dialog", { name: "Explore my studio" })).toBeVisible();
});

test("touch project previews, terminal and studio alternatives work without WebGL", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await disableWebGL(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  for (const project of projects) {
    const card = page.locator(`.feature-${project.slug}`);
    await card.getByText("Explore features", { exact: false }).tap();
    const tabs = card.getByRole("tab");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await tabs.last().tap();
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    await expect(card.getByRole("tabpanel")).toBeVisible();
    await expect(card.getByRole("link", { name: /Visit website/ })).toHaveAttribute(
      "href",
      project.url,
    );
  }
  await page.getByRole("button", { name: "Explore my studio" }).tap();
  const studio = page.getByRole("dialog", { name: "Explore my studio" });
  await expect(studio).toBeVisible();
  await studio.getByRole("button", { name: "Technology monitor" }).tap();
  await expect(studio.getByRole("link", { name: "Technology categories" })).toHaveAttribute(
    "href",
    "#stack",
  );
  await studio.getByRole("button", { name: "Developer terminal" }).tap();
  const terminal = page.getByRole("dialog", { name: "PP Terminal" });
  await expect(terminal).toBeVisible();
  await expect(studio).toBeHidden();
  const input = terminal.getByRole("textbox", { name: /Terminal command/ });
  await input.fill("theme light");
  await terminal.getByRole("button", { name: "Run", exact: true }).tap();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(input).toHaveAttribute("enterkeyhint", "go");
  await terminal.getByRole("button", { name: "Close terminal" }).tap();
  await expect(page.getByRole("button", { name: "Explore my studio" })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const stack = page.locator("#stack");
  await stack.getByRole("button", { name: "Inspect React.js" }).tap();
  await expect(stack.getByRole("heading", { name: "React.js" })).toBeVisible();
  expect(errors).toEqual([]);
  await context.close();
});
