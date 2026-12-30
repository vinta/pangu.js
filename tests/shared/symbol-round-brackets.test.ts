import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol ( )', () => {
  it('handle ( ) symbols as round brackets', () => {
    expect(pangu.spaceText('前面(中文123漢字)後面')).toBe('前面 (中文 123 漢字) 後面');
    expect(pangu.spaceText('前面(中文123)後面')).toBe('前面 (中文 123) 後面');
    expect(pangu.spaceText('前面(123漢字)後面')).toBe('前面 (123 漢字) 後面');
    expect(pangu.spaceText('前面(中文123) tail')).toBe('前面 (中文 123) tail');
    expect(pangu.spaceText('head (中文123漢字)後面')).toBe('head (中文 123 漢字) 後面');
    expect(pangu.spaceText('head (中文123漢字) tail')).toBe('head (中文 123 漢字) tail');
    expect(pangu.spaceText('(or simply "React")')).toBe('(or simply "React")');
    expect(pangu.spaceText('function(123)')).toBe('function(123)');
    expect(pangu.spaceText('我看过的电影(1404)')).toBe('我看过的电影 (1404)');

    // prettier-ignore
    expect(pangu.spaceText('預定於繳款截止日114/07/02(遇假日順延)之次一營業日進行扣款'))
                     .toBe('預定於繳款截止日 114/07/02 (遇假日順延) 之次一營業日進行扣款');

    // prettier-ignore
    expect(pangu.spaceText("OperationalError: (2006, 'MySQL server has gone away')"))
                     .toBe("OperationalError: (2006, 'MySQL server has gone away')");

    // prettier-ignore
    expect(pangu.spaceText('Chang Stream(变更记录流)是指collection(数据库集合)的变更事件流'))
                     .toBe('Chang Stream (变更记录流) 是指 collection (数据库集合) 的变更事件流');
  });

  it('keep a bracket tight after a letter or digit without CJK right inside it', () => {
    // https://github.com/vinta/pangu.js/issues/362
    expect(pangu.spaceText("print('学号:', student['stuid'])")).toBe("print('学号:', student['stuid'])");
    expect(pangu.spaceText("choice = input('是否编辑联系人信息?(yes|no)')")).toBe("choice = input('是否编辑联系人信息?(yes|no)')");

    // https://zh.wikipedia.org/wiki/JavaScript
    expect(pangu.spaceText('JavaScript提供eval()函数，可以在运行时直接执行JavaScript语句。')).toBe('JavaScript 提供 eval() 函数，可以在运行时直接执行 JavaScript 语句。');

    // https://zh.wikipedia.org/wiki/高速鐵路
    expect(pangu.spaceText('英國於1970年代起進行APT(Advanced Passenger Train)計劃')).toBe('英國於 1970 年代起進行 APT(Advanced Passenger Train) 計劃');

    // https://github.com/jackfrued/Python-100-Days
    expect(pangu.spaceText('由于后端提供的接口之间可以通过HTTP(S)进行调用')).toBe('由于后端提供的接口之间可以通过 HTTP(S) 进行调用');

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('declarer.declare(new Fields("sentence"));//告诉组件发出数据流包含sentence字段'))
                     .toBe('declarer.declare(new Fields("sentence"));//告诉组件发出数据流包含 sentence 字段');
  });

  it('trim only ordinary spaces inside parentheses', () => {
    // https://www.v2ex.com/t/98258
    expect(pangu.spaceText('有个共享资源需要加锁，不知道我用threading.Lock()是否合适。')).toBe('有个共享资源需要加锁，不知道我用 threading.Lock() 是否合适。');

    // https://www.v2ex.com/t/206734
    expect(pangu.spaceText('urllib.quote( )不行，误伤冒号了')).toBe('urllib.quote() 不行，误伤冒号了');

    // https://www.v2ex.com/t/106726
    expect(pangu.spaceText('在这个app(\u00a0名字可以暂定为 家 )里都可以随意发表')).toBe('在这个 app (\u00a0名字可以暂定为 家) 里都可以随意发表');
  });

  it('handle multiline content in round brackets', () => {
    // A space before a newline is mid-content, not a bracket-edge space: only the literal string edges get stripped
    expect(pangu.spaceText('(x \n)中')).toBe('(x \n) 中');
    expect(pangu.spaceText('(參數 \n)後面')).toBe('(參數 \n) 後面');
  });
});
