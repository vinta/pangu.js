import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol [ ]', () => {
  it('handle [ ] symbols as square brackets', () => {
    expect(pangu.spaceText('前面[中文123漢字]後面')).toBe('前面 [中文 123 漢字] 後面');
    expect(pangu.spaceText('前面[中文123]後面')).toBe('前面 [中文 123] 後面');
    expect(pangu.spaceText('前面[123漢字]後面')).toBe('前面 [123 漢字] 後面');
    expect(pangu.spaceText('前面[中文123] tail')).toBe('前面 [中文 123] tail');
    expect(pangu.spaceText('head [中文123漢字]後面')).toBe('head [中文 123 漢字] 後面');
    expect(pangu.spaceText('head [中文123漢字] tail')).toBe('head [中文 123 漢字] tail');
  });

  it('keep a subscript tight', () => {
    // https://zh.wikipedia.org/wiki/JavaScript
    // prettier-ignore
    expect(pangu.spaceText("可以通过使用点号（obj.x）或使用方括号（obj['x']）这两种效果相同的方式来访问。"))
                     .toBe("可以通过使用点号（obj.x）或使用方括号（obj['x']）这两种效果相同的方式来访问。");

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('HBaseUtil.select(tableName2, "1002",columnFamily2[1],"mail"); //根据表名、行健、列族、和列查询'))
                     .toBe('HBaseUtil.select(tableName2, "1002",columnFamily2[1],"mail"); //根据表名、行健、列族、和列查询');
  });

  it('handle multiline content in square brackets', () => {
    // A space before a newline is mid-content, not a bracket-edge space: only the literal string edges get stripped
    expect(pangu.spaceText('[x \n]中')).toBe('[x \n] 中');
    expect(pangu.spaceText('中[ 多行\n內容 ]')).toBe('中 [多行\n內容]');
  });
});
