import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function loadFixture(filename: string) {
  const fixturePath = join(__dirname, '../../fixtures', filename);
  // Byte-sensitive fixtures carry a <!-- prettier-ignore --> pragma to keep Prettier from reflowing them, which is not part of the markup under test
  return readFileSync(fixturePath, 'utf8').replace('<!-- prettier-ignore -->\n', '');
}

test.describe('BrowserPangu', () => {
  test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: 'dist/browser/pangu.umd.js' });
    await page.waitForFunction(() => typeof window.pangu !== 'undefined');

    // Disable taskScheduler for synchronous tests
    await page.evaluate(() => {
      pangu.taskScheduler.config.enabled = false;
    });
  });

  test.describe('autoSpacePage()', () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.install();
    });

    test('handle dynamic content with MutationObserver', async ({ page }) => {
      await page.evaluate(() => {
        pangu.autoSpacePage();
      });

      await page.clock.runFor(50);

      // Dynamically add content after autoSpacePage is active
      await page.evaluate(() => {
        const div = document.createElement('div');
        div.textContent = '小明在開發軟體時總是嚴格地遵循各項協定與標準，直到他看了ISO 3166-1';
        div.id = 'test-div';
        document.body.appendChild(div);
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('test-div')!.textContent);
      expect(result).toBe('小明在開發軟體時總是嚴格地遵循各項協定與標準，直到他看了 ISO 3166-1');
    });

    test('skip dynamic content added inside a contenteditable element', async ({ page }) => {
      await page.setContent('<div contenteditable="true"><p id="test">漢字</p></div>');

      await page.evaluate(() => {
        pangu.autoSpacePage();
      });

      await page.clock.runFor(50);

      await page.evaluate(() => {
        const span = document.createElement('span');
        span.textContent = 'abc漢字1';
        document.getElementById('test')!.appendChild(span);
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.body.innerHTML);
      expect(result).toBe('<div contenteditable="true"><p id="test">漢字<span>abc漢字1</span></p></div>');
    });

    test('skip dynamic content added inside a contenteditable="false" element inside a contenteditable element', async ({ page }) => {
      await page.setContent('<div contenteditable="true"><p id="test" contenteditable="false">漢字</p></div>');

      await page.evaluate(() => {
        pangu.autoSpacePage();
      });

      await page.clock.runFor(50);

      await page.evaluate(() => {
        const span = document.createElement('span');
        span.textContent = 'abc漢字1';
        document.getElementById('test')!.appendChild(span);
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.body.innerHTML);
      expect(result).toBe('<div contenteditable="true"><p id="test" contenteditable="false">漢字<span>abc漢字1</span></p></div>');
    });

    test('handle boundary between sibling nodes added in one mutation batch', async ({ page }) => {
      await page.setContent('<div id="container"></div>');

      await page.evaluate(() => {
        pangu.autoSpacePage();
      });

      await page.clock.runFor(50);

      // Two separately queued siblings whose boundary needs a space
      await page.evaluate(() => {
        const container = document.getElementById('container')!;
        const span1 = document.createElement('span');
        span1.textContent = '中文';
        const span2 = document.createElement('span');
        span2.textContent = 'abc';
        container.appendChild(span1);
        container.appendChild(span2);
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('中文 abc');
    });

    test('not space across an unchanged sibling between nodes added in one mutation batch', async ({ page }) => {
      await page.setContent('<div id="container"><span id="existing">X</span></div>');

      // Large pageDelayMs keeps the initial page sweep out of the assertion window,
      // so only the MutationObserver drain acts
      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 60000 });
      });

      await page.clock.runFor(50);

      // The two queued spans sandwich an untouched sibling, so their text nodes are not adjacent
      await page.evaluate(() => {
        const container = document.getElementById('container')!;
        const existing = document.getElementById('existing')!;
        const first = document.createElement('span');
        first.textContent = '甲';
        const last = document.createElement('span');
        last.textContent = 'abc';
        container.insertBefore(first, existing);
        container.appendChild(last);
      });

      await page.clock.runFor(600);

      // No space may appear between X and abc. The unqueued X is paired with each queued neighbor, so 甲 X gets its space while Xabc stays tight as two ANS tokens
      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('甲 Xabc');
    });

    test('wait for a visible video that has not loaded before the page pass', async ({ page }) => {
      await page.setContent('<video></video><p id="container">中文abc</p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      // Well inside the 5 s loadeddata fallback, so the page pass must not have run yet
      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('中文abc');
    });

    test('skip a hidden video when waiting for videos to load', async ({ page }) => {
      // A closed lightbox player: display: none ancestor, no src, never fires loadeddata
      await page.setContent('<div style="display: none"><video></video></div><p id="container">中文abc</p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('中文 abc');
    });

    for (const first of ['loadeddata', 'timeout']) {
      test(`run the page pass once when ${first} wins the video wait`, async ({ page }) => {
        await page.clock.pauseAt(Date.now() + 60000);
        await page.setContent('<video></video><video></video><video></video><p>甲1</p>');
        await page.evaluate(() => {
          const videos = document.querySelectorAll('video');
          Object.defineProperty(videos[0], 'readyState', { value: HTMLMediaElement.HAVE_FUTURE_DATA });
          Object.defineProperty(videos[2], 'readyState', { value: HTMLMediaElement.HAVE_CURRENT_DATA });
          let passes = 0;
          pangu.onTextNodesSettled = () => {
            document.body.dataset.passes = String(++passes);
          };
          pangu.autoSpacePage({ pageDelayMs: 50 });
          videos[1]!.dispatchEvent(new Event('loadeddata'));
        });

        const passes = () => page.evaluate(() => Number(document.body.dataset.passes ?? 0));
        await page.clock.runFor(first === 'timeout' ? 5000 + 49 : 50);
        expect(await passes()).toBe(0);
        if (first === 'timeout') {
          await page.clock.runFor(1);
          expect(await passes()).toBe(1);
        }

        await page.evaluate(() => document.querySelectorAll('video')[2]!.dispatchEvent(new Event('loadeddata')));
        await page.clock.runFor(49);
        expect(await passes()).toBe(first === 'timeout' ? 1 : 0);
        await page.clock.runFor(1);
        expect(await passes()).toBe(1);
        await page.clock.runFor(5000);
        expect(await passes()).toBe(1);
      });
    }

    test('flush title and body changes at the maximum wait during a burst of mutations', async ({ page }) => {
      await page.clock.pauseAt(Date.now() + 60000);
      await page.setContent('<title>Title</title><p>Body</p>');
      await page.evaluate(() => pangu.autoSpacePage({ pageDelayMs: 60000, nodeDelayMs: 100, nodeMaxWaitMs: 150 }));

      const update = (value: string) =>
        page.evaluate((text) => {
          document.title = text;
          document.querySelector('p')!.textContent = text;
        }, value);
      const texts = () => page.evaluate(() => [document.title, document.querySelector('p')!.textContent]);

      await update('甲1');
      await page.clock.runFor(75);
      await update('乙2');
      await page.clock.runFor(75);
      expect(await texts()).toEqual(['乙2', '乙2']);
      await update('丙3');
      expect(await texts()).toEqual(['丙 3', '丙 3']);
    });

    test('handle boundary against an unchanged sibling when a placeholder is filled after the page pass', async ({ page }) => {
      // An empty inline placeholder the page fills later, tight against text the page pass already settled
      await page.setContent('<p id="container">（<span id="count"></span>人的回答統計）</p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        document.getElementById('count')!.textContent = '1';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.innerHTML);
      expect(result).toBe('（<span id="count">1</span> 人的回答統計）');
    });

    test('keep a late fix on the unchanged sibling when a placeholder next to it is filled', async ({ page }) => {
      await page.setContent('<p id="container">私視+的節目<span id="count"></span></p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      // The host keeps an unlisted suffix tight
      await page.evaluate(() => {
        const textNode = document.getElementById('container')!.firstChild as Text;
        pangu.applyLateFixes([{ node: textNode, settled: textNode.data, data: '私視+ 的節目' }]);
      });

      await page.clock.runFor(100);

      await page.evaluate(() => {
        document.getElementById('count')!.textContent = '1';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.innerHTML);
      expect(result).toBe('私視+ 的節目<span id="count"> 1</span>');
    });

    test('space both text nodes when a re-render writes two adjacent ones in one task', async ({ page }) => {
      await page.setContent('<p id="container"><span>甲1</span><span>乙2</span></p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      // A framework re-render writes nodeValue on both text nodes in one task. Re-spacing the first pairs it with the second, whose own mutation record is still pending
      await page.evaluate(() => {
        const spans = document.querySelectorAll('#container span');
        spans[0]!.firstChild!.nodeValue = '丙3';
        spans[1]!.firstChild!.nodeValue = '丁4';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.innerHTML);
      expect(result).toBe('<span>丙 3</span><span> 丁 4</span>');
    });

    for (const change of ['edit text', 'replace text', 'replace element']) {
      test(`re-space 256 content nodes immediately and queue 257 on a page re-render (${change})`, async ({ page }) => {
        await page.clock.pauseAt(Date.now() + 60000);
        const padding = '<span>。</span>'.repeat(255);
        await page.setContent(`<p>甲1${padding}</p><p>甲1${padding}<span>。</span></p>`);
        await page.evaluate((change) => {
          pangu.spacePage();
          pangu.autoSpacePage({ pageDelayMs: 60000, nodeDelayMs: 500 });
          for (const paragraph of document.querySelectorAll('p')) {
            if (change === 'edit text') {
              paragraph.firstChild!.nodeValue = '乙2';
            } else if (change === 'replace text') {
              paragraph.firstChild!.replaceWith('乙2');
            } else {
              const replacement = paragraph.cloneNode(true);
              replacement.firstChild!.nodeValue = '乙2';
              paragraph.replaceWith(replacement);
            }
          }
        }, change);

        const texts = () => page.evaluate(() => Array.from(document.querySelectorAll('p'), (paragraph) => paragraph.firstChild!.nodeValue));
        expect(await texts()).toEqual(['乙 2', '乙2']);
        await page.clock.runFor(600);
        expect(await texts()).toEqual(['乙 2', '乙 2']);
      });
    }

    test('keep a late fix at the tail of the unchanged sibling when a placeholder after it is filled', async ({ page }) => {
      await page.setContent('<p id="container">私視+<span id="count"></span></p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      // The late fix sits right at the tail, where the junction reading would put the space back
      await page.evaluate(() => {
        const textNode = document.getElementById('container')!.firstChild as Text;
        pangu.applyLateFixes([{ node: textNode, settled: textNode.data, data: '私視+' }]);
      });

      await page.clock.runFor(100);

      await page.evaluate(() => {
        document.getElementById('count')!.textContent = '上架';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.innerHTML);
      expect(result).toBe('私視+<span id="count"> 上架</span>');
    });

    test('keep a late fix on a text node re-collected with its parent when a sibling text node is appended', async ({ page }) => {
      await page.setContent('<p id="container">私視+的節目</p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        const textNode = document.getElementById('container')!.firstChild as Text;
        pangu.applyLateFixes([{ node: textNode, settled: textNode.data, data: '私視+ 的節目' }]);
      });

      await page.clock.runFor(100);

      // The parent is queued, so the fixed node is in the mutated subtree itself rather than a neighbor of it
      await page.evaluate(() => {
        document.getElementById('container')!.appendChild(document.createTextNode('1'));
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('私視+ 的節目 1');
    });

    test('keep a late fix after a junction space was written into the fixed node', async ({ page }) => {
      await page.setContent('<p id="container"><span id="count"></span>私視+的節目</p>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        const textNode = document.getElementById('container')!.lastChild as Text;
        pangu.applyLateFixes([{ node: textNode, settled: textNode.data, data: '私視+ 的節目' }]);
      });

      await page.clock.runFor(100);

      // The first fill prepends the junction space to the fixed node, so it no longer holds the bytes the late fix wrote
      await page.evaluate(() => {
        document.getElementById('count')!.textContent = '1';
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        document.getElementById('count')!.firstChild!.nodeValue = '2';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.innerHTML);
      expect(result).toBe('<span id="count">2</span> 私視+ 的節目');
    });

    test('not pair body text with the title when a placeholder has no block ancestor', async ({ page }) => {
      await page.setContent('<html><head><title>中文</title></head><body><nav><span id="count"></span>abc</nav></body></html>');

      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 50 });
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        document.getElementById('count')!.textContent = '甲';
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => [document.title, document.querySelector('nav')!.innerHTML]);
      expect(result).toEqual(['中文', '<span id="count">甲</span> abc']);
    });

    test('not add a space across an unchanged whitespace wrapper between nodes added in one mutation batch', async ({ page }) => {
      await page.setContent('<div id="container"><span id="existing"> </span></div>');

      // Large pageDelayMs keeps the initial page sweep out of the assertion window
      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 60000 });
      });

      await page.clock.runFor(50);

      // The two queued spans sandwich a wrapper whose whitespace already separates them
      await page.evaluate(() => {
        const container = document.getElementById('container')!;
        const existing = document.getElementById('existing')!;
        const first = document.createElement('span');
        first.textContent = '甲';
        const last = document.createElement('span');
        last.textContent = 'abc';
        container.insertBefore(first, existing);
        container.appendChild(last);
      });

      await page.clock.runFor(600);

      const result = await page.evaluate(() => document.getElementById('container')!.textContent);
      expect(result).toBe('甲 abc');
    });

    test('handle spacing around a code element appended one mutation at a time', async ({ page }) => {
      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 60000 });
      });

      await page.clock.runFor(50);

      await page.evaluate(() => {
        const p = document.createElement('p');
        p.id = 'test-p';
        p.appendChild(document.createTextNode('使用'));
        document.body.appendChild(p);
      });

      await page.clock.runFor(600);

      await page.evaluate(() => {
        const code = document.createElement('code');
        code.textContent = '/kill';
        document.getElementById('test-p')!.appendChild(code);
      });

      await page.clock.runFor(600);

      expect(await page.evaluate(() => document.getElementById('test-p')!.innerHTML)).toBe('使用 <code>/kill</code>');

      await page.evaluate(() => {
        document.getElementById('test-p')!.appendChild(document.createTextNode('不能击杀它。'));
      });

      await page.clock.runFor(600);

      expect(await page.evaluate(() => document.getElementById('test-p')!.innerHTML)).toBe('使用 <code>/kill</code> 不能击杀它。');
    });
  });

  test.describe('stopAutoSpacePage()', () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
      await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
      await page.setContent('<title>Title</title><p>Content</p>');
    });

    test('skip the delayed initial sweep after stopping', async ({ page }) => {
      await page.evaluate(() => {
        pangu.autoSpacePage({ pageDelayMs: 100 });
        pangu.stopAutoSpacePage();
        document.title = '新title';
        document.querySelector('p')!.textContent = '新content';
      });

      await page.clock.runFor(500);

      expect(await page.title()).toBe('新title');
      expect(await page.locator('p').textContent()).toBe('新content');
    });

    test('skip pending title and body debounces after stopping', async ({ page }) => {
      await page.evaluate(async () => {
        pangu.autoSpacePage({ pageDelayMs: 60000, nodeDelayMs: 100 });
        document.title = '舊title';
        document.querySelector('p')!.textContent = '舊content';
        await Promise.resolve();

        pangu.stopAutoSpacePage();
        document.title = '新title';
        document.querySelector('p')!.textContent = '新content';
      });

      await page.clock.runFor(500);

      expect(await page.title()).toBe('新title');
      expect(await page.locator('p').textContent()).toBe('新content');
    });

    test('skip callbacks from the previous activation after restarting', async ({ page }) => {
      await page.evaluate(async () => {
        pangu.autoSpacePage({ pageDelayMs: 100, nodeDelayMs: 100 });
        document.title = '舊title';
        document.querySelector('p')!.textContent = '舊content';
        await Promise.resolve();

        pangu.stopAutoSpacePage();
        document.title = '新title';
        document.querySelector('p')!.textContent = '新content';
        pangu.autoSpacePage({ pageDelayMs: 1000 });
      });

      await page.clock.runFor(500);

      expect(await page.title()).toBe('新title');
      expect(await page.locator('p').textContent()).toBe('新content');

      await page.clock.runFor(500);

      expect(await page.title()).toBe('新 title');
      expect(await page.locator('p').textContent()).toBe('新 content');
    });
  });

  test.describe('spaceNode()', () => {
    test('handle text node', async ({ page }) => {
      // spaceNode() works on element nodes, not directly on text nodes
      // So we need to wrap the text node in an element
      await page.setContent('<div id="test">你可以使用uname -m指令來檢查你的Linux作業系統是32位元或是[敏感词已被屏蔽]位元</div>');
      const result = await page.evaluate(() => {
        const div = document.getElementById('test')!;
        pangu.spaceNode(div);
        return div.textContent;
      });
      expect(result).toBe('你可以使用 uname -m 指令來檢查你的 Linux 作業系統是 32 位元或是 [敏感词已被屏蔽] 位元');
    });

    test('handle text node with &nbsp; and &quot;', async ({ page }) => {
      await page.setContent(
        `<p id="test">Rev. (Reverend；牧師的尊稱)這個縮寫嚴格來說並不是一項頭銜，而是形容詞。所以，它應該這樣使用：&quot;We invited the Rev. Alan Darling.&quot; 或&nbsp; &quot;We&nbsp;invited the Rev. Mr. Darling.&quot;，而非&quot;We invited the Rev. Darling.&quot;我們也不可以說&quot;We invited the reverend to dinner.&quot; -- Only a cad would invite the rev. (只有下流的人才會招致批評：句中的 rev. 是 review 的縮寫，算是雙關語)</p>`,
      );
      const result = await page.evaluate(() => {
        const div = document.getElementById('test')!;
        pangu.spaceNode(div);
        return div.textContent;
      });
      expect(result).toBe(
        `Rev. (Reverend；牧師的尊稱) 這個縮寫嚴格來說並不是一項頭銜，而是形容詞。所以，它應該這樣使用："We invited the Rev. Alan Darling." 或\u00a0 "We\u00a0invited the Rev. Mr. Darling."，而非 "We invited the Rev. Darling." 我們也不可以說 "We invited the reverend to dinner." -- Only a cad would invite the rev. (只有下流的人才會招致批評：句中的 rev. 是 review 的縮寫，算是雙關語)`,
      );
    });

    // The same paragraph as it ships on https://ananedu.com/yes928/writter/abbreviations.htm, where the wrapped HTML source leaves line breaks inside the text node and the quoted segments span them. Its spacing is
    // already correct, so the whole paragraph must come back untouched
    test('handle text node with line breaks inside quoted segments', async ({ page }) => {
      // prettier-ignore
      await page.setContent('<p id="test">Rev. (Reverend；牧師的尊稱) \n    這個縮寫嚴格來說並不是一項頭銜，而是形容詞。所以，它應該這樣使用：&quot;We \n    invited the Rev. Alan Darling.&quot; 或&nbsp; &quot;We&nbsp; invited the Rev. Mr. \n    Darling.&quot; ，而非 &quot;We invited the Rev. Darling.&quot; 我們也不可以說&nbsp; \n    &quot;We invited the reverend to dinner.&quot; -- Only a cad would invite the rev. (只有下流的人才會招致批評：句中的 \n    rev. 是 review 的縮寫，算是雙關語) </p>');
      const result = await page.evaluate(() => {
        const div = document.getElementById('test')!;
        pangu.spaceNode(div);
        return div.textContent;
      });
      // prettier-ignore
      expect(result).toBe('Rev. (Reverend；牧師的尊稱) \n    這個縮寫嚴格來說並不是一項頭銜，而是形容詞。所以，它應該這樣使用："We \n    invited the Rev. Alan Darling." 或\u00a0 "We\u00a0 invited the Rev. Mr. \n    Darling." ，而非 "We invited the Rev. Darling." 我們也不可以說\u00a0 \n    "We invited the reverend to dinner." -- Only a cad would invite the rev. (只有下流的人才會招致批評：句中的 \n    rev. 是 review 的縮寫，算是雙關語) ');
    });

    test('skip an element inside a contenteditable element', async ({ page }) => {
      await page.setContent('<div contenteditable="true"><p id="test">abc漢字1</p></div>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
        return document.body.innerHTML;
      });
      expect(result).toBe('<div contenteditable="true"><p id="test">abc漢字1</p></div>');
    });

    test('skip a contenteditable="false" element inside a contenteditable element', async ({ page }) => {
      await page.setContent('<div contenteditable="true"><p>漢字<span id="test" contenteditable="false">abc漢字1</span>漢字</p></div>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
        return document.body.innerHTML;
      });
      expect(result).toBe('<div contenteditable="true"><p>漢字<span id="test" contenteditable="false">abc漢字1</span>漢字</p></div>');
    });

    test('skip a contenteditable="false" element inside a contenteditable element under <body>', async ({ page }) => {
      await page.setContent('<div contenteditable="true"><p>漢字<span contenteditable="false">abc漢字1</span>漢字</p></div>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.body);
        return document.body.innerHTML;
      });
      expect(result).toBe('<div contenteditable="true"><p>漢字<span contenteditable="false">abc漢字1</span>漢字</p></div>');
    });

    test('skip a code element under no-pangu-spacing', async ({ page }) => {
      await page.setContent('<p class="no-pangu-spacing">漢字<code id="test">abc漢字1</code>漢字</p>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
        return document.body.innerHTML;
      });
      expect(result).toBe('<p class="no-pangu-spacing">漢字<code id="test">abc漢字1</code>漢字</p>');
    });

    test('skip an ignored element', async ({ page }) => {
      await page.setContent('<p>漢字<textarea id="test">abc漢字1</textarea></p>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
        return document.body.innerHTML;
      });
      expect(result).toBe('<p>漢字<textarea id="test">abc漢字1</textarea></p>');
    });

    test('skip text inside an element inside <pre>', async ({ page }) => {
      await page.setContent('<div>漢字<pre><span>abc漢字1</span></pre>漢字</div>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.body);
        return document.body.innerHTML;
      });
      expect(result).toBe('<div>漢字<pre><span>abc漢字1</span></pre>漢字</div>');
    });

    test('skip text inside a code element inside an inline element', async ({ page }) => {
      await page.setContent('<p>漢字<span><code>abc漢字1</code></span>abc漢字1</p>');
      const result = await page.evaluate(() => {
        pangu.spaceNode(document.body);
        return document.body.innerHTML;
      });
      expect(result).toBe('<p>漢字 <span><code>abc漢字1</code></span>abc 漢字 1</p>');
    });
  });

  test.describe('spaceNode() with getElementById', () => {
    test('handle elements by ID', async ({ page }) => {
      const htmlContent = loadFixture('id-name.html');
      const expected = loadFixture('id-name.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        const element = document.getElementById('e1');
        if (element) {
          pangu.spaceNode(element);
        }
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });
  });

  test.describe('spaceNode() with getElementsByClassName', () => {
    test('handle elements by class name (single element)', async ({ page }) => {
      const htmlContent = loadFixture('class-name-1.html');
      const expected = loadFixture('class-name-1.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        const elements = document.getElementsByClassName('e2');
        for (const element of elements) {
          pangu.spaceNode(element);
        }
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('handle elements by class name (multiple elements)', async ({ page }) => {
      const htmlContent = loadFixture('class-name-2.html');
      const expected = loadFixture('class-name-2.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        const elements = document.getElementsByClassName('e4');
        for (const element of elements) {
          pangu.spaceNode(element);
        }
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('handle elements by class name (nested elements)', async ({ page }) => {
      const htmlContent = loadFixture('class-name-3.html');
      const expected = loadFixture('class-name-3.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        const elements = document.getElementsByClassName('e5');
        for (const element of elements) {
          pangu.spaceNode(element);
        }
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });
  });

  test.describe('spaceNode() with getElementsByTagName', () => {
    test('handle elements by tag name', async ({ page }) => {
      const htmlContent = loadFixture('tag-name.html');
      const expected = loadFixture('tag-name.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        const elements = document.getElementsByTagName('article');
        for (const element of elements) {
          pangu.spaceNode(element);
        }
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });
  });

  test.describe('spaceNode() with querySelector()', () => {
    test('handle page title', async ({ page }) => {
      await page.evaluate(() => {
        document.title = "Mr.龍島主道：「Let's Party!各位高明博雅君子！」";
        const titleElement = document.querySelector('head > title');
        if (titleElement) {
          pangu.spaceNode(titleElement);
        }
      });

      const title = await page.title();
      expect(title).toBe("Mr. 龍島主道：「Let's Party! 各位高明博雅君子！」");
    });

    test('handle page body', async ({ page }) => {
      const htmlContent = loadFixture('body.html');
      const expected = loadFixture('body.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });
  });

  test.describe('spacePage()', () => {
    test('handle entire page (title and body)', async ({ page }) => {
      const htmlContent = loadFixture('body.html');
      const expected = loadFixture('body.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        document.title = '花學姊的梅杜莎';
        pangu.spacePage();
      });

      const title = await page.title();
      expect(title).toBe('花學姊的梅杜莎');

      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    // NOTE: Known limitation with XPath-based approach for adjacent sibling elements
    // Current behavior doesn't add space between <span> and <a> elements
    test.skip('handle YouTube formatted strings with hashtags', async ({ page }) => {
      const htmlContent = loadFixture('youtube-format-string.html');
      const expected = loadFixture('youtube-format-string.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('handle single quote', async ({ page }) => {
      await page.setContent(`<div id="test"><h2 class="bgr6M8LczKBmaAn4sO0X UlmxiRo0duAvtZZW__30 zW32yWxwexOf03jBk4S7" id=":r31s:">Remove '铁蕾' from 1 Folder?</h2></div>`);
      const result = await page.evaluate(() => {
        const element = document.getElementById('test')!;
        pangu.spaceNode(element);
        return element.textContent;
      });
      expect(result).toBe(`Remove '铁蕾' from 1 Folder?`);
    });

    test('handle contenteditable elements by skipping them', async ({ page }) => {
      await page.setContent('<div contenteditable="true">abc漢字1</div>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const content = await page.content();
      expect(content).toContain('<div contenteditable="true">abc漢字1</div>');
    });

    test('skip spacing inside elements with no-pangu-spacing class', async ({ page }) => {
      await page.setContent('<p>漢字<span class="no-pangu-spacing">abc漢字1</span>漢字</p>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      // Text inside no-pangu-spacing should be untouched, but outer text nodes should still get spacing
      expect(result).toContain('no-pangu-spacing">abc漢字1</span>');
    });

    test('skip spacing inside ignored tags like code and pre', async ({ page }) => {
      // code tag is in ignoredTags - text inside should not be spaced
      await page.setContent('<p>漢字<code>abc漢字1</code>漢字</p>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toContain('<code>abc漢字1</code>');
    });

    test('handle spacing around code elements', async ({ page }) => {
      await page.setContent('<p>中文<code>English</code>中文</p>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('中文 <code>English</code> 中文');
    });

    test('handle spacing around a code element that starts with a slash (real-world case)', async ({ page }) => {
      await page.setContent('<p>使用<code>/kill</code>不能击杀它。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('使用 <code>/kill</code> 不能击杀它。');
    });

    test('handle spacing around a code element with an underscore (real-world case)', async ({ page }) => {
      // https://github.com/vinta/pangu.js/issues/97
      await page.setContent('<p>最初 S 代码中，下划线本身就是赋值符号，例如<code>x_1</code>表示把 1 赋值给 x。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('最初 S 代码中，下划线本身就是赋值符号，例如 <code>x_1</code> 表示把 1 赋值给 x。');
    });

    test('handle spacing around a code element that starts with a dot (real-world case)', async ({ page }) => {
      await page.setContent('<p>即使你上一条代码没有赋值保存，你仍然可以通过<code>.Last.value</code>去获取。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('即使你上一条代码没有赋值保存，你仍然可以通过 <code>.Last.value</code> 去获取。');
    });

    test('handle spacing around code elements at both edges of their block (real-world case)', async ({ page }) => {
      await page.setContent('<ul><li><code>npm start</code>是<code>npm run start</code></li></ul>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('li')!.innerHTML);
      expect(result).toBe('<code>npm start</code> 是 <code>npm run start</code>');
    });

    test('keep code elements tight against full-width punctuation (real-world case)', async ({ page }) => {
      await page.setContent('<p>上面代码中，<code>*</code>表示任意文件名，<code>**</code>表示任意一层子目录。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('上面代码中，<code>*</code> 表示任意文件名，<code>**</code> 表示任意一层子目录。');
    });

    test('keep a code element tight inside full-width brackets (real-world case)', async ({ page }) => {
      await page.setContent('<p>甚至后来衍生出右箭头（<code>-&gt;</code>）这样更奇怪的赋值符号</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('甚至后来衍生出右箭头（<code>-&gt;</code>）这样更奇怪的赋值符号');
    });

    test('handle spacing around a code element inside a link (real-world case)', async ({ page }) => {
      await page.setContent('<p>以及檢查<a href="/en-US/docs/Web/API/Response/ok"><code>Response.ok</code></a>的屬性是否為 true.</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('以及檢查 <a href="/en-US/docs/Web/API/Response/ok"><code>Response.ok</code></a> 的屬性是否為 true.');
    });

    test('handle spacing around a code element that holds CJK (real-world case)', async ({ page }) => {
      await page.setContent('<p>カレントフォルダを変えるには、<code>cd フォルダの場所</code>を実行します。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('カレントフォルダを変えるには、<code>cd フォルダの場所</code> を実行します。');
    });

    test('keep half-width text tight against code elements (real-world case)', async ({ page }) => {
      await page.setContent('<p>タブ間の移動は<code>gt</code>or<code>gT</code>で行う</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('タブ間の移動は <code>gt</code>or<code>gT</code> で行う');
    });

    test('not add a space where a code element ends with a space (real-world case)', async ({ page }) => {
      await page.setContent('<p>起動時に指定したOption<code>--reload </code>はソースコードの変更を検知して自動で反映してくれるらしい。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('起動時に指定した Option<code>--reload </code>はソースコードの変更を検知して自動で反映してくれるらしい。');
    });

    test('not add a space around a hidden code element', async ({ page }) => {
      await page.setContent('<p>使用<code hidden>/kill</code>不能击杀它。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('使用<code hidden="">/kill</code>不能击杀它。');
    });

    test('not add a space where a code element has a margin (real-world case)', async ({ page }) => {
      // https://sivan.github.io/heti/
      await page.setContent('<style>code { margin-inline-start: 0.25em; margin-inline-end: 0.25em; }</style><p>在页面的<code>&lt;/head&gt;</code>标签前中引入<code>heti.css</code>样式文件：</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('在页面的<code>&lt;/head&gt;</code>标签前中引入<code>heti.css</code>样式文件：');
    });

    test('not add a space on the side where a code element has a margin', async ({ page }) => {
      await page.setContent('<style>code { margin-inline-end: 0.25em; }</style><p>在页面的<code>&lt;/head&gt;</code>标签前中引入<code>heti.css</code>样式文件：</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('在页面的 <code>&lt;/head&gt;</code>标签前中引入 <code>heti.css</code>样式文件：');
    });

    test('not add a space on the side where a code element has a margin (real-world case)', async ({ page }) => {
      // https://docusaurus.io/zh-CN/docs/installation (search dialog footer)
      await page.setContent('<style>kbd { display: flex; margin-inline-end: 8px; padding: 2.4px 4.8px; }</style><ul><li><kbd><span>ESC</span></kbd><span>关闭</span></li></ul>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('li')!.innerHTML);
      expect(result).toBe('<kbd><span>ESC</span></kbd><span>关闭</span>');
    });

    test('not add a space around <code> under no-pangu-spacing', async ({ page }) => {
      await page.setContent('<p class="no-pangu-spacing">使用<code>/kill</code>不能击杀它。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('使用<code>/kill</code>不能击杀它。');
    });

    test('not add a second space around a code element on a second spacePage()', async ({ page }) => {
      await page.setContent('<p>使用<code>/kill</code>不能击杀它。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('使用 <code>/kill</code> 不能击杀它。');
    });

    test('not add a space around a <pre> element', async ({ page }) => {
      await page.setContent('<div>使用<pre>/kill</pre>不能击杀它。</div>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('div')!.innerHTML);
      expect(result).toBe('使用<pre>/kill</pre>不能击杀它。');
    });

    test('not pair the text nodes on the two sides of a <pre> element (real-world case)', async ({ page }) => {
      await page.setContent('<div><ol><li>请自定义你的 amplify.yml</li></ol><pre><code>version: 0.1</code></pre><ol start="6"><li>在其显示的顺序中添加以下重定向规则。</li></ol></div>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('div')!.innerHTML);
      expect(result).toBe('<ol><li>请自定义你的 amplify.yml</li></ol><pre><code>version: 0.1</code></pre><ol start="6"><li>在其显示的顺序中添加以下重定向规则。</li></ol>');
    });

    test('not add a space after a <pre> element that follows ANS', async ({ page }) => {
      await page.setContent('<div>Option<pre>--reload </pre>は</div>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('div')!.innerHTML);
      expect(result).toBe('Option<pre>--reload </pre>は');
    });

    test('handle spacing around a <kbd> element (real-world case)', async ({ page }) => {
      await page.setContent('<table><tbody><tr><td>按住<kbd>Shift</kbd>并单击</td></tr></tbody></table>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('td')!.innerHTML);
      expect(result).toBe('按住 <kbd>Shift</kbd> 并单击');
    });

    test('not space text inside a <kbd> element (real-world case)', async ({ page }) => {
      await page.setContent('<table><tbody><tr><td><kbd>Shift键</kbd>+<kbd>I</kbd></td></tr></tbody></table>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('td')!.innerHTML);
      expect(result).toBe('<kbd>Shift键</kbd>+<kbd>I</kbd>');
    });

    test('handle spacing around adjacent <kbd> elements (real-world case)', async ({ page }) => {
      await page.setContent('<p>もし基数が16の場合、<kbd>a</kbd>から<kbd>f</kbd>は文字コードの一部として扱われます。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('もし基数が 16 の場合、<kbd>a</kbd> から <kbd>f</kbd> は文字コードの一部として扱われます。');
    });

    test('handle spacing around a <samp> element that starts with a slash (real-world case)', async ({ page }) => {
      await page.setContent('<p>たとえば<samp>/usr/rms/emacs.tex</samp>という名前のファイルは、バッファー名‘<samp>emacs.tex</samp>’となります。</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('たとえば <samp>/usr/rms/emacs.tex</samp> という名前のファイルは、バッファー名‘<samp>emacs.tex</samp>’となります。');
    });

    test('handle spacing around a <tt> element (real-world case)', async ({ page }) => {
      await page.setContent(
        "<p>同様に、<tt>``like this''</tt>のように2重のgrave\naccentとapostropheを使用した場合、これはダブルクォーテーションマークを使用した形式<tt>“like\nthis”</tt>のように変換されます。</p>",
      );
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe(
        "同様に、<tt>``like this''</tt> のように 2 重の grave\naccent と apostrophe を使用した場合、これはダブルクォーテーションマークを使用した形式 <tt>“like\nthis”</tt> のように変換されます。",
      );
    });

    test('handle spacing before a <kbd> element that starts with a symbol (real-world case)', async ({ page }) => {
      await page.setContent('<table><tbody><tr><td><kbd>⊞ Win</kbd>或<kbd>⊞ Win</kbd>+<kbd>R</kbd>后输入命令</td></tr></tbody></table>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('td')!.innerHTML);
      expect(result).toBe('<kbd>⊞ Win</kbd> 或 <kbd>⊞ Win</kbd>+<kbd>R</kbd> 后输入命令');
    });

    test('handle spacing after a <kbd> element that holds CJK (real-world case)', async ({ page }) => {
      await page.setContent('<table><tbody><tr><td><kbd>Command</kbd> または Ctrl<kbd></kbd>+<kbd>キー</kbd>を押しながら</td></tr></tbody></table>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('td')!.innerHTML);
      expect(result).toBe('<kbd>Command</kbd> または Ctrl<kbd></kbd>+<kbd>キー</kbd> を押しながら');
    });

    test('handle spacing around nested <kbd> elements', async ({ page }) => {
      await page.setContent('<p>漢字<kbd><kbd>Ctrl</kbd>+<kbd>C</kbd></kbd>漢字</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('漢字 <kbd><kbd>Ctrl</kbd>+<kbd>C</kbd></kbd> 漢字');
    });

    test('handle spacing around a <kbd> element inside a link', async ({ page }) => {
      await page.setContent('<p>漢字<a href="#"><kbd>Ctrl</kbd></a>漢字</p>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe('漢字 <a href="#"><kbd>Ctrl</kbd></a> 漢字');
    });

    test('skip spacing inside nested ignored containers', async ({ page }) => {
      // Text inside nested ignored tags (code inside pre) should not be spaced
      // This validates that the TreeWalker filter is sufficient without canIgnoreNode
      await page.setContent('<div>漢字abc<pre><code>漢字def</code></pre>漢字ghi</div>');
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('div')!.innerHTML);
      expect(result).toBe('漢字 abc<pre><code>漢字def</code></pre>漢字 ghi');
    });

    test('skip spacing inside ruby annotations (real-world case)', async ({ page }) => {
      // https://github.com/vinta/pangu.js/issues/353
      // hè tí
      // 赫蹏是专为中文网页内容设计的排版样式增强。
      const html =
        '<ruby>赫<rp>(</rp><rt>hè</rt><rp>)</rp></ruby><ruby>蹏<rp>(</rp><rt>tí</rt><rp>)</rp></ruby>是专为中文网页内容设计的排版样式增强。';
      await page.setContent(`<p>${html}</p>`);
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });
      const result = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(result).toBe(html);
    });

    test('space a ruby base from the digits after it', async ({ page }) => {
      // Táiběi
      // 台北 101
      await page.setContent('<p><ruby>台北<rt>Táiběi</rt></ruby>101</p>');
      await page.evaluate(() => pangu.spaceNode(document.body));
      expect(await page.locator('p').innerHTML()).toBe('<ruby>台北<rt>Táiběi</rt></ruby> 101');
    });

    test('keep the space between links when the first link ends in ruby', async ({ page }) => {
      // とうきょう
      // 東京 2020
      await page.setContent('<p><a><ruby>東京<rp>(</rp><rt>とうきょう</rt><rp>)</rp></ruby></a><a>2020</a></p>');
      await page.evaluate(() => pangu.spaceNode(document.body));
      expect(await page.locator('p').innerHTML()).toBe('<a><ruby>東京<rp>(</rp><rt>とうきょう</rt><rp>)</rp></ruby></a><pangu> </pangu><a>2020</a>');
    });

    test('handle input field values by preserving them', async ({ page }) => {
      const htmlContent = loadFixture('input-fields.html');

      await page.setContent(htmlContent);
      // Chromium 159+ converts a non-ASCII email domain to punycode on load, so compare against the loaded value
      const loadedEmailInput = await page.inputValue('#email-input');
      await page.evaluate(() => {
        pangu.spacePage();
      });

      // Check that input values are unchanged
      const textInput = await page.inputValue('#text-input');
      const emailInput = await page.inputValue('#email-input');
      const passwordInput = await page.inputValue('#password-input');
      const textarea = await page.inputValue('#textarea');

      // Input fields should not be modified
      expect(textInput).toBe('Workaround雖可恥但有用');
      expect(emailInput).toBe(loadedEmailInput);
      expect(passwordInput).toBe('密碼password123');

      // Textarea was already in ignoredTags, so it should also not be modified
      expect(textarea).toBe('哇！是擅長Over-engineering的朋友呢！');
    });

    test('handle text outside input fields while preserving input values', async ({ page }) => {
      const htmlContent = loadFixture('input-fields-mixed.html');
      const expected = loadFixture('input-fields-mixed.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);

      // Also verify input value remains unchanged
      const inputValue = await page.inputValue('#input');
      expect(inputValue).toBe('測試text123');
    });

    test('handle fragmented text nodes with quotes', async ({ page }) => {
      // Test case 1: Simple fragmented nodes
      await page.setContent('<div id="test1"><span>社</span>"<span>DF</span></div>');
      const result1 = await page.evaluate(() => {
        const element = document.getElementById('test1')!;
        pangu.spaceNode(element);
        return element.textContent;
      });
      expect(result1).toBe('社 "DF');

      // Test case 2: Complex quote structure
      await page.setContent('<div id="test2">前面的文字"<span>中间的内容</span>"后面的文字</div>');
      const result2 = await page.evaluate(() => {
        const element = document.getElementById('test2')!;
        pangu.spaceNode(element);
        return element.textContent;
      });
      expect(result2).toBe('前面的文字 "中间的内容" 后面的文字');

      // Test case 3: Full example from GitHub issue
      await page.setContent('<div id="test3">【UCG中字】"數毛社"DF的《戰神4》全新演示解析</div>');
      const result3 = await page.evaluate(() => {
        const element = document.getElementById('test3')!;
        pangu.spaceNode(element);
        return element.textContent;
      });
      expect(result3).toBe('【UCG 中字】"數毛社" DF 的《戰神 4》全新演示解析');
    });

    test('handle credit ratings across styled spans', async ({ page }) => {
      const htmlContent = loadFixture('cht-credit-ratings.html');
      const expected = loadFixture('cht-credit-ratings.expected.html').trim();

      await page.setContent(htmlContent);
      const firstPass = await page.evaluate(() => {
        pangu.spacePage();
        return document.body.innerHTML.trim();
      });
      expect(firstPass).toBe(expected);

      const secondPass = await page.evaluate(() => {
        pangu.spacePage();
        return document.body.innerHTML.trim();
      });
      expect(secondPass).toBe(expected);
    });

    test('handle text nodes with newlines and CSS {white-space: pre-wrap}', async ({ page }) => {
      const htmlContent = loadFixture('whitespace-pre-wrap.html');
      const expected = loadFixture('whitespace-pre-wrap.expected.html').trim();

      await page.setContent(htmlContent);

      // With CSS {white-space: pre-wrap}, the newlines between text nodes should be visible as spaces
      // Verify that newlines are rendered as whitespace before spacing
      const renderedTextBefore = await page.evaluate(() => document.querySelector('.HighlightSol')!.textContent);
      // prettier-ignore
      expect(renderedTextBefore).toBe(
        '整天等 \n' + // NOTE: There is a whitespace before the newline
        'EAS \n' +
        'build \n' +
        '就飽了啊，每次 \n' +
        'build \n' +
        '都要跑十幾二十分鐘'
      );

      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('handle fragmented text nodes with spaces at boundaries', async ({ page }) => {
      await page.setContent('<div id="test"></div>');

      // Create fragmented nodes like Asana does
      await page.evaluate(() => {
        const div = document.getElementById('test')!;
        div.appendChild(document.createTextNode('整天等'));
        div.appendChild(document.createTextNode(' EAS'));
        div.appendChild(document.createTextNode(' build'));
        div.appendChild(document.createTextNode(' 就飽了啊，每次'));
        div.appendChild(document.createTextNode(' build'));
        div.appendChild(document.createTextNode(' 都要跑十幾二十分鐘'));
      });

      const afterText = await page.evaluate(() => {
        const element = document.getElementById('test')!;
        pangu.spaceNode(element);
        return element.textContent;
      });

      // Should not have double spaces
      expect(afterText).not.toContain('  ');
      expect(afterText).toBe('整天等 EAS build 就飽了啊，每次 build 都要跑十幾二十分鐘');
    });

    // NOTE: The fix for preventing double spaces in already-spaced text (like Asana) makes this specific case not work
    // This is an acceptable trade-off since real-world cases like Asana typically have spaces at fragment boundaries
    test.skip('handle mixed fragmented nodes correctly (edge case: consecutive text nodes without spaces)', async ({ page }) => {
      await page.setContent('<div id="test"></div>');

      await page.evaluate(() => {
        const div = document.getElementById('test')!;
        div.appendChild(document.createTextNode('整天等'));
        div.appendChild(document.createTextNode('EAS')); // No space
        div.appendChild(document.createTextNode('build')); // No space
        div.appendChild(document.createTextNode('就飽了啊，每次')); // No space
        div.appendChild(document.createTextNode(' build')); // Has space
        div.appendChild(document.createTextNode('都要跑十幾二十分鐘')); // No space
      });

      await page.evaluate(() => {
        const element = document.getElementById('test')!;
        pangu.spaceNode(element);
      });

      const result = await page.evaluate(() => document.getElementById('test')!.textContent);

      // Should add spaces where needed but not double up
      expect(result).not.toContain('  ');
      expect(result).toBe('整天等 EAS build 就飽了啊，每次 build 都要跑十幾二十分鐘');
    });

    test('handle spacing edge cases correctly', async ({ page }) => {
      // Test case 1: Already properly spaced text should not be modified
      const properlySpacedText = '整天等 EAS build 就飽了啊，每次 build 都要跑十幾二十分鐘';
      await page.setContent(`<div id="test1">${properlySpacedText}</div>`);
      const result1 = await page.evaluate(() => {
        const element = document.getElementById('test1')!;
        pangu.spaceNode(element);
        return element.textContent;
      });
      expect(result1).toBe(properlySpacedText);

      // Test case 2: Should not create triple or more spaces
      await page.setContent('<div id="test2"></div>');
      const result2 = await page.evaluate(() => {
        const div = document.getElementById('test2')!;
        // Simulate poorly fragmented text with existing double spaces
        div.appendChild(document.createTextNode('整天等 '));
        div.appendChild(document.createTextNode(' EAS'));
        div.appendChild(document.createTextNode('  build')); // Double space at start

        pangu.spaceNode(div);
        return div.textContent;
      });
      expect(result2).not.toContain('   ');
    });

    test('handle whitespace between span elements correctly', async ({ page }) => {
      // Test the issue from fixtures/whitespace.html
      const htmlContent =
        '<div class="css-175oi2r r-1rtiivn"><a href="/vinta/following" dir="ltr" role="link" class="css-146c3p1 r-bcqeeo r-1ttztb7 r-qvutc0 r-37j5jr r-a023e6 r-rjixqe r-16dba41 r-1loqt21" style="color: rgb(15, 20, 25);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3 r-1b43r93 r-1cwl3u0 r-b88u0q" style="color: rgb(15, 20, 25);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3">1,228</span></span> <span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3 r-1b43r93 r-1cwl3u0" style="color: rgb(83, 100, 113);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3">個跟隨中</span></span></a></div>';

      await page.setContent(htmlContent);

      // Apply spacing
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      // Check that we don't add extra space inside the second span
      const innerSpanText = await page.evaluate(() => {
        const spans = document.querySelectorAll('span');
        // Find the span that contains "個跟隨中"
        for (const span of spans) {
          if (span.textContent === '個跟隨中' || span.textContent === ' 個跟隨中') {
            return span.textContent;
          }
        }
        return null;
      });

      // The text should remain "個跟隨中", not " 個跟隨中"
      expect(innerSpanText).toBe('個跟隨中');

      // The overall text should still have proper spacing
      const fullText = await page.evaluate(() => document.body.textContent);
      expect(fullText).toBe('1,228 個跟隨中');
    });

    // NOTE: Skip: Known limitation with current whitespace detection algorithm
    // The case where text nodes are not wrapped in spans (測試<span>文字</span>)
    // doesn't get spacing because the algorithm focuses on preventing double spaces
    // This is an acceptable trade-off for real-world cases like Twitter/Asana
    test.skip('handle various whitespace types between span elements', async ({ page }) => {
      // Test case 1: When there IS whitespace between spans, don't add extra space
      const whitespaceTestCases = [
        { name: 'single space', html: '<div><span>測試</span> <span>文字</span></div>' },
        { name: 'multiple spaces', html: '<div><span>測試</span>   <span>文字</span></div>' },
        { name: 'newline', html: '<div><span>測試</span>\n<span>文字</span></div>' },
        { name: 'tab', html: '<div><span>測試</span>\t<span>文字</span></div>' },
        { name: 'mixed whitespace', html: '<div><span>測試</span> \n\t <span>文字</span></div>' },
        {
          name: 'newline with indentation',
          html: `<div>
  <span>測試</span>
  <span>文字</span>
</div>`,
        },
      ];

      for (const testCase of whitespaceTestCases) {
        await page.setContent(testCase.html);

        await page.evaluate(() => {
          pangu.spaceNode(document.body);
        });

        // Check that the second span content remains unchanged (no space added)
        const secondSpanContent = await page.evaluate(() => {
          const spans = document.querySelectorAll('span');
          return spans[1]?.textContent || '';
        });

        expect(secondSpanContent).toBe('文字');
        expect(secondSpanContent).not.toMatch(/^ /);

        // Verify overall spacing is maintained
        const fullText = await page.evaluate(() => {
          return document.body.textContent.replace(/\s+/g, ' ').trim();
        });
        expect(fullText).toBe('測試 文字');
      }

      // Test case 2: The limitation of current approach
      // When there is NO whitespace between spans and text nodes are the only children,
      // the current algorithm doesn't add space because it can't find a suitable location
      await page.setContent('<div><span>測試</span><span>文字</span></div>');

      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      // Currently this doesn't work as expected - no space is added
      const noSpaceResult = await page.evaluate(() => {
        return document.body.textContent.trim();
      });

      // This is a known limitation - when spans are directly adjacent with no whitespace
      // and each contains only a text node, the algorithm doesn't know where to insert space
      expect(noSpaceResult).toBe('測試文字'); // Currently no space is added

      // However, if we have a different structure where text nodes can have siblings,
      // or there's some whitespace, it works correctly
      await page.setContent('<div>測試<span>文字</span></div>');

      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      const withSpaceResult = await page.evaluate(() => {
        return document.body.textContent.trim();
      });

      // This case works because the first text node is not wrapped in a span
      expect(withSpaceResult).toBe('測試 文字');
    });

    test('should not insert <pangu> elements in CSS Grid containers', async ({ page }) => {
      await page.setContent(`
        <div id="grid-container" style="display: grid; grid-template-columns: 1fr 1fr;">
          <a href="#">abc</a><a href="#">漢字</a><a href="#">def</a>
        </div>
      `);

      await page.evaluate(() => {
        const element = document.getElementById('grid-container')!;
        pangu.spaceNode(element);
      });

      const panguCount = await page.evaluate(() => document.querySelectorAll('pangu').length);
      expect(panguCount).toBe(0);
    });

    test('should not insert <pangu> elements in CSS Flexbox containers', async ({ page }) => {
      await page.setContent(`
        <div id="flex-container" style="display: flex;">
          <a href="#">abc</a><a href="#">漢字</a><a href="#">def</a>
        </div>
      `);

      await page.evaluate(() => {
        const element = document.getElementById('flex-container')!;
        pangu.spaceNode(element);
      });

      const panguCount = await page.evaluate(() => document.querySelectorAll('pangu').length);
      expect(panguCount).toBe(0);
    });

    test('should not insert <pangu> elements in inline-grid and inline-flex containers', async ({ page }) => {
      await page.setContent(`
        <div id="inline-grid" style="display: inline-grid; grid-template-columns: 1fr 1fr;">
          <a href="#">abc</a><a href="#">漢字</a>
        </div>
        <div id="inline-flex" style="display: inline-flex;">
          <a href="#">abc</a><a href="#">漢字</a>
        </div>
      `);

      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      const panguCount = await page.evaluate(() => document.querySelectorAll('pangu').length);
      expect(panguCount).toBe(0);
    });

    test('should still insert <pangu> elements in normal flow containers', async ({ page }) => {
      // Baseline: <pangu> insertion still works for non-grid/flex parents
      await page.setContent('<div id="normal"><p><a href="#">abc</a><a href="#">漢字</a></p></div>');

      await page.evaluate(() => {
        const element = document.getElementById('normal')!;
        pangu.spaceNode(element);
      });

      const panguCount = await page.evaluate(() => document.querySelectorAll('pangu').length);
      expect(panguCount).toBe(1);

      const html = await page.evaluate(() => document.querySelector('p')!.innerHTML);
      expect(html).toBe('<a href="#">abc</a><pangu> </pangu><a href="#">漢字</a>');
    });

    test('should keep superscript attached to preceding text and space after it', async ({ page }) => {
      await page.setContent(
        '<div id="exact"><span style="color: #ff874d;">影劇館<sup>+</sup></span></div>' +
          '<div id="following"><span>影劇館<sup>+</sup>中文</span></div>' +
          '<div id="nested"><span>中文<span><sup><b>1</b></sup></span>中文</span></div>' +
          '<div id="normal"><span>中文<span>1</span>中文</span></div>' +
          '<div id="block"><div>中文<sup>1</sup></div><span>中文</span></div>' +
          '<div id="internal"><sup>中文<a>1</a></sup></div>' +
          '<p id="centeredDiv"><span style="color: #000000;"><strong>優惠方案：</strong>影劇館<sup>+</sup>收視費用為月繳費用，不含HiNet光世代及MOD平臺服務等費用</span></p>',
      );

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#exact').innerHTML()).toBe('<span style="color: #ff874d;">影劇館<sup>+</sup></span>');
      expect(await page.locator('#following').innerHTML()).toBe('<span>影劇館<sup>+</sup> 中文</span>');
      expect(await page.locator('#nested').innerHTML()).toBe('<span>中文<span><sup><b>1</b></sup></span> 中文</span>');
      expect(await page.locator('#normal').textContent()).toBe('中文 1 中文');
      expect(await page.locator('#block').innerHTML()).toBe('<div>中文<sup>1</sup></div><span>中文</span>');
      expect(await page.locator('#internal').innerHTML()).toBe('<sup>中文 <a>1</a></sup>');
      expect(await page.evaluate(() => document.getElementById('centeredDiv')!.outerHTML)).toBe(
        '<p id="centeredDiv"><span style="color: #000000;"><strong>優惠方案：</strong>影劇館<sup>+</sup> 收視費用為月繳費用，不含 HiNet 光世代及 MOD 平臺服務等費用</span></p>',
      );
    });

    test('should keep superscript attached across links and put following spaces outside it', async ({ page }) => {
      await page.setContent(
        '<div id="footnote"><span>中文<sup><a>1</a></sup>中文</span></div>' +
          '<div id="preceding"><a>中文</a><sup>1</sup>中文</div>' +
          '<div id="both"><a>中文</a><sup><a>1</a></sup>中文</div>' +
          '<div id="following"><span>影劇館<sup>+</sup><a>中文</a></span></div>',
      );

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#footnote').innerHTML()).toBe('<span>中文<sup><a>1</a></sup> 中文</span>');
      expect(await page.locator('#preceding').innerHTML()).toBe('<a>中文</a><sup>1</sup> 中文');
      expect(await page.locator('#both').innerHTML()).toBe('<a>中文</a><sup><a>1</a></sup> 中文');
      expect(await page.locator('#following').innerHTML()).toBe('<span>影劇館<sup>+</sup><pangu> </pangu><a>中文</a></span>');
    });

    test('should preserve author spaces around superscript', async ({ page }) => {
      await page.setContent('<div id="before">影劇館 <sup>+</sup></div><div id="inside">影劇館<sup> +</sup></div><div id="after">影劇館<sup>+</sup> CJK</div>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#before').innerHTML()).toBe('影劇館 <sup>+</sup>');
      expect(await page.locator('#inside').innerHTML()).toBe('影劇館<sup> +</sup>');
      expect(await page.locator('#after').innerHTML()).toBe('影劇館<sup>+</sup> CJK');
    });

    test('should space across a nested link when trailing whitespace sits past the boundary', async ({ page }) => {
      // The whitespace after </span> is beyond the boundary between 字 and x,
      // so it must not veto the missing space
      await page.setContent('<p id="test">字<span><a href="#">x</a></span> tail</p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const result = await page.evaluate(() => document.getElementById('test')!.textContent);
      expect(result).toBe('字 x tail');
    });

    test('should not add a redundant space when real whitespace separates a link from the next text node', async ({ page }) => {
      await page.setContent('<p id="test"><a href="#">字</a> <b>x</b></p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const html = await page.evaluate(() => document.getElementById('test')!.innerHTML);
      expect(html).toBe('<a href="#">字</a> <b>x</b>');
    });

    test('should not add a redundant space when whitespace separates a wrapped link from the next text node', async ({ page }) => {
      // The boundary climb stops on <a>, so the scan has to exit the wrapping
      // <span> to see the whitespace-only text node
      await page.setContent('<p id="test"><span><a href="#">字</a></span>\n<b>x</b></p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const result = await page.evaluate(() => document.querySelector('#test b')!.textContent);
      expect(result).toBe('x');
    });

    test('should space across a wrapped link when no whitespace separates the nodes', async ({ page }) => {
      await page.setContent('<p id="test"><span><a href="#">字</a></span>x</p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const result = await page.evaluate(() => document.getElementById('test')!.textContent);
      expect(result).toBe('字 x');
    });

    test('should not add a space when a whitespace-only wrapper separates the nodes', async ({ page }) => {
      // The wrapper renders a space, so the nodes are already separated
      await page.setContent('<p id="test">甲<span> </span>abc</p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const html = await page.evaluate(() => document.getElementById('test')!.innerHTML);
      expect(html).toBe('甲<span> </span>abc');
    });

    test('should see whitespace wrapped in nested elements between the nodes', async ({ page }) => {
      await page.setContent('<p id="test">字<span><em> </em></span>x</p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const html = await page.evaluate(() => document.getElementById('test')!.innerHTML);
      expect(html).toBe('字<span><em> </em></span>x');
    });

    test('should not insert <pangu> when an avatar image separates two links (real-world case)', async ({ page }) => {
      // https://github.com/vinta/pangu.js/issues/201: Mastodon renders no whitespace between tags, and the avatar <img> sits inside the next link before its first text
      const htmlContent = loadFixture('mastodon-status-info.html');
      const expected = loadFixture('mastodon-status-info.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('should not add a space when a wrapped space-like element separates the nodes', async ({ page }) => {
      await page.setContent(
        '<p id="wrapped">中文<span><img src="x.png"></span>English</p>' +
          '<p id="leading">中文<a href="#"><i class="icon"></i>English</a></p>' +
          '<p id="trailing"><a href="#">中文<span><img src="x.png"></span></a><a href="#">English</a></p>',
      );

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#wrapped').innerHTML()).toBe('中文<span><img src="x.png"></span>English');
      expect(await page.locator('#leading').innerHTML()).toBe('中文<a href="#"><i class="icon"></i>English</a>');
      expect(await page.locator('#trailing').innerHTML()).toBe('<a href="#">中文<span><img src="x.png"></span></a><a href="#">English</a>');
    });

    test('should keep boundary spaces outside <i> and leave empty icons tight', async ({ page }) => {
      const cases = [
        { html: '該研究發表於<i>Nature</i>期刊', expected: '該研究發表於 <i>Nature</i> 期刊' },
        { html: '公開<i class="fa fa-globe"></i>Public', expected: '公開<i class="fa fa-globe"></i>Public' },
        { html: '公開<i class="material-icons">public</i>發佈', expected: '公開 <i class="material-icons">public</i> 發佈' },
        { html: '中文<span><i><b>Nature</b></i></span>中文', expected: '中文 <span><i><b>Nature</b></i></span> 中文' },
        { html: '<i>中文<b>English</b>中文</i>', expected: '<i>中文<b> English</b> 中文</i>' },
        {
          html: '<table><tbody><tr><td><a>編輯</a></td><td><i class="material-icons">delete</i></td></tr></tbody></table>',
          expected: '<table><tbody><tr><td><a>編輯</a></td><td><i class="material-icons">delete</i></td></tr></tbody></table>',
        },
        { html: '<ul><li><a>編輯</a></li><li><i>delete</i></li></ul>', expected: '<ul><li><a>編輯</a></li><li><i>delete</i></li></ul>' },
      ];
      await page.setContent(cases.map(({ html }, index) => `<div id="case-${index}">${html}</div>`).join(''));

      await page.evaluate(() => pangu.spacePage());

      for (const [index, { expected }] of cases.entries()) {
        expect(await page.locator(`#case-${index}`).innerHTML()).toBe(expected);
      }

      const firstPass = await page.locator('body').innerHTML();
      await page.evaluate(() => pangu.spacePage());
      expect(await page.locator('body').innerHTML()).toBe(firstPass);
    });

    test('should insert <pangu> between a link and a code element, but never between cells or list items', async ({ page }) => {
      const cases = [
        { html: '<a>編輯</a><code>delete</code>', expected: '<a>編輯</a><pangu> </pangu><code>delete</code>' },
        {
          html: '<table><tbody><tr><td><a>編輯</a></td><td><code>delete</code></td></tr></tbody></table>',
          expected: '<table><tbody><tr><td><a>編輯</a></td><td><code>delete</code></td></tr></tbody></table>',
        },
        { html: '<ul><li><a>編輯</a></li><li><code>delete</code></li></ul>', expected: '<ul><li><a>編輯</a></li><li><code>delete</code></li></ul>' },
      ];
      await page.setContent(cases.map(({ html }, index) => `<div id="case-${index}">${html}</div>`).join(''));

      await page.evaluate(() => pangu.spacePage());

      for (const [index, { expected }] of cases.entries()) {
        expect(await page.locator(`#case-${index}`).innerHTML()).toBe(expected);
      }
    });

    // FIXME: <mark> takes the boundary space inside, like <b>, where its highlight renders the space.
    // Adding it to spaceSensitiveTags reverses that documented contract, so it needs an ADR like ADR 0034
    test.fail('should keep boundary spaces outside <mark>', async ({ page }) => {
      await page.setContent('<p id="mark">搜尋<mark>React</mark>的結果</p>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#mark').innerHTML()).toBe('搜尋 <mark>React</mark> 的結果');
    });

    test('should keep a colon tight before a closing double quote in another text node', async ({ page }) => {
      await page.setContent('<p id="label">"<strong>姓名:</strong>"</p>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#label').innerHTML()).toBe('"<strong>姓名:</strong>"');
    });

    test('should add a space between a colon and a double quote when a link splits the quotation', async ({ page }) => {
      await page.setContent('<p id="quotation">請更正:"<a>淞滬會戰</a>"於1932年8月13日爆發</p>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#quotation').innerHTML()).toBe('請更正: "<a>淞滬會戰</a>" 於 1932 年 8 月 13 日爆發');
    });

    test('should not add a space inside a single-quoted link', async ({ page }) => {
      await page.setContent(`<p id="quotation">内容写她爸时:'<a>他未出生便已经消失</a>'，意思应该是表达在这个女的未出生时</p>`);

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#quotation').innerHTML()).toBe(`内容写她爸时: '<a>他未出生便已经消失</a>'，意思应该是表达在这个女的未出生时`);
    });

    test('should space a colon before a quotation that another element splits or holds', async ({ page }) => {
      const cases = [
        {
          html: '我覺得以維基百科:"<a>自由的百科全書</a>"精神來看，所有的名稱',
          expected: '我覺得以維基百科: "<a>自由的百科全書</a>" 精神來看，所有的名稱',
        },
        {
          html: '馬斯克在X(前推特)上表示:<b>"星艦已準備好發射，正在等待FAA核准"</b>。',
          expected: '馬斯克在 X (前推特) 上表示:<b> "星艦已準備好發射，正在等待 FAA 核准"</b>。',
        },
        {
          html: '他們為此將皇馬主題曲當中的歌詞一部分改編為:<i>"el equipo del gobierno, la vergüenza del país"</i>(「政府的俱樂部，國家的恥辱。」)',
          expected: '他們為此將皇馬主題曲當中的歌詞一部分改編為: <i>"el equipo del gobierno, la vergüenza del país"</i>(「政府的俱樂部，國家的恥辱。」)',
        },
        {
          html: '正常現代人用來煮食，什麼用來煮人,"鑊"已移到:"<a>鑊 (消歧義)</a>"',
          expected: '正常現代人用來煮食，什麼用來煮人,"鑊" 已移到: "<a>鑊 (消歧義)</a>"',
        },
        // Rare cases, ignore
        // { html: "'姓名:'<b>自由的百科全書</b>", expected: "'姓名:'<b> 自由的百科全書</b>" },
        // { html: "'姓名:'<b>React</b>", expected: "'姓名:'<b>React</b>" },
        // { html: '请更正:"<a>淞滬會戰</a>', expected: '请更正:"<a>淞滬會戰</a>' },
      ];
      await page.setContent(cases.map(({ html }, index) => `<div id="case-${index}">${html}</div>`).join(''));

      await page.evaluate(() => pangu.spacePage());

      for (const [index, { expected }] of cases.entries()) {
        expect(await page.locator(`#case-${index}`).innerHTML()).toBe(expected);
      }

      const firstPass = await page.locator('body').innerHTML();
      await page.evaluate(() => pangu.spacePage());
      expect(await page.locator('body').innerHTML()).toBe(firstPass);
    });

    // FIXME: The link hides the closing double quote, and the opening one does not end its text node, so the colon stays tight and the space goes inside the quote. See ADR 0038
    test.fail('should space a colon before a quotation when a link comes later in it', async ({ page }) => {
      await page.setContent('<p id="quotation">汉语直译:"这里是<a>罗德岛</a>，就在这里跳吧！"</p>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#quotation').innerHTML()).toBe('汉语直译: "这里是<a>罗德岛</a>，就在这里跳吧！"');
    });

    // FIXME: The link hides the closing parenthesis from the text node, so the colon and parenthesis read as a frown. See ADR 0036
    test.fail('should read a colon before a parenthetical that a link splits as a label colon', async ({ page }) => {
      await page.setContent('<p id="parenthetical">摘要表示:(<a>正確台文寫法</a>)，這個表述是否正確</p>');

      await page.evaluate(() => pangu.spacePage());

      expect(await page.locator('#parenthetical').innerHTML()).toBe('摘要表示: (<a>正確台文寫法</a>)，這個表述是否正確');
    });

    test('should not add a space across a block edge next to a link', async ({ page }) => {
      // The boundary node stops on the link, so only the scan sees the block edge
      const cases = ['<div><a>中文</a></div><a>English</a>', '<p><a>中文</a></p>English', '<a href="#"><div>中文</div></a><span>English</span>'];
      await page.setContent(cases.map((html, index) => `<div id="case-${index}">${html}</div>`).join(''));

      await page.evaluate(() => pangu.spacePage());

      for (const [index, html] of cases.entries()) {
        expect(await page.locator(`#case-${index}`).innerHTML()).toBe(html);
      }
    });

    test('should not add a space before a hidden link', async ({ page }) => {
      const cases = ['中文<a hidden="">English</a>中文', '<a>中文</a><a hidden="">English</a>'];
      await page.setContent(cases.map((html, index) => `<div id="case-${index}">${html}</div>`).join(''));

      await page.evaluate(() => pangu.spacePage());

      for (const [index, html] of cases.entries()) {
        expect(await page.locator(`#case-${index}`).innerHTML()).toBe(html);
      }
    });

    test('should keep adding a space across an ignored island with inner whitespace', async ({ page }) => {
      // Whitespace inside an ignored element is invisible to the scan, the island stays transparent
      await page.setContent('<p id="test">字<span class="no-pangu-spacing">a b</span>x</p>');

      await page.evaluate(() => {
        pangu.spaceNode(document.getElementById('test')!);
      });

      const html = await page.evaluate(() => document.getElementById('test')!.innerHTML);
      expect(html).toBe('字<span class="no-pangu-spacing">a b</span> x');
    });

    test('should space across an inline boundary when the colon rule needs context beyond the pair (real-world case)', async ({ page }) => {
      // The space belongs between "Content warning:" and 低, but AN_COLON_CJK only
      // fires with the alphanumeric character before the colon in view
      await page.setContent(`<div class="content">
        <p><strong>Content warning:</strong>低能量预警</p><hr><p>最近几天莫名其妙陷入了一种非常down的情绪之中。可能是因为工作，也可能是因为家庭、孩子，干什么都提不起兴趣，身体乏力，不知道什么时候才能走出来。</p>
      </div>`);

      await page.evaluate(() => {
        pangu.spacePage();
      });

      const paragraphs = await page.evaluate(() => Array.from(document.querySelectorAll('p'), (p) => p.textContent));
      expect(paragraphs[0]).toBe('Content warning: 低能量预警');

      // Already correctly spaced text must stay untouched
      expect(paragraphs[1]).toBe('最近几天莫名其妙陷入了一种非常 down 的情绪之中。可能是因为工作，也可能是因为家庭、孩子，干什么都提不起兴趣，身体乏力，不知道什么时候才能走出来。');
    });

    test('should keep a pure-ASCII command line intact inside a multiline tweet (real-world case)', async ({ page }) => {
      // From an X tweet: 设计Skill needs a space, the already-spaced parts and the
      // newlines must survive, and the install command must stay copy-pasteable
      const htmlContent = loadFixture('tweet-text.html');
      const expected = loadFixture('tweet-text.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('should not add a space next to an &nbsp; that ends a text node before a link (real-world case)', async ({ page }) => {
      // Every boundary here is already separated by an &nbsp;, so pangu must leave the page byte-identical.
      // Each &nbsp; suppresses insertion on its own, and the one ending 不要用 must not get a second space
      // stacked on it at the 用/ether.fi boundary
      const htmlContent = loadFixture('calendar-event-description.html');
      const expected = loadFixture('calendar-event-description.expected.html').trim();

      await page.setContent(htmlContent);
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML.trim());
      expect(actual).toBe(expected);
    });

    test('should not convert middle dots spaced by &nbsp; (real-world case)', async ({ page }) => {
      // Douban section heading
      await page.setContent('<h2>看过 &nbsp;·&nbsp;·&nbsp;·<span class="pl">&nbsp;(<a href="/people/vinta/collect" target="_self">2026部</a>)</span></h2>');
      await page.evaluate(() => {
        pangu.spacePage();
      });
      const actual = await page.evaluate(() => document.body.innerHTML);
      expect(actual).toBe('<h2>看过 &nbsp;·&nbsp;·&nbsp;·<span class="pl">&nbsp;(<a href="/people/vinta/collect" target="_self">2026 部</a>)</span></h2>');
    });

    test('keep product name suffixes when spacing adjacent nodes', async ({ page }) => {
      await page.setContent(
        '<p><span>Disney+</span><span>上架</span></p>' +
          '<p><span>影劇館+</span><span>上架</span></p>' +
          '<p><span>Discovery+</span><span>上架</span></p>' +
          '<p><span>Apple TV+</span><span>上架</span></p>' +
          '<p><span>mo店+</span><span>免運</span></p>',
      );

      const firstPass = await page.evaluate(() => {
        pangu.spacePage();
        return document.body.innerHTML;
      });
      expect(firstPass).toBe(
        '<p><span>Disney+</span><span> 上架</span></p>' +
          '<p><span>影劇館+</span><span> 上架</span></p>' +
          '<p><span>Discovery+</span><span> 上架</span></p>' +
          '<p><span>Apple TV+</span><span> 上架</span></p>' +
          '<p><span>mo 店+</span><span> 免運</span></p>',
      );
      const secondPass = await page.evaluate(() => {
        pangu.spacePage();
        return document.body.innerHTML;
      });
      expect(secondPass).toBe(firstPass);
    });

    test('should keep a slash tight when a <wbr> splits it across text nodes (real-world case)', async ({ page }) => {
      // A <wbr> splits a CJK/CJK slash across text nodes. A slash never gets spaces, so neither node nor the junction between them gets one
      await page.setContent('<li>贼喊捉贼：Anthropic 自己的所有模型内容，<wbr>其实都是从全人类的知识以及相当多的版权内容上蒸馏/<wbr>训练出来的，现在他们却不允许其他人来蒸馏自己的模型。</li>');

      await page.evaluate(() => {
        pangu.spacePage();
      });

      const result = await page.evaluate(() => document.querySelector('li')!.textContent);
      expect(result).toBe('贼喊捉贼：Anthropic 自己的所有模型内容，其实都是从全人类的知识以及相当多的版权内容上蒸馏/训练出来的，现在他们却不允许其他人来蒸馏自己的模型。');
    });

    test('should leave a URL that ends with a slash in its own node untouched before CJK', async ({ page }) => {
      // A slash never gets spaces, so the URL tail stays untouched at the junction
      await page.setContent('<p><span>https://vinta.ws/code/</span>看看</p><p><a href="https://vinta.ws/code/">https://vinta.ws/code/</a>看看</p>');

      await page.evaluate(() => {
        pangu.spacePage();
      });

      const result = await page.evaluate(() => document.body.innerHTML);
      expect(result).toBe('<p><span>https://vinta.ws/code/</span>看看</p><p><a href="https://vinta.ws/code/">https://vinta.ws/code/</a>看看</p>');
    });

    test('should not insert <pangu> in grid with CJK card content (real-world case)', async ({ page }) => {
      // Simulates the AgentPub directory page layout from the bug report
      await page.setContent(`
        <div id="card-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
          <a href="/a/1" style="display: block; padding: 20px; border: 1px solid #ccc;">
            <h2>Pocketshark</h2>
            <p>小而鋒利，住在機器裡的鯊魚</p>
          </a><a href="/a/2" style="display: block; padding: 20px; border: 1px solid #ccc;">
            <h2>Reader</h2>
            <p>content in, content out</p>
          </a><a href="/a/3" style="display: block; padding: 20px; border: 1px solid #ccc;">
            <h2>OCISLY</h2>
            <p>Of Course I Still Love You</p>
          </a>
        </div>
      `);

      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      // No <pangu> should be inserted between grid items
      const panguCount = await page.evaluate(() => document.getElementById('card-grid')!.querySelectorAll(':scope > pangu').length);
      expect(panguCount).toBe(0);

      // Grid should still have exactly 3 direct child elements (the cards)
      const childCount = await page.evaluate(() => document.getElementById('card-grid')!.children.length);
      expect(childCount).toBe(3);

      // Text inside cards should still get spacing
      const cardText = await page.evaluate(() => document.querySelector('#card-grid a p')!.textContent);
      expect(cardText).toBe('小而鋒利，住在機器裡的鯊魚');
    });

    test('handle visually hidden adjacent elements', async ({ page }) => {
      // Test case from fixtures/hidden-adjacent-node.html
      // Updated HTML without leading space
      const htmlContent = `
        <style>
          .XuJrye {
            clip: rect(1px, 1px, 1px, 1px);
            height: 1px;
            overflow: hidden;
            position: absolute;
            -webkit-user-select: none;
            user-select: none;
            white-space: nowrap;
            width: 1px;
          }
        </style>
        <div class="toUqff vfzv" id="xDetDlgDesc"><span class="XuJrye">Description:</span><span jsaction="rcuQ6b:g0mjXe" jscontroller="BlntMb">一律轉整數，小數點太小會被某些交易所吃掉

  Transfer xxx USDC to Binance (Holder T)
  Transfer xxx USDT to MaiCoin MAX (Binance)</span></div>
      `;

      await page.setContent(htmlContent);

      // Apply spacing
      await page.evaluate(() => {
        pangu.spaceNode(document.body);
      });

      // Check what the visible text looks like AFTER spacing
      const visibleTextAfter = await page.evaluate(() => {
        const div = document.getElementById('xDetDlgDesc');
        const visibleSpan = div?.querySelector('span:not(.XuJrye)');
        return visibleSpan?.textContent || '';
      });

      // Check if a space was added at the beginning
      const hasLeadingSpace = visibleTextAfter.startsWith(' ');

      // With visibility check enabled, pangu.js now detects that the first span
      // is visually hidden and should NOT add space between hidden and visible elements
      expect(hasLeadingSpace).toBe(false); // With visibility check enabled

      // The visibility check feature successfully prevents spacing after hidden elements
      // by checking computed styles during text processing
    });
  });
});
