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

  it('space an abbreviation or a name from the parentheses after it', () => {
    // https://zh.wikipedia.org/wiki/高速鐵路
    // prettier-ignore
    expect(pangu.spaceText('英國於1970年代起進行APT(Advanced Passenger Train)計劃'))
                     .toBe('英國於 1970 年代起進行 APT (Advanced Passenger Train) 計劃');

    // https://zh.wikipedia.org/wiki/微软
    // prettier-ignore
    expect(pangu.spaceText('微軟因CrowdStrike(CRWD.US)對「獵鷹感測器」軟體的更新'))
                     .toBe('微軟因 CrowdStrike (CRWD.US) 對「獵鷹感測器」軟體的更新');
  });

  it('keep a call tight when its name starts with a lowercase letter', () => {
    // https://zh.wikipedia.org/wiki/Python
    // prettier-ignore
    expect(pangu.spaceText('例如round(1.5) == 2 == round(2.5)。'))
                     .toBe('例如 round(1.5) == 2 == round(2.5)。');

    // https://zh.wikipedia.org/wiki/哈希表
    // prettier-ignore
    expect(pangu.spaceText('若关键字为k，则其值存放在f(k)的存储位置上。'))
                     .toBe('若关键字为 k，则其值存放在 f(k) 的存储位置上。');

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('invoke1(obj, "getMessage");//调用User对象的getMessage方法'))
                     .toBe('invoke1(obj, "getMessage");//调用 User 对象的 getMessage 方法');

    // prettier-ignore
    expect(pangu.spaceText('isCompareDay(getNowTime(sdfm), changeTime(-30, sdf, "s"), "")); // 时间比较:false'))
                     .toBe('isCompareDay(getNowTime(sdfm), changeTime(-30, sdf, "s"), "")); // 时间比较: false');
  });

  it('keep parentheses tight when they start with a lowercase letter', () => {
    // https://zh.wikipedia.org/wiki/二叉树
    // prettier-ignore
    expect(pangu.spaceText('這些方法的時間複雜度都是O(n)，n為結點個數。'))
                     .toBe('這些方法的時間複雜度都是 O(n)，n 為結點個數。');

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('this.collector.emit(new Values(word));//向下一个bolt发射数据'))
                     .toBe('this.collector.emit(new Values(word));//向下一个 bolt 发射数据');
  });

  it('keep empty parentheses tight', () => {
    // https://zh.wikipedia.org/wiki/JavaScript
    // prettier-ignore
    expect(pangu.spaceText('JavaScript提供eval()函数，可以在运行时直接执行JavaScript语句。'))
                     .toBe('JavaScript 提供 eval() 函数，可以在运行时直接执行 JavaScript 语句。');

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('ph.addLast("handler", new NettyServerHandler());// 服务端业务逻辑'))
                     .toBe('ph.addLast("handler", new NettyServerHandler());// 服务端业务逻辑');
  });

  it('keep parentheses tight when they start with a quote', () => {
    // https://github.com/vinta/pangu.js/issues/362
    // prettier-ignore
    expect(pangu.spaceText("print('学号:', student['stuid'])"))
                     .toBe("print('学号:', student['stuid'])");

    // prettier-ignore
    expect(pangu.spaceText("choice = input('是否编辑联系人信息?(yes|no)')"))
                     .toBe("choice = input('是否编辑联系人信息?(yes|no)')");

    // https://zh.wikipedia.org/wiki/Python
    // prettier-ignore
    expect(pangu.spaceText('旁輸入print("Hello, world!")，按Enter鍵輸出結果'))
                     .toBe('旁輸入 print("Hello, world!")，按 Enter 鍵輸出結果');

    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('declarer.declare(new Fields("sentence"));//告诉组件发出数据流包含sentence字段'))
                     .toBe('declarer.declare(new Fields("sentence"));//告诉组件发出数据流包含 sentence 字段');
  });

  // FIXME: An optional plural or suffix has the same shape as an abbreviation with its full name
  it.fails('keep an optional suffix in parentheses tight', () => {
    // https://github.com/jackfrued/Python-100-Days
    // prettier-ignore
    expect(pangu.spaceText('由于后端提供的接口之间可以通过HTTP(S)进行调用'))
                     .toBe('由于后端提供的接口之间可以通过 HTTP(S) 进行调用');
  });

  // FIXME: An oxidation state has the same shape as an abbreviation with its full name
  it.fails('keep an oxidation state tight', () => {
    // https://zh.wikipedia.org/wiki/维生素C
    // prettier-ignore
    expect(pangu.spaceText('帮助将酶活性中心的Fe(III)还原为Fe(II)。'))
                     .toBe('帮助将酶活性中心的 Fe(III) 还原为 Fe(II)。');
  });

  // FIXME: A complexity with a digit has the same shape as an abbreviation with a number
  it.fails('keep a complexity with a digit tight', () => {
    // https://zh.wikipedia.org/wiki/链表
    // prettier-ignore
    expect(pangu.spaceText('而顺序表相应的时间复杂度分别是O(n)和O(1)。'))
                     .toBe('而顺序表相应的时间复杂度分别是 O(n) 和 O(1)。');
  });

  // FIXME: A constructor with a number has the same shape as a name with a number
  it.fails('keep a constructor call with a number tight', () => {
    // https://github.com/xuwujing/java-study
    // prettier-ignore
    expect(pangu.spaceText('final Semaphore semaphoreForA = new Semaphore(1); // A 最开始执行, 所以是 1'))
                     .toBe('final Semaphore semaphoreForA = new Semaphore(1); // A 最开始执行, 所以是 1');
  });

  // FIXME: A lowercase word with an explanation has the same shape as a call
  it.fails('space a lowercase word from the explanation after it', () => {
    // https://zh.wikipedia.org/wiki/C++
    // prettier-ignore
    expect(pangu.spaceText('const可区分为顶层const(top-level const)和底层const(low-level const)。'))
                     .toBe('const 可区分为顶层 const (top-level const) 和底层 const (low-level const)。');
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
