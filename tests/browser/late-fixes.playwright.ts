import { expect, test } from '@playwright/test';

test.describe('applyLateFixes', () => {
  test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: 'dist/browser/pangu.umd.js' });
    await page.waitForFunction(() => typeof window.pangu !== 'undefined');

    await page.evaluate(() => {
      pangu.taskScheduler.config.enabled = false;
    });
  });

  test('write the fix while the node still holds the bytes it was computed from', async ({ page }) => {
    await page.setContent('<div id="target">氣溫是-5度左右</div>');

    const result = await page.evaluate(() => {
      pangu.spaceNode(document.body);

      const textNode = document.getElementById('target')!.firstChild as Text;
      pangu.applyLateFixes([{ node: textNode, settled: '氣溫是 - 5 度左右', data: '氣溫是 -5 度左右' }]);
      return document.getElementById('target')!.textContent;
    });

    expect(result).toBe('氣溫是 -5 度左右');
  });

  test('drop the fix when the node changed after it was computed', async ({ page }) => {
    await page.setContent('<div id="target">氣溫是-5度左右</div>');

    const result = await page.evaluate(() => {
      pangu.spaceNode(document.body);

      // Something else rewrote the node while the classifier was still thinking
      const textNode = document.getElementById('target')!.firstChild as Text;
      textNode.data = '外部改寫 - 5 度';
      pangu.applyLateFixes([{ node: textNode, settled: '氣溫是 - 5 度左右', data: '氣溫是 -5 度左右' }]);
      return textNode.data;
    });

    expect(result).toBe('外部改寫 - 5 度');
  });

  test('drop the fix when the node left the document', async ({ page }) => {
    await page.setContent('<div id="target">氣溫是-5度左右</div>');

    const result = await page.evaluate(() => {
      pangu.spaceNode(document.body);

      const target = document.getElementById('target')!;
      const textNode = target.firstChild as Text;
      target.remove();
      pangu.applyLateFixes([{ node: textNode, settled: '氣溫是 - 5 度左右', data: '氣溫是 -5 度左右' }]);
      return textNode.data;
    });

    expect(result).toBe('氣溫是 - 5 度左右');
  });

  for (const ignoredMarkup of [
    '<div contenteditable="true"></div>',
    '<div g_editable="true"></div>',
    '<div class="no-pangu-spacing"></div>',
    '<pre></pre>',
    '<code></code>',
    '<kbd></kbd>',
    '<samp></samp>',
    '<tt></tt>',
  ]) {
    test(`drop the late fix after the node moves under ${ignoredMarkup}`, async ({ page }) => {
      await page.setContent('<div id="target">氣溫是-5度左右</div>');

      const result = await page.evaluate((markup) => {
        pangu.spaceNode(document.body);
        const target = document.getElementById('target')!;
        const textNode = target.firstChild as Text;
        let runIdle = () => {};
        window.requestIdleCallback = (callback) => {
          runIdle = () => callback({ didTimeout: false, timeRemaining: () => 50 });
          return 1;
        };
        pangu.taskScheduler.config.enabled = true;
        pangu.applyLateFixes([{ node: textNode, settled: textNode.data, data: '氣溫是 -5 度左右' }]);

        target.insertAdjacentHTML('beforebegin', markup);
        target.previousElementSibling!.appendChild(target);
        runIdle();
        return textNode.data;
      }, ignoredMarkup);

      expect(result).toBe('氣溫是 - 5 度左右');
    });
  }

  test('not re-space a late fix back through the MutationObserver', async ({ page }) => {
    await page.setContent('<div id="target">氣溫是-5度左右</div>');

    await page.evaluate(() => {
      // Stands in for the extension: delete every space between a hyphen-minus and the digit after it. Descending, so a deletion never shifts the indexes still to come
      pangu.onTextNodesSettled = (settledTextNodes) => {
        const lateFixes = [];
        for (const settledTextNode of settledTextNodes) {
          let data = settledTextNode.settled;
          for (let index = data.length - 1; index >= 0; index--) {
            if (data[index] === '-' && data[index + 1] === ' ' && /[0-9]/.test(data[index + 2] ?? '')) {
              data = data.slice(0, index + 1) + data.slice(index + 2);
            }
          }
          if (data !== settledTextNode.settled) {
            lateFixes.push({ node: settledTextNode.node, settled: settledTextNode.settled, data });
          }
        }
        pangu.applyLateFixes(lateFixes);
      };
      pangu.autoSpacePage({ pageDelayMs: 0 });
    });

    // Past the observer's own debounce, so a revert would have landed by now
    await page.waitForTimeout(900);

    expect(await page.evaluate(() => document.getElementById('target')!.textContent)).toBe('氣溫是 -5 度左右');
  });
});
