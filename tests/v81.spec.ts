import { expect, test } from "@playwright/test";
import { shreejiPath } from "../lib/shreeji-marketing";
import { shreejiPosters } from "../lib/shreeji-creatives";

test("the Shreeji collection preserves assets and supports filtered keyboard viewing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const productionImages = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    const source = url.searchParams.get("url");
    if (source?.includes("/shreeji/marketing/")) productionImages.add(source);
  });
  await page.goto(shreejiPath);
  await expect(page).toHaveTitle(/Website Development & Digital Marketing/);
  await expect(page.getByRole("heading", { name: "Shreeji Furniture." })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Visit website/ })).toHaveAttribute(
    "href",
    "https://shreeji-furniture-xi.vercel.app/",
  );

  const gallery = page.locator("#creative-work");
  const featured = gallery.getByRole("group", { name: "Featured posters" });
  await expect(featured.getByRole("button")).toHaveCount(3);
  await expect(gallery.getByRole("group", { name: "Filter by category" })).toBeHidden();
  await featured.scrollIntoViewIfNeeded();
  await expect.poll(() => productionImages.size).toBe(3);

  const initial = featured.getByRole("button", {
    name: "View Premium interiors for Ahmedabad homes",
  });
  await initial.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Shreeji Furniture posters" });
  await expect(viewer.getByRole("button", { name: "Close artwork viewer" })).toBeFocused();
  await expect(
    viewer.getByText("Illustrative advertising visuals.", { exact: false }),
  ).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("heading", { name: "Spaces Made Personal" })).toBeVisible();
  await expect(viewer.getByText("Completed work photography", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(initial).toBeFocused();

  await gallery.getByRole("button", { name: "Explore all 13 posters" }).click();
  const rail = gallery.getByRole("list", { name: "Shreeji Furniture posters" });
  await expect(rail.getByRole("listitem")).toHaveCount(13);
  await gallery.getByRole("button", { name: "Scroll posters right" }).click();
  await expect.poll(() => rail.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  const categories = gallery.getByRole("group", { name: "Filter by category" });
  for (const category of new Set(shreejiPosters.map((poster) => poster.category))) {
    await categories.getByRole("button", { name: category, exact: true }).click();
    await expect(rail.getByRole("listitem")).toHaveCount(
      shreejiPosters.filter((poster) => poster.category === category).length,
    );
  }
  await categories.getByRole("button", { name: "Real Project Showcases", exact: true }).click();
  await expect.poll(() => rail.evaluate((node) => node.scrollLeft)).toBe(0);
  const photo = rail.getByRole("button", { name: "View Spaces Made Personal" });
  await photo.click();
  await viewer.getByRole("button", { name: "Previous artwork" }).click();
  await expect(viewer.getByRole("heading", { name: "Living room fit-out" })).toBeVisible();
  await viewer.getByRole("button", { name: "Next artwork" }).click();
  await expect(viewer.getByRole("heading", { name: "Spaces Made Personal" })).toBeVisible();
  await viewer.getByRole("button", { name: "Close artwork viewer" }).click();
  await expect(photo).toBeFocused();

  const workflow = page.getByRole("tablist", { name: "From creative to customer" });
  await workflow.getByRole("tab", { name: "Business Revenue" }).click();
  await expect(page.locator("#workflow").getByRole("tabpanel")).toContainText(
    "paid furniture work",
  );
  await expect(page.locator("#business-impact")).toContainText("contributed revenue");
  await expect(page.getByText("Approved campaign screenshots", { exact: true })).toHaveCount(0);
  await expect(page.locator("#business-impact dl")).toHaveCount(0);
});

test("the light mobile viewer responds to a real swipe and fits the tested widths", async ({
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
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-theme", "light");
    });
    await page.goto(shreejiPath + "#creative-work");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const initial = page.getByRole("button", {
      name: "View Premium interiors for Ahmedabad homes",
    });
    await initial.tap();
    const viewer = page.getByRole("dialog", { name: "Shreeji Furniture posters" });
    const stage = viewer.locator(".creative-viewer-stage");
    const rect = await stage.boundingBox();
    expect(rect).not.toBeNull();
    const { x, y, width, height } = rect!;
    const session = await context.newCDPSession(page);
    for (const [type, fraction] of [
      ["touchStart", 0.78],
      ["touchMove", 0.62],
      ["touchMove", 0.26],
      ["touchEnd", 0],
    ] as const) {
      await session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + width * fraction, y: y + height * 0.5 }],
      });
    }
    await expect(viewer.getByRole("heading", { name: "Spaces Made Personal" })).toBeVisible();
    await expect(viewer.locator("img")).toBeInViewport();
    await expect(async () => {
      if (await viewer.isVisible()) {
        await viewer.getByRole("button", { name: "Close artwork viewer" }).tap();
      }
      await expect(viewer).toBeHidden({ timeout: 500 });
    }).toPass({ timeout: 5000 });
    await expect(initial).toBeFocused();
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
    }
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test("quick navigation and the terminal reach the new content", async ({ page }) => {
  await page.goto("/projects/beige-ai");
  await page.getByRole("button", { name: "Open quick navigation" }).click();
  const quick = page.getByRole("dialog", { name: "Go to" });
  const search = quick.getByRole("textbox", { name: "Search destinations" });
  await search.fill("developer terminal");
  await search.press("Enter");
  const command = page.getByRole("textbox", { name: /Terminal command/ });
  await command.fill("marketing");
  await command.press("Enter");
  await expect(page.getByRole("log")).toContainText("Facebook and Instagram");
  await command.fill("skills");
  await command.press("Enter");
  await expect(page.getByRole("log")).toContainText("WhatsApp lead generation");
  await command.fill("creative");
  await command.press("Enter");
  await expect(page).toHaveURL(shreejiPath + "#creative-work");
  await expect(page.getByRole("heading", { name: "The campaign collection." })).toBeInViewport();

  await page.getByRole("button", { name: "Open quick navigation" }).click();
  await search.fill("Explore Shreeji creative designs");
  await expect(
    quick.getByRole("link", { name: "Explore Shreeji creative designs" }),
  ).toHaveAttribute("href", shreejiPath + "#creative-work");
});
