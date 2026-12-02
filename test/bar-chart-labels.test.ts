import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { convert } from "../src/convert";

test("wrapped category labels do not shift vertical bars", { timeout: 180_000 }, async () => {
  const result = await convert({
    input: path.resolve("fixtures/bar-chart-labels.canvas.tsx"),
    out: path.resolve("out/bar-chart-labels"),
    format: "html",
    width: 420,
  });
  assert.ok(result.html);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 420, height: 500 } });
    await page.goto(pathToFileURL(result.html).href);

    const boxes = await page.locator("[data-chart='bar'] [data-bar]").evaluateAll((bars) =>
      bars.map((bar) => {
        const box = bar.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, height: box.height };
      }),
    );
    assert.equal(boxes.length, 6);
    for (const seriesIndex of [0, 1]) {
      const sameSeries = [boxes[seriesIndex], boxes[seriesIndex + 2], boxes[seriesIndex + 4]];
      for (const box of sameSeries.slice(1)) {
        assert.ok(Math.abs(box.top - sameSeries[0].top) < 0.5, `bar tops differ: ${JSON.stringify(boxes)}`);
        assert.ok(Math.abs(box.bottom - sameSeries[0].bottom) < 0.5, `bar bottoms differ: ${JSON.stringify(boxes)}`);
        assert.ok(Math.abs(box.height - sameSeries[0].height) < 0.5, `bar heights differ: ${JSON.stringify(boxes)}`);
      }
    }

    await page.locator("[data-bar]").nth(4).hover();
    const tooltip = page.getByRole("tooltip");
    await tooltip.waitFor();
    const text = await tooltip.textContent();
    for (const expected of ["Жалобы 230-ФЗ", "Основная тема", "7.1%", "Вторая тема", "3.2%"]) {
      assert.ok(text?.includes(expected), `tooltip is missing ${expected}`);
    }

    await page.locator("h1").hover();
    assert.equal(await page.locator("[data-chart-tooltip]").count(), 0);
  } finally {
    await browser.close();
  }
});
