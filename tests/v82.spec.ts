import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

async function frameDistance(left: Buffer, right: Buffer) {
  const sample = (input: Buffer) => sharp(input).resize(96, 64).removeAlpha().raw().toBuffer();
  const [a, b] = await Promise.all([sample(left), sample(right)]);
  return a.reduce((total, value, index) => total + Math.abs(value - b[index]), 0) / a.length;
}

async function touchDrag(page: Page, x: number, y: number, dx: number, dy: number) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (const fraction of [0.22, 0.53, 0.81, 1]) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + fraction * dx, y: y + fraction * dy }],
      });
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await session.detach();
  }
}

test("the explorer preserves page scrolling and handles deliberate wheel gestures and connections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#stack");
  const stack = page.locator("#stack");
  const stage = stack.locator(".stack-stage");
  const detail = stack.locator(".tech-detail h3");
  await expect(stage).toHaveAttribute("data-renderer", "webgl", { timeout: 25000 });
  await stage.scrollIntoViewIfNeeded();

  const unengaged = await page.evaluate(() => scrollY);
  await stage.hover();
  await page.mouse.wheel(0, 94);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(unengaged);
  await expect(detail).toHaveText("HTML5");

  await stack.getByRole("button", { name: "Explore in 3D" }).click();
  const engaged = await page.evaluate(() => scrollY);
  await stage.hover();
  for (let input = 0; input < 9; input++) {
    await stage.evaluate((node) =>
      node.dispatchEvent(new WheelEvent("wheel", { deltaY: 12, bubbles: true, cancelable: true })),
    );
  }
  await expect(detail).toHaveText("CSS3");
  expect(await page.evaluate(() => scrollY)).toBe(engaged);
  await page.waitForTimeout(230);
  await stage.evaluate((node) =>
    node.dispatchEvent(
      new WheelEvent("wheel", { deltaMode: 1, deltaY: -4, bubbles: true, cancelable: true }),
    ),
  );
  await expect(detail).toHaveText("HTML5");
  await page.waitForTimeout(230);
  await page.mouse.wheel(0, -89);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(engaged);

  const toggle = stack.getByRole("button", { name: "Exit exploration" });
  await toggle.focus();
  await toggle.press("ArrowRight");
  await expect(detail).toHaveText("CSS3");
  await toggle.press("Escape");
  await expect(stack.getByRole("button", { name: "Explore in 3D" })).toBeFocused();
  await stack.getByRole("button", { name: "Explore in 3D" }).click();
  await stack.getByRole("button", { name: "Next.js", exact: true }).click();
  await expect(stack.getByRole("button", { name: "Explore in 3D" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(detail).toHaveText("Next.js");
  await expect(stack.getByRole("link", { name: "This portfolio" })).toHaveAttribute(
    "href",
    "/#top",
  );
  const links = stack.getByRole("group", { name: "Related technologies" });
  await expect(links.getByRole("button")).toHaveCount(6);
  await links.getByRole("button", { name: "Inspect Vercel" }).press("Enter");
  await expect(detail).toHaveText("Vercel");
  await expect(stack.getByRole("button", { name: "Vercel", exact: true })).toBeFocused();
  await expect(stack.getByRole("button", { name: "DevOps", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await stack.getByRole("button", { name: "Connections", exact: true }).click();
  await expect(links).toBeHidden();
});

test("the WebGL scene pans, rotates without selecting and resets to its resting frame", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/#stack");
  const stack = page.locator("#stack");
  const stage = stack.locator(".stack-stage");
  await expect(stage).toHaveAttribute("data-renderer", "webgl", { timeout: 25000 });
  const canvas = stage.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await canvas.boundingBox())!;
  const frame = () => canvas.screenshot({ animations: "disabled" });
  await page.mouse.move(2, 100);
  await page.waitForTimeout(750);
  const resting = await frame();
  await page.mouse.move(x + width * 0.69, y + height * 0.39);
  await page.waitForTimeout(360);
  expect(await frameDistance(await frame(), resting)).toBeGreaterThan(0.12);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.46, y + height * 0.57, { steps: 8 });
  await expect(stage).toHaveAttribute("data-dragging", "true");
  await expect(page.locator(".custom-cursor")).toHaveAttribute("data-kind", "drag");
  await page.mouse.up();
  await page.mouse.move(2, 100);
  await expect(stack.locator(".tech-detail h3")).toHaveText("HTML5");
  await page.waitForTimeout(700);
  const rotatedDistance = await frameDistance(await frame(), resting);
  expect(rotatedDistance).toBeGreaterThan(2);
  await stack.getByRole("button", { name: "Reset view" }).click();
  await page.mouse.move(2, 100);
  await expect
    .poll(async () => frameDistance(await frame(), resting))
    .toBeLessThan(Math.min(2, rotatedDistance * 0.6));
  const label = stage.locator(".technology-node-label");
  const canvasBox = (await canvas.boundingBox())!;
  const node = { x: 0, y: 0 };
  // The tighter orbit places the right-hand badge higher and further inside the canvas.
  for (const [horizontal, vertical] of [
    [0.835, 0.365],
    [0.81, 0.36],
    [0.86, 0.37],
  ]) {
    node.x = canvasBox.x + canvasBox.width * horizontal;
    node.y = canvasBox.y + canvasBox.height * vertical;
    await page.mouse.move(node.x, node.y);
    if ((await label.getAttribute("data-highlighted")) === "true") break;
  }
  await expect(label).toHaveAttribute("data-highlighted", "true");
  const target = await label.innerText();
  expect(target).not.toBe("HTML5");
  await expect(page.locator(".custom-cursor")).toHaveAttribute("data-kind", "technology");
  await page.mouse.click(node.x, node.y);
  await expect(stack.locator(".tech-detail h3")).toHaveText(target);
});

test("homepage creative discovery reuses the gallery, artwork captions and marketing workflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const images = new Set<string>();
  page.on("request", (request) => {
    const src = new URL(request.url()).searchParams.get("url");
    if (src?.includes("/shreeji/marketing/")) images.add(src);
  });
  await page.goto("/");
  const nav = page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Creative" });
  await nav.click();
  await expect(nav).toHaveAttribute("aria-current", "location");
  const creative = page.locator("#creative");
  const exhibit = creative.getByRole("group", { name: "Interactive featured posters" });
  const first = exhibit.getByRole("button", {
    name: "View Premium interiors for Ahmedabad homes in the full collection",
  });
  await first.scrollIntoViewIfNeeded();
  await expect.poll(() => images.size).toBe(5);
  await first.press("ArrowRight");
  await expect(exhibit.getByRole("heading", { name: "Spaces Made Personal" })).toBeVisible();
  const poster = exhibit.getByRole("button", {
    name: "View Spaces Made Personal in the full collection",
  });
  await expect(poster).toBeFocused();
  await poster.press("Enter");
  const viewer = creative.getByRole("dialog", { name: "Shreeji Furniture posters" });
  await expect(viewer).toBeVisible();
  await expect(viewer.getByText("Completed work photography", { exact: false })).toBeVisible();
  await expect(viewer.getByText(/2 \/ 13/)).toBeVisible();
  await viewer.getByRole("button", { name: "Next artwork" }).click();
  await expect(
    viewer.getByRole("heading", { name: "Wardrobes and dressing spaces" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(poster).toBeFocused();

  const side = exhibit.getByRole("button", { name: "Focus Wardrobes and dressing spaces" });
  await side.click();
  await expect(
    exhibit.getByRole("heading", { name: "Wardrobes and dressing spaces" }),
  ).toBeVisible();
  const stage = exhibit.locator(".poster-stage");
  const { x, y, width, height } = (await stage.boundingBox())!;
  await page.mouse.move(x + width * 0.56, y + height * 0.48);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.35, y + height * 0.48, { steps: 6 });
  await page.mouse.up();
  await expect(
    exhibit.getByRole("heading", { name: "Bedroom furniture with built-in storage" }),
  ).toBeVisible();
  await expect(viewer).toBeHidden();
  await creative.getByRole("button", { name: "Explore all 13 posters" }).click();
  await expect(
    creative.getByRole("list", { name: "Shreeji Furniture posters" }).getByRole("listitem"),
  ).toHaveCount(13);
  await creative.getByRole("button", { name: "Hide collection" }).click();
  const journey = creative.getByRole("tablist", { name: "From creative to customer" });
  await journey.getByRole("tab", { name: "Creative Design" }).press("End");
  await expect(creative.getByRole("tabpanel")).toContainText("paid furniture work");
  await journey.getByRole("tab", { name: "Local Audience Targeting" }).click();
  await expect(creative.getByRole("tabpanel")).toContainText("Ahmedabad homeowners");
  await expect(creative.getByRole("link", { name: "Visit business website" })).toHaveAttribute(
    "href",
    "https://shreeji-furniture-xi.vercel.app/",
  );
});

test("touch swipes the featured posters and rotates the opt-in 3D scene without trapping vertical scrolling", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await page.locator("html[data-graphics]").waitFor();
    const menu = page.getByRole("button", { name: "Open menu" });
    await menu.tap();
    const navigation = page.locator("#mobile-navigation");
    await navigation.getByRole("link", { name: "Creative", exact: true }).tap();
    await expect(page).toHaveURL(/#creative$/);
    await expect(navigation.locator('a[href="#creative"]')).toHaveAttribute(
      "aria-current",
      "location",
    );
    const exhibit = page.getByRole("group", { name: "Interactive featured posters" });
    const gallery = exhibit.locator(".poster-stage");
    await gallery.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
    const framed = (await gallery.boundingBox())!;
    await touchDrag(page, framed.x + framed.width * 0.75, framed.y + framed.height * 0.56, -155, 2);
    await expect(exhibit.getByRole("heading", { name: "Spaces Made Personal" })).toBeVisible();

    const technologyPage = await context.newPage();
    await technologyPage.goto("/#stack");
    await technologyPage.locator("html[data-graphics]").waitFor();
    const stack = technologyPage.locator("#stack");
    const stage = stack.locator(".stack-stage");
    await expect(stage).toHaveAttribute("data-renderer", "preview");
    await stage.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
    await stack.getByRole("button", { name: "Explore in 3D" }).tap();
    await expect(stack.getByRole("button", { name: "Exit exploration" })).toBeVisible();
    await expect(stage).toHaveAttribute("data-renderer", "webgl", { timeout: 25000 });
    const canvas = stage.locator("canvas");
    const before = await canvas.screenshot();
    const { x, y, width, height } = (await canvas.boundingBox())!;
    await touchDrag(technologyPage, x + width * 0.72, y + height * 0.48, -134, 28);
    expect(await frameDistance(await canvas.screenshot(), before)).toBeGreaterThan(1);
    await expect(stack.locator(".tech-detail h3")).toHaveText("HTML5");
    const scroll = await technologyPage.evaluate(() => scrollY);
    await touchDrag(technologyPage, x + width * 0.45, y + height * 0.72, 3, -125);
    await expect.poll(() => technologyPage.evaluate(() => scrollY)).toBeGreaterThan(scroll + 30);
  } finally {
    await context.close();
  }
});

test("reduced motion and no WebGL preserve the technology and creative navigation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, options: unknown) {
        return type.startsWith("webgl") ? null : Reflect.apply(getContext, this, [type, options]);
      },
    });
  });
  await page.goto("/#stack");
  const stack = page.locator("#stack");
  await expect(stack).toContainText("Use the technology list");
  await expect(stack.locator("canvas")).toHaveCount(0);
  await stack.getByRole("button", { name: "Inspect React.js" }).click();
  await expect(stack.locator(".tech-detail h3")).toHaveText("React.js");
  await page.keyboard.press("Control+k");
  const search = page.getByRole("textbox", { name: "Search destinations" });
  await search.fill("Creative & digital growth");
  await search.press("Enter");
  await expect(page).toHaveURL(/#creative$/);
  const poster = page.locator("#creative .poster-exhibit[data-focused='true']");
  await expect
    .poll(() => poster.evaluate((node) => parseFloat(getComputedStyle(node).transitionDuration)))
    .toBeLessThan(0.001);
});
