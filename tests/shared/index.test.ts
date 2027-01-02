import { describe, expect, it } from 'vitest';
import { Pangu, PlaceholderReplacer } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('PlaceholderReplacer', () => {
  it('keep zero-based placeholders reusable across stores and restores', () => {
    const items = new PlaceholderReplacer('ITEM_', '[', ']');
    expect(items.restore('[ITEM_0]')).toBe('[ITEM_0]');

    const first = items.store('甲');
    expect(first).toBe('[ITEM_0]');
    expect(items.restore(first)).toBe('甲');

    const second = items.store('乙');
    expect(second).toBe('[ITEM_1]');
    expect(items.restore(`${second}${first}${second}`)).toBe('乙甲乙');
  });
});

describe('Pangu', () => {
  describe('spaceText()', () => {
    it('space text', () => {
      // prettier-ignore
      expect(pangu.spaceText('聽說Hadoop工程師睡不著的時候都會MapReduce羊'))
                       .toBe('聽說 Hadoop 工程師睡不著的時候都會 MapReduce 羊');

      // prettier-ignore
      expect(pangu.spaceText('遇到了一個問題，決定用 thread 來解決，嗯，在現有我兩個問了題'))
                       .toBe('遇到了一個問題，決定用 thread 來解決，嗯，在現有我兩個問了題');
    });

    it('decide plus, hyphen, and pipe spacing independently on each line', () => {
      // https://www.v2ex.com/t/60849
      // prettier-ignore
      expect(pangu.spaceText('1, 双语版，简体中文+英文版\n2, 双系统, Mac+Windows'))
                       .toBe('1, 双语版，简体中文 + 英文版\n2, 双系统, Mac+Windows');

      // https://www.v2ex.com/t/131725
      // prettier-ignore
      expect(pangu.spaceText('格式：\n[歌名]-[歌手]\n\n我先来吧\n\n没有人比我更爱-王筝'))
                       .toBe('格式：\n[歌名]-[歌手]\n\n我先来吧\n\n没有人比我更爱 - 王筝');

      // https://www.v2ex.com/t/843486
      // prettier-ignore
      expect(pangu.spaceText('2.实际输出 CSV 文件表头：时间|A|B|C|D|E……\n3.基本功能是绘制出 A|B|C 等随时间的变化曲线（ csv 文件太多的时候用 EXCEL 绘制太麻烦）'))
                       .toBe('2. 实际输出 CSV 文件表头：时间 | A | B | C | D | E……\n3. 基本功能是绘制出 A|B|C 等随时间的变化曲线（ csv 文件太多的时候用 EXCEL 绘制太麻烦）');
    });

    // Synthetic input. The limit sits far from both sides: linear matching takes well under 100 ms on each line, slower matching takes over a second
    describe('take linear time on a long run', () => {
      const millisecondsToSpace = (text: string) => {
        const startedAt = performance.now();
        pangu.spaceText(text);
        return performance.now() - startedAt;
      };

      it('punctuation and closing parentheses after a URL', () => {
        expect(millisecondsToSpace('中https://a' + ')'.repeat(100_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中https://a' + '.'.repeat(100_000) + 'a')).toBeLessThan(500);
        expect(millisecondsToSpace('中https://a' + '.)'.repeat(50_000))).toBeLessThan(500);
      });

      it('punctuation', () => {
        expect(millisecondsToSpace('中' + ';'.repeat(100_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中' + '.'.repeat(100_000))).toBeLessThan(500);
      });

      it('unclosed tags', () => {
        expect(millisecondsToSpace('中<a' + ' '.repeat(100_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中' + '<a '.repeat(100_000))).toBeLessThan(500);
      });

      it('letters and compound words', () => {
        expect(millisecondsToSpace('中' + 'a'.repeat(100_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中 ' + 'a'.repeat(50_000) + '-' + 'a'.repeat(50_000) + '_')).toBeLessThan(500);
        expect(millisecondsToSpace('中+' + 'a-b+'.repeat(25_000))).toBeLessThan(500);
      });

      it('file paths', () => {
        expect(millisecondsToSpace('中 ' + '/home'.repeat(20_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中 ' + 'src/'.repeat(25_000))).toBeLessThan(500);
      });

      it('spaces after a quote or a bracket', () => {
        // 3,000 spaces catch cubic matching, which already takes seconds there, and 30,000 catch quadratic matching
        expect(millisecondsToSpace('中"' + ' '.repeat(3_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中”' + ' '.repeat(3_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中"' + ' '.repeat(30_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中”' + ' '.repeat(30_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中"a' + ' '.repeat(100_000) + 'a"')).toBeLessThan(500);
        expect(millisecondsToSpace('中”a' + ' '.repeat(100_000) + 'a”')).toBeLessThan(500);
        expect(millisecondsToSpace('中a(' + ' '.repeat(100_000))).toBeLessThan(500);
        expect(millisecondsToSpace('中(a' + ' '.repeat(100_000) + 'a)')).toBeLessThan(500);
      });
    });

    it('leave text that holds an internal placeholder as written', () => {
      // Synthetic input, one line per placeholder. Each line also holds the content that restoring would copy into it
      expect(pangu.spaceText('用`Hadoop`工程師\ue000BACKTICK_CONTENT_0\ue001')).toBe('用`Hadoop`工程師\ue000BACKTICK_CONTENT_0\ue001');
      expect(pangu.spaceText('用<b class="a">工程師\ue002HTML_TAG_PLACEHOLDER_0\ue003')).toBe('用<b class="a">工程師\ue002HTML_TAG_PLACEHOLDER_0\ue003');
      expect(pangu.spaceText('用<div>工程師\ue004HTML_TAG_MENTION_0\ue005')).toBe('用<div>工程師\ue004HTML_TAG_MENTION_0\ue005');
      expect(pangu.spaceText("用'Hadoop'工程師\ue006SINGLE_QUOTE_CONTENT_0\ue007")).toBe("用'Hadoop'工程師\ue006SINGLE_QUOTE_CONTENT_0\ue007");
      expect(pangu.spaceText('用GPT-5工程師\ue008COMPOUND_WORD_PLACEHOLDER_0\ue009')).toBe('用GPT-5工程師\ue008COMPOUND_WORD_PLACEHOLDER_0\ue009');
      expect(pangu.spaceText('用https://a.b 工程師\ue00aHTTP_URL_PLACEHOLDER_0\ue00b')).toBe('用https://a.b 工程師\ue00aHTTP_URL_PLACEHOLDER_0\ue00b');
    });

    it('leave text that holds anything shaped like an internal placeholder as written', () => {
      // Synthetic input: mismatched delimiters, then a name no placeholder uses
      expect(pangu.spaceText('中文a\ue001HTML_TAG_MENTION_0\ue004')).toBe('中文a\ue001HTML_TAG_MENTION_0\ue004');
      expect(pangu.spaceText('中文a\ue000UNLISTED_NAME_0\ue001')).toBe('中文a\ue000UNLISTED_NAME_0\ue001');
    });

    it('space text that holds other private use characters', () => {
      // Synthetic input, private use characters as an icon font has them
      expect(pangu.spaceText('\ue000聽說Hadoop工程師')).toBe('\ue000聽說 Hadoop 工程師');
      expect(pangu.spaceText('\ue000A1\ue001聽說Hadoop工程師')).toBe('\ue000A1\ue001聽說 Hadoop 工程師');
    });

    it('space text is idempotent', () => {
      // Formatter contract: a second pass never changes the output, so format-then-check always passes
      for (const text of ['"字+"', '"字|"', '你好"字+"世界', '多行"字+"\n下行"字|"', '聽說Hadoop工程師睡不著的時候都會MapReduce羊']) {
        const once = pangu.spaceText(text);
        expect(pangu.spaceText(once)).toBe(once);
        expect(pangu.hasProperSpacing(once)).toBe(true);
      }
    });
  });

  describe('hasProperSpacing()', () => {
    it('detect proper spacing', () => {
      expect(pangu.hasProperSpacing('♫ 每條大街小巷，每個工程師的嘴裡，見面第一句話，就是不要在過年前 Deploy ♫')).toBe(true);
      expect(pangu.hasProperSpacing('♫每條大街小巷，每個工程師的嘴裡，見面第一句話，就是不要在過年前Deploy♫')).toBe(false);
    });
  });
});
