import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { convert } from "../src/convert";

test("exported line chart keeps its Y axis and hover tooltip", { timeout: 180_000 }, async () => {
  const result = await convert({
    input: path.resolve("fixtures/line-chart.canvas.tsx"),
    out: path.resolve("out/line-chart"),
    format: "html",
    theme: "light",
    width: 960,
  });
  assert.ok(result.html);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 700 } });
    await page.goto(pathToFileURL(result.html).href);

    assert.deepEqual(
      await page.locator("[data-y-tick]").evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-y-tick")),
      ),
      ["100%", "120%", "140%", "160%"],
    );
    assert.equal(await page.locator("[data-reference-line='Контрольный уровень']").count(), 1);
    assert.equal(await page.locator("[data-chart-tooltip]").count(), 0);

    await page.locator("[data-hover-column='2']").hover();

    const tooltip = page.getByRole("tooltip");
    await tooltip.waitFor();
    const text = await tooltip.textContent();
    for (const expected of ["120%", "In-sample, % B10", "125.4%", "LODO, % B10", "124.5%", "135.5%"]) {
      assert.ok(text?.includes(expected), `tooltip is missing ${expected}`);
    }
    assert.equal(await page.locator("[data-hover-guide]").count(), 1);
    assert.equal(await page.locator("[data-line-point='0-2']").getAttribute("r"), "4.5");

    await page.locator("h1").hover();
    assert.equal(await page.locator("[data-chart-tooltip]").count(), 0);
  } finally {
    await browser.close();
  }
});
