import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe("Symbol ' '", () => {
  it("handle ' ' symbols as quotes", () => {
    // prettier-ignore
    expect(pangu.spaceText("Why are Python's 'private' methods not actually private?"))
                     .toBe("Why are Python's 'private' methods not actually private?");

    // prettier-ignore
    expect(pangu.spaceText("举个栗子，如果一道题只包含'A' ~ 'Z'意味着字符集大小是"))
                     .toBe("举个栗子，如果一道题只包含 'A' ~ 'Z' 意味着字符集大小是");

    // prettier-ignore
    expect(pangu.spaceText("后续会直接用iframe window.addEventListener('message')"))
                     .toBe("后续会直接用 iframe window.addEventListener('message')");

    // prettier-ignore
    expect(pangu.spaceText(`'! git commit -a -m "蛤"'`))
                     .toBe(`'! git commit -a -m "蛤"'`);

    // Single quotes around Chinese text should not have spaces added
    expect(pangu.spaceText("Remove '铁蕾' from 1 Folder?")).toBe("Remove '铁蕾' from 1 Folder?");
  });

  it("keep an opening ' tight when the quotation holds punctuation, letters, or digits", () => {
    // prettier-ignore
    expect(pangu.spaceText("警告通知是這麼寫的:'本檔案缺少授權許可的證明。它有作者與來源，但是沒有證據證明本檔案的作者同意在給定的許可協議下授權使用本檔案。'，我可以做些什麼"))
                     .toBe("警告通知是這麼寫的: '本檔案缺少授權許可的證明。它有作者與來源，但是沒有證據證明本檔案的作者同意在給定的許可協議下授權使用本檔案。'，我可以做些什麼");

    // prettier-ignore
    expect(pangu.spaceText("子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");

    expect(pangu.spaceText("Minimum被稱為'虛無的Minimum'")).toBe("Minimum 被稱為 '虛無的 Minimum'");

    // Synthetic boundary case: an unpaired quote does not change the pairing on the next line
    // prettier-ignore
    expect(pangu.spaceText("陳上進 likes 林依諾's status.\n子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("陳上進 likes 林依諾's status.\n子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");
  });

  it("keep the space after a ' that marks minutes or primes", () => {
    // prettier-ignore
    expect(pangu.spaceText("其坐落於北緯38°51'和41°18'與東經8°8'和9°50'之間"))
                     .toBe("其坐落於北緯 38°51' 和 41°18' 與東經 8°8' 和 9°50' 之間");

    expect(pangu.spaceText("以3'端至5'端的方向")).toBe("以 3' 端至 5' 端的方向");
  });

  it("handle ' symbols as apostrophe", () => {
    expect(pangu.spaceText("陳上進 likes 林依諾's status.")).toBe("陳上進 likes 林依諾's status.");
  });
});
