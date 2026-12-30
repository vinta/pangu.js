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
    expect(pangu.spaceText("诏:'婕妤王氏隆诞，亲属可依下项推恩……'"))
                     .toBe("诏: '婕妤王氏隆诞，亲属可依下项推恩……'");

    // Synthetic boundary case: letters and digits inside the quotation still get their own spacing
    expect(pangu.spaceText("'中文123，漢字'")).toBe("'中文 123，漢字'");

    // Synthetic boundary case: an apostrophe before the quotation does not change its pairing
    expect(pangu.spaceText("Don't say 中文, '铁蕾，鐵'")).toBe("Don't say 中文, '铁蕾，鐵'");

    // Synthetic boundary case: a closing quote followed by CJK keeps the space outside the quotation
    expect(pangu.spaceText("'A'中文 'B'")).toBe("'A' 中文 'B'");
  });

  it("handle ' symbols as apostrophe", () => {
    expect(pangu.spaceText("陳上進 likes 林依諾's status.")).toBe("陳上進 likes 林依諾's status.");
  });
});
