import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol <', () => {
  it('handle < symbol as operator', () => {
    expect(pangu.spaceText('前面<後面')).toBe('前面 < 後面');
    expect(pangu.spaceText('Vinta<陳怡君')).toBe('Vinta < 陳怡君');
    expect(pangu.spaceText('陳怡君<Vinta')).toBe('陳怡君 < Vinta');

    // DO NOT change if already spacing
    expect(pangu.spaceText('前面 < 後面')).toBe('前面 < 後面');
    expect(pangu.spaceText('Vinta < Abc123')).toBe('Vinta < Abc123');
    expect(pangu.spaceText('Vinta < 陳怡君')).toBe('Vinta < 陳怡君');
    expect(pangu.spaceText('陳怡君 < Vinta')).toBe('陳怡君 < Vinta');
    expect(pangu.spaceText('得到一個 A < B 的結果')).toBe('得到一個 A < B 的結果');
  });

  it('handle < symbol as joiner token', () => {
    expect(pangu.spaceText('Vinta<Abc123')).toBe('Vinta<Abc123'); // If no CJK, DO NOT change
    expect(pangu.spaceText('得到一個A<B的結果')).toBe('得到一個 A<B 的結果');
    expect(pangu.spaceText('如果A<B就繼續')).toBe('如果 A<B 就繼續');
    expect(pangu.spaceText('條件是1<2的情況')).toBe('條件是 1<2 的情況');
  });
});
