import { expect, test } from "@playwright/test";
import { shreejiPath } from "../lib/shreeji-marketing";

const names = [
  "Creative Design",
  "Meta Advertising",
  "Local Audience Targeting",
  "WhatsApp Inquiries",
  "Customer Conversion",
  "Business Revenue",
];

test("both Shreeji journeys share the six visuals and keyboard controls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [url, selector] of [
    ["/#creative", ".creative-journey"],
    [shreejiPath + "#workflow", "#workflow"],
  ]) {
    await page.goto(url);
    await page.locator("html[data-graphics]").waitFor();
    const journey = page.locator(selector).locator(".marketing-journey");
    const rail = journey.getByRole("tablist", { name: "From creative to customer" });
    const tabs = rail.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await expect(journey).toContainText("Illustrative workflow");
    const panel = journey.getByRole("tabpanel");
    await expect(panel.locator("img")).toHaveCount(3);
    await expect(panel.locator('img[src*="premium-interiors-whole-home"]')).toHaveCount(1);
    await expect(journey.locator("canvas")).toHaveCount(0);
    for (const name of names) {
      const tab = rail.getByRole("tab", { name, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(panel.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    await tabs.last().press("Home");
    await expect(tabs.first()).toBeFocused();
    await tabs.first().press("ArrowDown");
    await expect(tabs.nth(1)).toBeFocused();
    await tabs.nth(1).press("End");
    await expect(tabs.last()).toBeFocused();
    await expect(panel).toContainText("paid furniture work");
    await tabs.nth(3).click();
    const inquiry = panel.getByRole("group", { name: "Illustrative inquiry fields" });
    await inquiry.getByRole("button", { name: "Furniture" }).click();
    await expect(panel.getByRole("status")).toContainText("interior service");
    await expect(inquiry.getByRole("button", { name: "Furniture" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await journey.getByRole("button", { name: "Restart journey" }).click();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(panel).toHaveAccessibleName("Creative Design");
  }
});

test("the desktop sequence follows forward and reverse scroll and replays on demand", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 920 });
  await page.goto("/#creative");
  await page.locator("html[data-graphics]").waitFor();
  const journey = page.locator(".creative-journey .marketing-journey");
  const board = journey.locator(".journey-board");
  const rail = journey.getByRole("tablist", { name: "From creative to customer" });
  const tabs = rail.getByRole("tab");
  await page.evaluate(() => document.fonts.ready);
  await board.scrollIntoViewIfNeeded();
  await page.mouse.move(1030, 520);
  const go = async (fraction: number) => {
    const delta = await board.evaluate((node, progress) => {
      const bounds = node.getBoundingClientRect();
      return Math.round(
        bounds.top - innerHeight * 0.76 + (bounds.height + innerHeight * 0.33) * progress,
      );
    }, fraction);
    if (Math.abs(delta) > 1) await page.mouse.wheel(0, delta);
  };
  for (const index of [0, 1, 2, 3, 4, 5, 3, 1, 0]) {
    await go((index + 0.5) / 6);
    await expect(tabs.nth(index)).toHaveAttribute("aria-selected", "true");
  }
  await journey.getByRole("button", { name: "Replay journey" }).click();
  await expect(journey.getByRole("button", { name: "Pause replay" })).toBeVisible();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(journey.locator(".journey-signal[data-direction='forward']")).toHaveCount(1);
  await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
  await expect(journey.getByRole("button", { name: "Replay journey" })).toBeVisible();
  const artwork = journey.locator(".journey-focus-art");
  await artwork.hover({ position: { x: 42, y: 36 } });
  await expect
    .poll(() => artwork.evaluate((node) => node.style.getPropertyValue("--tilt-y")))
    .not.toBe("");
  await page.mouse.move(2, 1);
  await expect
    .poll(() => artwork.evaluate((node) => node.style.getPropertyValue("--tilt-y")))
    .toBe("");
});

test("mobile presents the selected explanation between connected touch targets", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    await page.goto(shreejiPath + "#workflow");
    await page.locator("html[data-graphics]").waitFor();
    const journey = page.locator("#workflow .marketing-journey");
    const tabs = journey.getByRole("tab");
    await tabs.nth(3).tap();
    const panel = journey.getByRole("tabpanel");
    await expect(panel.getByRole("heading", { name: "WhatsApp Inquiries" })).toBeVisible();
    const getTop = (index: number) =>
      tabs.nth(index).evaluate((node) => node.getBoundingClientRect().top);
    const panelTop = await panel.evaluate((node) => node.getBoundingClientRect().top);
    expect(panelTop).toBeGreaterThan(await getTop(3));
    expect(panelTop).toBeLessThan(await getTop(4));
    await panel.getByRole("button", { name: "Location", exact: true }).tap();
    await panel.getByRole("button", { name: "Scope", exact: true }).tap();
    await expect(panel.getByRole("status")).toContainText("requirements");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  } finally {
    await context.close();
  }
});
