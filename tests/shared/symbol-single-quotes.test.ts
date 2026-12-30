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

  it("add a space outside ' when the quotation holds only CJK", () => {
    expect(pangu.spaceText("都是'髒雪球'的例子")).toBe("都是 '髒雪球' 的例子");
  });

  it('not read the CJK between two quotations as a quotation', () => {
    // prettier-ignore
    expect(pangu.spaceText("英文維基百科條目'Antichrist'的章節'History'的部份"))
                     .toBe("英文維基百科條目 'Antichrist' 的章節 'History' 的部份");
  });

  it("keep ' tight on the inside when the quotation holds punctuation, letters, or digits", () => {
    // prettier-ignore
    expect(pangu.spaceText("警告通知是這麼寫的:'本檔案缺少授權許可的證明。它有作者與來源，但是沒有證據證明本檔案的作者同意在給定的許可協議下授權使用本檔案。'，我可以做些什麼"))
                     .toBe("警告通知是這麼寫的: '本檔案缺少授權許可的證明。它有作者與來源，但是沒有證據證明本檔案的作者同意在給定的許可協議下授權使用本檔案。'，我可以做些什麼");

    // prettier-ignore
    expect(pangu.spaceText("子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");

    expect(pangu.spaceText("Minimum被稱為'虛無的Minimum'")).toBe("Minimum 被稱為 '虛無的 Minimum'");

    // prettier-ignore
    expect(pangu.spaceText("還是直接改成'鷹遷行動、常風行動與馬亞圭斯號貨船事件'比較好"))
                     .toBe("還是直接改成 '鷹遷行動、常風行動與馬亞圭斯號貨船事件' 比較好");

    // prettier-ignore
    expect(pangu.spaceText("其作品《市場治理術》中抨擊了'市場-政府二分法'，他聲稱"))
                     .toBe("其作品《市場治理術》中抨擊了 '市場 - 政府二分法'，他聲稱");

    // Synthetic boundary case: an unpaired quote does not change the pairing on the next line
    // prettier-ignore
    expect(pangu.spaceText("因此'要在中國人和海外華人之間尋找單一的文化\n子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("因此 ' 要在中國人和海外華人之間尋找單一的文化\n子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");

    // Synthetic boundary case: a possessive does not open a quotation
    // prettier-ignore
    expect(pangu.spaceText("陳上進 likes 林依諾's status. 子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("陳上進 likes 林依諾's status. 子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");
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
