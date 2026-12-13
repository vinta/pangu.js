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
    // prettier-ignore
    expect(pangu.spaceText('求證某個編輯在蘇煥智頁面的摘要表示:(正確台文寫法)，這個表述是否正確'))
                     .toBe('求證某個編輯在蘇煥智頁面的摘要表示: (正確台文寫法)，這個表述是否正確');

    // prettier-ignore
    expect(pangu.spaceText('綜合有五點意見值得參考:(1)在全球化的趨勢下，保持和發揚中華文化'))
                     .toBe('綜合有五點意見值得參考: (1) 在全球化的趨勢下，保持和發揚中華文化');

    // prettier-ignore
    expect(pangu.spaceText('最好不要翻成毙敌数:(1)body count包括非軍事中的'))
                     .toBe('最好不要翻成毙敌数: (1) body count 包括非軍事中的');

    // prettier-ignore
    expect(pangu.spaceText('請該用戶去買一套有標漢語拼音的字型，例如:[5]。'))
                     .toBe('請該用戶去買一套有標漢語拼音的字型，例如: [5]。');

    // prettier-ignore
    expect(pangu.spaceText('繁體:[https://w.wiki/5AgR]、簡體[https://w.wiki/5AgV]。'))
                     .toBe('繁體: [https://w.wiki/5AgR]、簡體 [https://w.wiki/5AgV]。');
  });

  it('handle : symbol as label before quotation', () => {
    // prettier-ignore
    expect(pangu.spaceText('請更正:"淞滬會戰"於1932年8月13日爆發'))
                     .toBe('請更正: "淞滬會戰" 於 1932 年 8 月 13 日爆發');

    // prettier-ignore
    expect(pangu.spaceText('释文:“织也。”'))
                     .toBe('释文: “织也。”');

    // prettier-ignore
    expect(pangu.spaceText('台灣某環保單位漆在機關外牆的:「資源回收做的好，子孫代代沒煩惱」'))
                     .toBe('台灣某環保單位漆在機關外牆的:「資源回收做的好，子孫代代沒煩惱」');

    // prettier-ignore
    expect(pangu.spaceText("内容写她爸时:'他未出生便已经消失'，意思应该是表达在这个女的未出生时"))
                     .toBe("内容写她爸时: '他未出生便已经消失'，意思应该是表达在这个女的未出生时");
  });

  it('keep : tight before a format field or a closing quote', () => {
    // Synthetic boundary cases for a nested Python format field and a quote after an empty string
    expect(pangu.spaceText('{用户:{宽度}}')).toBe('{用户:{宽度}}');
    expect(pangu.spaceText('["","A 姓名:"]')).toBe('["","A 姓名:"]');
    // The colon stays tight before the closing quote; other rules already space these shapes today
    expect(pangu.spaceText("'跳转到:',")).toBe("' 跳转到:',");
    expect(pangu.spaceText("print('学号:', student['stuid'])")).toBe("print (' 学号:', student ['stuid'])");
  });

  it('handle : symbol as emoticon', () => {
    // prettier-ignore
    expect(pangu.spaceText('前面:)後面'))
                     .toBe('前面 :) 後面');

    // prettier-ignore
    expect(pangu.spaceText('他只回一個:)就已讀了'))
                     .toBe('他只回一個 :) 就已讀了');

    // prettier-ignore
    expect(pangu.spaceText('呵呵没事就会上来逛逛:)'))
                     .toBe('呵呵没事就会上来逛逛 :)');

    // prettier-ignore
    expect(pangu.spaceText('如果你愿意的话，可以动手写:)。'))
                     .toBe('如果你愿意的话，可以动手写 :)。');

    // prettier-ignore
    expect(pangu.spaceText('我也碰到同样的问题:('))
                     .toBe('我也碰到同样的问题 :(');

    // prettier-ignore
    expect(pangu.spaceText('郁闷的是这些办法都不行:(我先寄希望于别写有这两个子的条目'))
                     .toBe('郁闷的是这些办法都不行 :( 我先寄希望于别写有这两个子的条目');

    // prettier-ignore
    expect(pangu.spaceText('我想只維持一個中文版本的維基百科已經是共識了:-)現在所謂的繁簡問題'))
                     .toBe('我想只維持一個中文版本的維基百科已經是共識了 :-) 現在所謂的繁簡問題');

    // prettier-ignore
    expect(pangu.spaceText('他傳了一個:P給我'))
                     .toBe('他傳了一個 :P 給我');

    // prettier-ignore
    expect(pangu.spaceText('下次到花蓮辦吧:P'))
                     .toBe('下次到花蓮辦吧 :P');

    // prettier-ignore
    expect(pangu.spaceText('很喜欢这里:p。'))
                     .toBe('很喜欢这里 :p。');

    // prettier-ignore
    expect(pangu.spaceText('12/10，地點都可以:D。'))
                     .toBe('12/10，地點都可以 :D。');

    // DO NOT change if already spacing
    // prettier-ignore
    expect(pangu.spaceText('關於 MozTW 社群的回饋我也有興趣知道 :)'))
                     .toBe('關於 MozTW 社群的回饋我也有興趣知道 :)');
  });

  // FIXME: But rare cases, I suppose?
  it.fails('handle : symbol as separator', () => {
    expect(pangu.spaceText('前面:後面:再後面')).toBe('前面:後面:再後面');
    expect(pangu.spaceText('前面:後面:再後面:更後面')).toBe('前面:後面:再後面:更後面');
    expect(pangu.spaceText('前面:後面:再後面:更後面:超後面')).toBe('前面:後面:再後面:更後面:超後面');
  });
});
