import { expect, test } from '@playwright/test';

// Browser ESM imports are tested in the Node.js environment since they use the same ES modules
// UMD is the primary browser target
test.describe('Browser UMD imports', () => {
  test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: 'dist/browser/pangu.umd.js' });
    await page.waitForFunction(() => typeof window.pangu !== 'undefined');
  });

  test('handle global pangu object exposure', async ({ page }) => {
    const result = await page.evaluate(() => {
      return {
        hasGlobalPangu: typeof window.pangu !== 'undefined',
        hasAutoSpacePage: typeof window.pangu.autoSpacePage === 'function',
        hasBrowserPanguClass: typeof window.pangu.BrowserPangu === 'function',
        canCreateInstance: new window.pangu.BrowserPangu() instanceof window.pangu.BrowserPangu,
      };
    });

    expect(result.hasGlobalPangu).toBe(true);
    expect(result.hasAutoSpacePage).toBe(true);
    expect(result.hasBrowserPanguClass).toBe(true);
    expect(result.canCreateInstance).toBe(true);
  });

  test('handle text with spacing functionality', async ({ page }) => {
    const result = await page.evaluate(() => {
      const text = 'Hello世界';
      const spaced = pangu.spaceText(text);
      return { original: text, spaced };
    });

    expect(result.spaced).toBe('Hello 世界');
  });

  // Browser regex engines differ, so the timing tests in tests/shared/ cannot catch a rule that is slow only in Safari. Synthetic input
  test('take linear time on a long line', async ({ page }) => {
    const milliseconds = await page.evaluate(() => {
      const startedAt = performance.now();
      pangu.spaceText('中'.repeat(100_000));
      pangu.spaceText('中' + 'a'.repeat(100_000));
      return performance.now() - startedAt;
    });

    expect(milliseconds).toBeLessThan(3000);
  });
});
