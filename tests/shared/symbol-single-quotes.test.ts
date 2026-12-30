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

    // No space on the inside of the quotes
    expect(pangu.spaceText("Remove '铁蕾' from 1 Folder?")).toBe("Remove '铁蕾' from 1 Folder?");

    // A space on the outside where the quotes touch CJK
    expect(pangu.spaceText("都是'髒雪球'的例子")).toBe("都是 '髒雪球' 的例子");

    // The CJK between two quotations is not a quotation
    // prettier-ignore
    expect(pangu.spaceText("英文維基百科條目'Antichrist'的章節'History'的部份"))
                     .toBe("英文維基百科條目 'Antichrist' 的章節 'History' 的部份");

    // The quotation can hold punctuation, letters, or digits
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

    expect(pangu.spaceText("意為'終結，結論'。")).toBe("意為 '終結，結論'。");
  });

  it("handle ' ' symbols as quotes when the quotation starts with s", () => {
    // prettier-ignore
    expect(pangu.spaceText("請問這是'some personal's claim'，或是'a Mainstream view'？"))
                     .toBe("請問這是 'some personal's claim'，或是 'a Mainstream view'？");

    // prettier-ignore
    expect(pangu.spaceText("that is not a '韓國'起源論, its like a 'some personal's claim'."))
                     .toBe("that is not a '韓國' 起源論, its like a 'some personal's claim'.");
  });

  it("handle ' ' symbols as quotes after a string prefix", () => {
    // prettier-ignore
    expect(pangu.spaceText("types = (('councilors', u'縣市議員'), ('mayors', u'縣市長'), )"))
                     .toBe("types = (('councilors', u'縣市議員'), ('mayors', u'縣市長'), )");

    // prettier-ignore
    expect(pangu.spaceText("VALUES (N'1', N'数学与计算机科学学学院', N'张三')"))
                     .toBe("VALUES (N'1', N'数学与计算机科学学学院', N'张三')");
  });

  it("handle ' symbols as apostrophe", () => {
    expect(pangu.spaceText("陳上進 likes 林依諾's status.")).toBe("陳上進 likes 林依諾's status.");

    // Synthetic boundary case: a possessive does not open a quotation
    // prettier-ignore
    expect(pangu.spaceText("陳上進 likes 林依諾's status. 子期曰：'善哉乎鼓琴，巍巍乎若泰山！'"))
                     .toBe("陳上進 likes 林依諾's status. 子期曰：'善哉乎鼓琴，巍巍乎若泰山！'");
  });

  it("handle ' symbols as arcminutes or primes", () => {
    // prettier-ignore
    expect(pangu.spaceText("其坐落於北緯38°51'和41°18'與東經8°8'和9°50'之間"))
                     .toBe("其坐落於北緯 38°51' 和 41°18' 與東經 8°8' 和 9°50' 之間");

    expect(pangu.spaceText("以3'端至5'端的方向")).toBe("以 3' 端至 5' 端的方向");

    // prettier-ignore
    expect(pangu.spaceText("你不能因為A與a同名，而A'與a也同名而去讓A'攀A的關係"))
                     .toBe("你不能因為 A 與 a 同名，而 A' 與 a 也同名而去讓 A' 攀 A 的關係");
  });
});
