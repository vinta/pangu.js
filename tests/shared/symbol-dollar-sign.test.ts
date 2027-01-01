import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol $', () => {
  it('handle $ symbol', () => {
    expect(pangu.spaceText('前面$後面')).toBe('前面 $ 後面');
    expect(pangu.spaceText('前面 $ 後面')).toBe('前面 $ 後面');
    expect(pangu.spaceText('前面$100後面')).toBe('前面 $100 後面');
  });

  // https://symbl.cc/en/unicode-table/#currency-symbols
  it('handle Currency Symbols', () => {
    // https://zh.wikivoyage.org/wiki/巴黎
    expect(pangu.spaceText('地鐵及區域快鐵：每趟€2.55')).toBe('地鐵及區域快鐵：每趟 €2.55');
    expect(pangu.spaceText('公車及輕軌：每趟€2.05')).toBe('公車及輕軌：每趟 €2.05');

    // prettier-ignore
    expect(pangu.spaceText('每十分鐘一班車，單程票價是€10。'))
                     .toBe('每十分鐘一班車，單程票價是 €10。');

    // https://zh.wikivoyage.org/wiki/首尔
    expect(pangu.spaceText('成人₩ 700')).toBe('成人 ₩ 700');

    // https://zh.wikivoyage.org/wiki/老挝
    expect(pangu.spaceText('泰國฿10 ≈ 7,000基普')).toBe('泰國 ฿10 ≈ 7,000 基普');

    // https://zh.wikivoyage.org/wiki/曼彻斯特
    // prettier-ignore
    expect(pangu.spaceText('票價於£1起跳，且必須在官網線上預訂。'))
                     .toBe('票價於 £1 起跳，且必須在官網線上預訂。');

    // https://zh.wikivoyage.org/wiki/奈良
    // prettier-ignore
    expect(pangu.spaceText('行程需要80-90分鐘，費用為¥980。'))
                     .toBe('行程需要 80-90 分鐘，費用為 ¥980。');

    // https://zh.wikipedia.org/wiki/货币符号
    // prettier-ignore
    expect(pangu.spaceText('如果国内没有传统标准，那么默认把€放在金额前面。'))
                     .toBe('如果国内没有传统标准，那么默认把 € 放在金额前面。');
  });
});
