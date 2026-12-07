import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol :', () => {
  it('handle : symbol as label', () => {
    expect(pangu.spaceText('前面:後面')).toBe('前面: 後面');
    expect(pangu.spaceText('前面:I have no idea後面')).toBe('前面: I have no idea 後面');
    expect(pangu.spaceText('電話:123456789')).toBe('電話: 123456789');
    expect(pangu.spaceText('壞處:DYK質量可能無人檢查')).toBe('壞處: DYK 質量可能無人檢查');
    expect(pangu.spaceText('補充:Pektiong老師表示大遠百附近')).toBe('補充: Pektiong 老師表示大遠百附近');

    // DO NOT change if already spacing
    expect(pangu.spaceText('前面 : 後面')).toBe('前面 : 後面');
    expect(pangu.spaceText('前面: 後面')).toBe('前面: 後面');
    expect(pangu.spaceText('前面 :後面')).toBe('前面 :後面');
    expect(pangu.spaceText('前面: I have no idea後面')).toBe('前面: I have no idea 後面');
  });

  // A parenthesis that closes on the same line opens a parenthetical
  it('handle : symbol as label before parenthetical', () => {
    expect(pangu.spaceText('求證某個編輯在蘇煥智頁面的摘要表示:(正確台文寫法)，這個表述是否正確')).toBe('求證某個編輯在蘇煥智頁面的摘要表示: (正確台文寫法)，這個表述是否正確');
    expect(pangu.spaceText('綜合有五點意見值得參考:(1)在全球化的趨勢下，保持和發揚中華文化')).toBe('綜合有五點意見值得參考: (1) 在全球化的趨勢下，保持和發揚中華文化');
    expect(pangu.spaceText('最好不要翻成毙敌数:(1)body count包括非軍事中的')).toBe('最好不要翻成毙敌数: (1) body count 包括非軍事中的');
    expect(pangu.spaceText('前面:[註1]後面')).toBe('前面: [註 1] 後面');

    // A ( that does not close before another parenthesis is still a frown
    expect(pangu.spaceText('郁闷:(签名(UTC)')).toBe('郁闷 :( 签名 (UTC)');

    // DO NOT change if the opener does not close on the same line
    expect(pangu.spaceText('前面:[後面')).toBe('前面:[後面');
  });

  it('handle : symbol as label before quotation', () => {
    expect(pangu.spaceText('請更正:"淞滬會戰"於1932年8月13日爆發')).toBe('請更正: "淞滬會戰" 於 1932 年 8 月 13 日爆發');
    expect(pangu.spaceText('他說:“你好”然後走了')).toBe('他說: “你好” 然後走了');
    expect(pangu.spaceText("他說:'hello'然後走了")).toBe("他說: 'hello' 然後走了");

    // A full-width opener stays tight
    expect(pangu.spaceText('他說:「你好」')).toBe('他說:「你好」');
  });

  it('handle : symbol as emoticon', () => {
    expect(pangu.spaceText('前面:)後面')).toBe('前面 :) 後面');
    expect(pangu.spaceText('他只回一個:)就已讀了')).toBe('他只回一個 :) 就已讀了');
    expect(pangu.spaceText('呵呵没事就会上来逛逛:)')).toBe('呵呵没事就会上来逛逛 :)');
    expect(pangu.spaceText('如果你愿意的话，可以动手写:)。')).toBe('如果你愿意的话，可以动手写 :)。');
    expect(pangu.spaceText('我也碰到同样的问题:(')).toBe('我也碰到同样的问题 :(');
    expect(pangu.spaceText('郁闷的是这些办法都不行:(我先寄希望于别写有这两个子的条目')).toBe('郁闷的是这些办法都不行 :( 我先寄希望于别写有这两个子的条目');
    expect(pangu.spaceText('我想只維持一個中文版本的維基百科已經是共識了:-)現在所謂的繁簡問題')).toBe('我想只維持一個中文版本的維基百科已經是共識了 :-) 現在所謂的繁簡問題');
    expect(pangu.spaceText('他傳了一個:P給我')).toBe('他傳了一個 :P 給我');
    expect(pangu.spaceText('下次到花蓮辦吧:P')).toBe('下次到花蓮辦吧 :P');
    expect(pangu.spaceText('很喜欢这里:p。')).toBe('很喜欢这里 :p。');
    expect(pangu.spaceText('12/10，地點都可以:D。')).toBe('12/10，地點都可以 :D。');

    // DO NOT change if already spacing
    expect(pangu.spaceText('關於 MozTW 社群的回饋我也有興趣知道 :)')).toBe('關於 MozTW 社群的回饋我也有興趣知道 :)');
  });

  // FIXME: But rare cases, I suppose?
  it.fails('handle : symbol as separator', () => {
    expect(pangu.spaceText('前面:後面:再後面')).toBe('前面:後面:再後面');
    expect(pangu.spaceText('前面:後面:再後面:更後面')).toBe('前面:後面:再後面:更後面');
    expect(pangu.spaceText('前面:後面:再後面:更後面:超後面')).toBe('前面:後面:再後面:更後面:超後面');
  });
});
