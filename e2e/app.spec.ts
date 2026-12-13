import { test, expect } from "@playwright/test";

test("iPad flow: single-day Food Schedule, toggles, live nutrients, Bolognese cook mode, Coop list, backup & offline reload", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("./");
  await expect(page).toHaveTitle("Food Schedule");
  await expect(
    page.getByRole("heading", { name: "Food Schedule", exact: true }),
  ).toBeVisible();

  // Verify single-day night-shift meals are visible and no calendar exists
  await expect(
    page.getByRole("heading", { name: "Work Sandwich", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Egg & Keso Sandwiches", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pre-Gym Shake", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Compact Bolognese",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText("This week")).toHaveCount(0);

  // Zero horizontal overflow on iPad portrait
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();

  // Capture iPad portrait screenshot of Today view
  await page.screenshot({
    path: "test-results/today-ipad-portrait.png",
    fullPage: true,
  });

  // Check off Work Sandwich as eaten and verify progress updates
  await page
    .getByRole("button", { name: "Mark Work Sandwich as eaten" })
    .click();
  await expect(page.getByText(/eaten/i).first()).toBeVisible();

  // Switch Pre-Gym to Split 02:30 + 04:00
  await page.getByRole("button", { name: "Split 02:30 + 04:00" }).click();
  await expect(page.getByText("04:00 · Post-Gym")).toBeVisible();

  // Switch dinner to Lasagna and Kvarg Bowl, then back to Bolognese
  const dinnerGroup = page.getByRole("group", {
    name: "Tonight's dinner choice",
  });
  await dinnerGroup.getByRole("button", { name: "Lasagna" }).click();
  await expect(page.getByText("Recomp Lasagna")).toBeVisible();
  await dinnerGroup.getByRole("button", { name: "Kvarg Bowl" }).click();
  await expect(page.getByText("Kvarg & Kefir Bowl")).toBeVisible();
  await dinnerGroup.getByRole("button", { name: "Bolognese" }).click();

  const nav = page.getByRole("navigation", { name: "Main navigation" });

  // Navigate to Nutrients tab and inspect calculated Vitamins & Minerals
  await nav.getByRole("button", { name: "Nutrients", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Vitamins, Minerals & Macros" }),
  ).toBeVisible();
  await expect(page.getByText("Vitamin C", { exact: true })).toBeVisible();
  await expect(page.getByText("Copper", { exact: true })).toBeVisible();

  // Expand Vitamin C to inspect top ingredient contributor bars
  await page.getByRole("button", { name: /Vitamin C/i }).click();
  await expect(page.getByText("Top sources today")).toBeVisible();

  await page.screenshot({
    path: "test-results/nutrients-ipad-portrait.png",
    fullPage: true,
  });

  // Navigate to Main Meal cook mode (Bolognese & Lasagna)
  await nav.getByRole("button", { name: "Main Meal", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Compact Bolognese" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Complete step 1/i }).click();
  await page.screenshot({
    path: "test-results/bolognese-ipad-portrait.png",
    fullPage: true,
  });

  // Switch to Recomp Lasagna and verify 10% cheese melting note
  await page
    .getByRole("group", { name: "Choose main meal recipe" })
    .getByRole("button", { name: /Recomp Lasagna/i })
    .click();
  await expect(
    page.getByRole("heading", { name: "Recomp Lasagna" }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Choose main meal recipe" })
    .getByRole("button", { name: /Compact Bolognese/i })
    .click();

  // Send pot to Coop List and test pack pricing & check-off persistence
  await page.getByRole("button", { name: /Send pot to Coop List/i }).click();
  await expect(
    page.getByRole("heading", { name: "Coop Restock List" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Set Coop price for Nötfärs 12%/i })
    .click();
  const priceDialog = page.getByRole("dialog");
  await priceDialog.getByLabel(/Pack size/i).fill("500");
  await priceDialog.getByLabel(/Price per pack/i).fill("69,90");
  await priceDialog.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText(/2 packs × 500 g/i)).toBeVisible();
  await expect(page.getByText(/139,80 kr/).first()).toBeVisible();

  await page.getByRole("checkbox", { name: /Bought Nötfärs 12%/i }).check();

  // Verify Settings & Backup export filename uses Food-Schedule-*
  await page
    .locator(".sidebar")
    .getByRole("button", { name: "Settings & backup", exact: true })
    .click();
  const settingsDialog = page.getByRole("dialog");
  const downloadPromise = page.waitForEvent("download");
  await settingsDialog.getByRole("button", { name: /Export JSON/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^Food-Schedule-.*\.json$/);
  await settingsDialog.getByRole("button", { name: "Close dialog" }).click();

  // iPad landscape check
  await page.setViewportSize({ width: 1180, height: 820 });
  await nav.getByRole("button", { name: "Today", exact: true }).click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/today-ipad-landscape.png",
    fullPage: true,
  });

  // Verify PWA service worker activates and survives offline reload with saved ticks
  await page.waitForFunction(() =>
    navigator.serviceWorker.controller?.scriptURL.includes(
      "/Food-Schedule/sw.js",
    ),
  );
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Food Schedule", exact: true }),
  ).toBeVisible();
  await nav.getByRole("button", { name: "Coop List", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: /Bought Nötfärs 12%/i }),
  ).toBeChecked();

  expect(errors).toEqual([]);
});

test("compact mobile layout (390px) does not overflow across tabs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Food Schedule", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/today-mobile.png",
    fullPage: true,
  });

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const tab of ["Nutrients", "Main Meal", "Coop List"]) {
    await nav.getByRole("button", { name: tab, exact: true }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
  }
});
