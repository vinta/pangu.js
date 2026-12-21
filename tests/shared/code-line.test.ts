import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Code lines', () => {
  it('leave code lines that hold CJK strings as written', () => {
    // https://github.com/vinta/pangu.js/issues/362
    // Examples from https://github.com/jackfrued/Python-100-Days and https://github.com/xuwujing/java-study
    expect(pangu.spaceText("print('学号:', student['stuid'])")).toBe("print('学号:', student['stuid'])");
    expect(pangu.spaceText("choice = input('是否编辑联系人信息?(yes|no)')")).toBe("choice = input('是否编辑联系人信息?(yes|no)')");
    expect(pangu.spaceText('return "姓名:" + this.name + " 年龄:" + this.age;')).toBe('return "姓名:" + this.name + " 年龄:" + this.age;');
  });

  it('recognize calls, keyword statements, chained subscripts, and assignments', () => {
    expect(pangu.spaceText("print(i, '学号:')")).toBe("print(i, '学号:')");
    expect(pangu.spaceText("fn(a, '中文123')")).toBe("fn(a, '中文123')");
    expect(pangu.spaceText("print(f'学号: {sid}')")).toBe("print(f'学号: {sid}')");
    expect(pangu.spaceText("return '学号:'")).toBe("return '学号:'");
    expect(pangu.spaceText("get(k)['学号:']")).toBe("get(k)['学号:']");
    expect(pangu.spaceText("msg = '学号:' + name")).toBe("msg = '学号:' + name");
  });

  it('leave a code line as written when it sits between other lines', () => {
    expect(pangu.spaceText("中文abc\nprint('学号:', student['stuid'])\n中文abc")).toBe("中文 abc\nprint('学号:', student['stuid'])\n中文 abc");
  });

  it('still space prose that quotes CJK or calls a function', () => {
    expect(pangu.spaceText("后续会直接用iframe window.addEventListener('message')")).toBe("后续会直接用 iframe window.addEventListener('message')");
    expect(pangu.spaceText('前面"中文123漢字"後面')).toBe('前面 "中文 123 漢字" 後面');
  });

  it('still space English prose with quoted CJK', () => {
    expect(pangu.spaceText('The Chinese term ("中文123") is common.')).toBe('The Chinese term ("中文 123") is common.');
    expect(pangu.spaceText('The Chinese term ["中文123"] is common.')).toBe('The Chinese term ["中文 123"] is common.');
    expect(pangu.spaceText("Don't say 中文123, it's fine; really.")).toBe("Don't say 中文 123, it's fine; really.");
    expect(pangu.spaceText('He said "中文123"; then left.')).toBe('He said "中文 123"; then left.');
    expect(pangu.spaceText('Compare "中文123" &amp; "英文456".')).toBe('Compare "中文 123" &amp; "英文 456".');
    expect(pangu.spaceText('Search "中文123" at https://example.com?q=1')).toBe('Search "中文 123" at https://example.com?q=1');
    expect(pangu.spaceText('"中文123" + "英文456"')).toBe('"中文 123" + "英文 456"');
  });
});
