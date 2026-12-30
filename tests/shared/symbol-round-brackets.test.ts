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

  it('keep empty parentheses tight', () => {
    // https://www.v2ex.com/t/1258334
    // prettier-ignore
    expect(pangu.spaceText('然后在 session_start() 之前通过 ini_set() 切换为 php。'))
                     .toBe('然后在 session_start() 之前通过 ini_set() 切换为 php。');

    // https://zh.wikipedia.org/wiki/JSON
    // prettier-ignore
    expect(pangu.spaceText('函式（javascript通过eval()调用解析器）读入。'))
                     .toBe('函式（javascript 通过 eval() 调用解析器）读入。');

    // https://zh.wikipedia.org/wiki/C++
    // prettier-ignore
    expect(pangu.spaceText('还将执行输出流的 flush() 函数（即刷新缓冲区）'))
                     .toBe('还将执行输出流的 flush() 函数（即刷新缓冲区）');
  });

  it('space a name from the explanation in parentheses after it', () => {
    // https://zh.wikipedia.org/wiki/高速鐵路
    // prettier-ignore
    expect(pangu.spaceText('英國於1970年代起進行APT(Advanced Passenger Train)計劃'))
                     .toBe('英國於 1970 年代起進行 APT (Advanced Passenger Train) 計劃');

    // https://zh.wikipedia.org/wiki/微软
    // prettier-ignore
    expect(pangu.spaceText('微軟因CrowdStrike(CRWD.US)對「獵鷹感測器」軟體的更新'))
                     .toBe('微軟因 CrowdStrike (CRWD.US) 對「獵鷹感測器」軟體的更新');

    // https://zh.wikipedia.org/wiki/C++
    // prettier-ignore
    expect(pangu.spaceText('const可区分为顶层const(top-level const)和底层const(low-level const)。'))
                     .toBe('const 可区分为顶层 const (top-level const) 和底层 const (low-level const)。');

    // https://www.v2ex.com/t/1246645
    // prettier-ignore
    expect(pangu.spaceText('以前我主要用 python 得, 包括后台, gui(pyside)等等'))
                     .toBe('以前我主要用 python 得, 包括后台, gui (pyside) 等等');
  });

  it('keep an optional suffix in parentheses tight', () => {
    // https://github.com/jackfrued/Python-100-Days
    // prettier-ignore
    expect(pangu.spaceText('由于后端提供的接口之间可以通过HTTP(S)进行调用'))
                     .toBe('由于后端提供的接口之间可以通过 HTTP(S) 进行调用');
  });

  it('keep an oxidation state tight', () => {
    // https://zh.wikipedia.org/wiki/维生素C
    // prettier-ignore
    expect(pangu.spaceText('帮助将酶活性中心的Fe(III)还原为Fe(II)。'))
                     .toBe('帮助将酶活性中心的 Fe(III) 还原为 Fe(II)。');
  });

  it('keep a complexity tight', () => {
    // https://zh.wikipedia.org/wiki/链表
    // prettier-ignore
    expect(pangu.spaceText('而顺序表相应的时间复杂度分别是O(n)和O(1)。'))
                     .toBe('而顺序表相应的时间复杂度分别是 O(n) 和 O(1)。');
  });

  it('trim only ordinary spaces inside parentheses', () => {
    // https://www.v2ex.com/t/98258
    // prettier-ignore
    expect(pangu.spaceText('有个共享资源需要加锁，不知道我用threading.Lock()是否合适。'))
                     .toBe('有个共享资源需要加锁，不知道我用 threading.Lock() 是否合适。');

    // https://www.v2ex.com/t/206734
    expect(pangu.spaceText('urllib.quote( )不行，误伤冒号了')).toBe('urllib.quote() 不行，误伤冒号了');

    // https://www.v2ex.com/t/106726
    // prettier-ignore
    expect(pangu.spaceText('在这个app(\u00a0名字可以暂定为 家 )里都可以随意发表'))
                     .toBe('在这个 app (\u00a0名字可以暂定为 家) 里都可以随意发表');
  });

  it('handle multiline content in round brackets', () => {
    // A space before a newline is mid-content, not a bracket-edge space: only the literal string edges get stripped
    expect(pangu.spaceText('(x \n)中')).toBe('(x \n) 中');
    expect(pangu.spaceText('(參數 \n)後面')).toBe('(參數 \n) 後面');
  });
});
