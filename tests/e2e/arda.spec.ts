import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function expectNoA11yViolations(page: import("@playwright/test").Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test("home page has six trees and no overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tree-card")).toHaveCount(6);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("شجره‌نامه");
  await expect(page.locator(".hero-facts > div")).toHaveCount(2);
  const tagline = page.locator(".brand-sub");
  await expect(tagline).toContainText("هابیت‌های شایر");
  expect(
    await tagline.evaluate(
      (element) =>
        element.scrollWidth > element.clientWidth + 1 ||
        element.scrollHeight > element.clientHeight + 1,
    ),
  ).toBe(false);
  await expect(page.locator(".footer-logo a")).toHaveAttribute("href", "https://arda.ir/");
  const columns = await page.locator(".tree-grid").evaluate((element) => {
    return getComputedStyle(element).gridTemplateColumns.split(" ").length;
  });
  expect(columns).toBe(5);
  const gridBox = await page.locator(".tree-grid").boundingBox();
  const combinedBox = await page.locator(".tree-card--combined").boundingBox();
  expect(gridBox).not.toBeNull();
  expect(combinedBox).not.toBeNull();
  expect(combinedBox!.width).toBeGreaterThan(gridBox!.width * 0.9);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expectNoA11yViolations(page);
});

test("mobile home uses two columns, does not overflow, and nodes stay named", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".tree-card")).toHaveCount(6);
  const columns = await page.locator(".tree-grid").evaluate((element) => {
    return getComputedStyle(element).gridTemplateColumns.split(" ").length;
  });
  expect(columns).toBe(2);
  const gridBox = await page.locator(".tree-grid").boundingBox();
  const combinedBox = await page.locator(".tree-card--combined").boundingBox();
  const fifthBox = await page.locator(".tree-card").nth(4).boundingBox();
  expect(gridBox).not.toBeNull();
  expect(combinedBox).not.toBeNull();
  expect(fifthBox).not.toBeNull();
  expect(combinedBox!.width).toBeLessThan(gridBox!.width * 0.6);
  expect(Math.abs(combinedBox!.y - fifthBox!.y)).toBeLessThan(3);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expectNoA11yViolations(page);
});

test("global search reaches a person in another tree", async ({ page }) => {
  await page.goto("/");
  const input = page.locator("#home-search");
  await input.fill("Frodo");
  await expect(page.locator('[data-result-index="0"]')).toBeVisible();
  await page.locator('[data-result-index="0"]').click();
  await expect(page).toHaveURL(/#\/tree\/.+\?focus=/);
  await expect(page.locator(".person-card.is-focused")).toBeVisible();
  await expect(page.locator(".person-card.is-focused")).toBeFocused();
});

test("tree search is scoped, centres the result, and reset restores the page", async ({ page }) => {
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();

  const input = page.locator("#tree-search");
  await input.fill("Samwise");
  await expect(page.locator(".search-empty")).toBeVisible();

  await input.fill("Elrond");
  const result = page.locator('[data-result-index="0"]');
  await expect(result).toBeVisible();
  await expectNoA11yViolations(page);
  await result.click();
  const card = page.locator(".person-card.is-focused");
  await expect(card).toBeVisible();
  await expect
    .poll(
      async () =>
        card.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        }),
      { timeout: 5000 },
    )
    .toBeLessThan(160);

  await page.getByRole("button", { name: "بستن همه" }).click();
  await expect(page.locator(".person-card").first()).toHaveClass(/is-collapsed/);

  await page.getByRole("button", { name: "بازنشانی" }).click();
  await expect(page.locator(".person-card.is-collapsed")).toHaveCount(0);
  await expect(page).toHaveURL(/#\/tree\/eldar$/);
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const top = document.getElementById("genealogy-top")?.getBoundingClientRect().top;
          return top === undefined ? 9999 : Math.abs(top - 96);
        }),
      { timeout: 5000 },
    )
    .toBeLessThan(160);
  await expectNoA11yViolations(page);
});

test("mobile tree page does not overflow and toolbar buttons stay named", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expectNoA11yViolations(page);
});

test("combined Arda tree renders all 853 people exactly once", async ({ page }) => {
  await page.goto("/#/tree/arda");
  await expect(page.locator(".person-card")).toHaveCount(853, { timeout: 20_000 });
  const ids = await page
    .locator(".person-card")
    .evaluateAll((cards) => cards.map((card) => card.id));
  expect(new Set(ids).size).toBe(853);
});

test("language switch flips direction and copy", async ({ page }) => {
  await page.goto("/#/tree/casari");
  await page.locator('[data-locale="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator(".nav-link").first()).toContainText("Home");
  await page.locator('[data-locale="fa"]').click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("guide and about render accessibly", async ({ page }) => {
  await page.goto("/#/guide");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("راهنما");
  await expectNoA11yViolations(page);

  await page.goto("/#/about");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("درباره");
  await expectNoA11yViolations(page);
});

test("English locale renders accessibly", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-locale="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expectNoA11yViolations(page);

  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto("/#/about");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("About");
  await expectNoA11yViolations(page);
});

test("empty search and not-found page are accessible", async ({ page }) => {
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await page.locator("#tree-search").fill("zzzzzz");
  await expect(page.locator(".search-empty")).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto("/#/does-not-exist");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("پیدا نشد");
  await expectNoA11yViolations(page);
});

test("generation jump only lists generations that exist and scrolls to them", async ({ page }) => {
  await page.goto("/#/tree/arda");
  await expect(page.locator(".person-card").first()).toBeVisible({ timeout: 10_000 });

  const select = page.locator("[data-generation-jump]");
  const values = await select
    .locator("option[value^='gen-']")
    .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  expect(values.length).toBeGreaterThan(0);

  const deadValues = await page.evaluate(
    (ids) => ids.filter((id) => !document.getElementById(id)),
    values,
  );
  expect(deadValues).toEqual([]);

  const target = values[0]!;
  await select.selectOption(target);
  const section = page.locator(`#${target}`);
  await expect(section).toHaveClass(/is-focused/);
  await expect
    .poll(
      async () =>
        section
          .locator(".generation-head")
          .first()
          .evaluate((head) => Math.abs(head.getBoundingClientRect().top - 96)),
      { timeout: 5000 },
    )
    .toBeLessThan(160);
});

test("tree search supports keyboard navigation", async ({ page }) => {
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();

  const input = page.locator("#tree-search");
  await input.fill("el");
  await expect(page.locator('[data-result-index="0"]')).toBeVisible();
  const count = await page.locator("[data-result-index]").count();
  expect(count).toBeGreaterThan(1);

  await input.press("ArrowUp");
  await expect(input).toHaveAttribute("aria-activedescendant", `tree-search-result-${count - 1}`);

  await input.press("Escape");
  await expect(input).toHaveValue("");
  await expect(input).toHaveAttribute("aria-expanded", "false");
});

test("navigating to a shorter page opens it at the top with focus on main", async ({ page }) => {
  await page.goto("/#/tree/arda");
  await expect(page.locator(".person-card").first()).toBeVisible({ timeout: 10_000 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  await page.getByRole("link", { name: "راهنما" }).first().click();
  await expect(page).toHaveURL(/#\/guide$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("راهنما");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator("#main")).toBeFocused();
});

test("to-top button appears after scrolling on English mobile tree pages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await page.locator('[data-locale="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await expect(page.locator(".to-top")).toHaveCount(1);
  await expect(page.locator(".to-top")).toBeHidden();
  const hiddenFocusable = await page.evaluate(() => {
    const button = document.querySelector<HTMLElement>(".to-top");
    button?.focus();
    return document.activeElement === button;
  });
  expect(hiddenFocusable).toBe(false);
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
  await expect(page.locator(".to-top")).toBeVisible();
  const buttonBox = await page.locator(".to-top").boundingBox();
  expect(buttonBox).not.toBeNull();
  expect(buttonBox!.x).toBeGreaterThan((await page.evaluate(() => window.innerWidth)) - 100);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(".to-top")).toBeHidden();
});

test("to-top button is on the left side in Persian RTL on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/tree/casari");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await page.locator('[data-locale="fa"]').click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await expect(page.locator(".to-top")).toHaveCount(1);
  await expect(page.locator(".to-top")).toBeHidden();
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
  await expect(page.locator(".to-top")).toBeVisible();
  const buttonBox = await page.locator(".to-top").boundingBox();
  expect(buttonBox).not.toBeNull();
  expect(buttonBox!.x).toBeLessThan(100);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(".to-top")).toBeHidden();
});

test("to-top button only exists on tree pages", async ({ page }) => {
  for (const hash of ["#/", "#/guide", "#/about", "#/missing"]) {
    await page.goto(`/${hash}`);
    await expect(page.locator(".to-top")).toHaveCount(0);
  }
  await page.goto("/#/tree/eldar");
  await expect(page.locator(".person-card").first()).toBeVisible();
  await expect(page.locator(".to-top")).toHaveCount(1);
});
