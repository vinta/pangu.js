import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('Symbol < >', () => {
  it('handle < > symbols as angle brackets', () => {
    expect(pangu.spaceText('前面<中文123漢字>後面')).toBe('前面 <中文 123 漢字> 後面');
    expect(pangu.spaceText('前面<中文123>後面')).toBe('前面 <中文 123> 後面');
    expect(pangu.spaceText('前面<123漢字>後面')).toBe('前面 <123 漢字> 後面');
    expect(pangu.spaceText('前面<中文123> tail')).toBe('前面 <中文 123> tail');
    expect(pangu.spaceText('head <中文123漢字>後面')).toBe('head <中文 123 漢字> 後面');
    expect(pangu.spaceText('head <中文123漢字> tail')).toBe('head <中文 123 漢字> tail');
  });

  it('keep attribute values as written', () => {
    // URL fragments, IDs and ID references from MDN and zh.wikipedia
    // prettier-ignore
    expect(pangu.spaceText('<a href="/zh-CN/docs/MDN/Community/Contributing/Translated_content#活跃语言"></a>'))
                     .toBe('<a href="/zh-CN/docs/MDN/Community/Contributing/Translated_content#活跃语言"></a>');

    // prettier-ignore
    expect(pangu.spaceText('<h2 id="什么是-javascript-语言">标题</h2>'))
                     .toBe('<h2 id="什么是-javascript-语言">标题</h2>');

    // prettier-ignore
    expect(pangu.spaceText('<a aria-controls="toc-宣傳-sublist"></a>'))
                     .toBe('<a aria-controls="toc-宣傳-sublist"></a>');

    // prettier-ignore
    expect(pangu.spaceText('<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">标题</h2>'))
                     .toBe('<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">标题</h2>');

    // prettier-ignore
    expect(pangu.spaceText("<a href='#什么是-javascript-语言'></a>"))
                     .toBe("<a href='#什么是-javascript-语言'></a>");

    // prettier-ignore
    expect(pangu.spaceText('<pre class="brush: html notranslate live-sample---基本选择">'))
                     .toBe('<pre class="brush: html notranslate live-sample---基本选择">');

    // prettier-ignore
    expect(pangu.spaceText('<div data-noteta-code="zh-hans:在线;zh-hant:在線;zh-hk:線上;zh-tw:線上;zh-mo:線上;">'))
                     .toBe('<div data-noteta-code="zh-hans:在线;zh-hant:在線;zh-hk:線上;zh-tw:線上;zh-mo:線上;">');

    // Text in a title or an aria-label stays as written too, while the text between the tags gets spacing
    // prettier-ignore
    expect(pangu.spaceText('<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript引擎">JavaScript引擎</a>'))
                     .toBe('<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript引擎">JavaScript 引擎</a>');

    // prettier-ignore
    expect(pangu.spaceText('<ul aria-labelledby="_R_icqn76H1_" aria-label="了解GitHub submenu">'))
                     .toBe('<ul aria-labelledby="_R_icqn76H1_" aria-label="了解GitHub submenu">');
  });

  it('protect tags with hyphenated names', () => {
    // Reduced from the Japanese entry in MDN's language switcher
    // prettier-ignore
    expect(pangu.spaceText('<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">'))
                     .toBe('<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">');

    // Regex boundaries: paired tags, and a closing name with the same prefix
    // prettier-ignore
    expect(pangu.spaceText('前面<mdn-button>測試123</mdn-button>後面'))
                     .toBe('前面<mdn-button>測試 123</mdn-button>後面');

    // prettier-ignore
    expect(pangu.spaceText('前面<mdn>後面</mdn-button>'))
                     .toBe('前面 <mdn> 後面</mdn-button>');
  });

  it('handle < > symbols as HTML tags', () => {
    // prettier-ignore
    expect(pangu.spaceText('<p>一行文本</p>'))
                     .toBe('<p>一行文本</p>');

    // prettier-ignore
    expect(pangu.spaceText('<p>文字<strong>加粗</strong></p>'))
                     .toBe('<p>文字<strong>加粗</strong></p>');

    // prettier-ignore
    expect(pangu.spaceText('<div>測試<span>內容</span>結束</div>'))
                     .toBe('<div>測試<span>內容</span>結束</div>');

    // prettier-ignore
    expect(pangu.spaceText('<a href="#">連結</a>'))
                     .toBe('<a href="#">連結</a>');

    // prettier-ignore
    expect(pangu.spaceText('<img src="test.jpg" alt="測試圖片">'))
                     .toBe('<img src="test.jpg" alt="測試圖片">');

    // Attribute values stay as written, in either quote style
    // prettier-ignore
    expect(pangu.spaceText('<input value="測試123">'))
                     .toBe('<input value="測試123">');

    // prettier-ignore
    expect(pangu.spaceText("<input value='測試123'>"))
                     .toBe("<input value='測試123'>");

    // prettier-ignore
    expect(pangu.spaceText("<div data-title='測試123'>"))
                     .toBe("<div data-title='測試123'>");

    // prettier-ignore
    expect(pangu.spaceText(`<input value='say "測試123"'>`))
                     .toBe(`<input value='say "測試123"'>`);

    // Multiple tags
    // prettier-ignore
    expect(pangu.spaceText('<p>第一段</p><p>第二段</p>'))
                     .toBe('<p>第一段</p><p>第二段</p>');

    // prettier-ignore
    expect(pangu.spaceText('<h1>標題</h1><p>內容</p>'))
                     .toBe('<h1>標題</h1><p>內容</p>');

    // Nested tags
    // prettier-ignore
    expect(pangu.spaceText('<div><p>嵌套<strong>測試</strong></p></div>'))
                     .toBe('<div><p>嵌套<strong>測試</strong></p></div>');

    // <br> or <hr> must stay untouched
    // prettier-ignore
    expect(pangu.spaceText('文字<br>換行'))
                     .toBe('文字<br>換行');

    // prettier-ignore
    expect(pangu.spaceText('文字<br />換行'))
                     .toBe('文字<br />換行');

    // prettier-ignore
    expect(pangu.spaceText('第一段<hr>第二段'))
                     .toBe('第一段<hr>第二段');

    // prettier-ignore
    expect(pangu.spaceText('第一段<hr />第二段'))
                     .toBe('第一段<hr />第二段');

    // Real-world markup stays untouched
    // prettier-ignore
    expect(pangu.spaceText('<ul><li>第一項</li><li>第二項</li></ul>'))
                     .toBe('<ul><li>第一項</li><li>第二項</li></ul>');

    // prettier-ignore
    expect(pangu.spaceText('<button disabled>送出表單</button>'))
                     .toBe('<button disabled>送出表單</button>');

    // prettier-ignore
    expect(pangu.spaceText('<img src="photo.jpg">上面是圖片'))
                     .toBe('<img src="photo.jpg">上面是圖片');

    // prettier-ignore
    expect(pangu.spaceText('<attackOnJava>那一天，人類終於回想起了，曾經一度被XML所支配的恐懼</attackOnJava> <!-- 進擊的Java -->'))
                     .toBe('<attackOnJava>那一天，人類終於回想起了，曾經一度被 XML 所支配的恐懼</attackOnJava> <!-- 進擊的 Java -->');
  });

  it('handle < > symbols as tag mention', () => {
    // prettier-ignore
    expect(pangu.spaceText('在這裡插入一個<div>標籤'))
                     .toBe('在這裡插入一個 <div> 標籤');

    // prettier-ignore
    expect(pangu.spaceText('型別是List<String>的容器'))
                     .toBe('型別是 List<String> 的容器');

    // prettier-ignore
    expect(pangu.spaceText('把文字包在<span>裡面'))
                     .toBe('把文字包在 <span> 裡面');

    // prettier-ignore
    expect(pangu.spaceText('每個<li>代表一個列表項目'))
                     .toBe('每個 <li> 代表一個列表項目');

    // prettier-ignore
    expect(pangu.spaceText('用<table>排版是過時的做法'))
                     .toBe('用 <table> 排版是過時的做法');

    // prettier-ignore
    expect(pangu.spaceText('HTML的<head>放的是metadata'))
                     .toBe('HTML 的 <head> 放的是 metadata');

    // prettier-ignore
    expect(pangu.spaceText('<html>是整份文件的根元素'))
                     .toBe('<html> 是整份文件的根元素');

    // prettier-ignore
    expect(pangu.spaceText('這裡放<Spinner />元件'))
                     .toBe('這裡放 <Spinner /> 元件');

    // Generic type parameters read as tag mentions too
    // prettier-ignore
    expect(pangu.spaceText('回傳Promise<string>就好'))
                     .toBe('回傳 Promise<string> 就好');

    // prettier-ignore
    expect(pangu.spaceText('用Vec<u8>儲存位元組'))
                     .toBe('用 Vec<u8> 儲存位元組');

    // prettier-ignore
    expect(pangu.spaceText('先引入<iostream>標頭檔'))
                     .toBe('先引入 <iostream> 標頭檔');

    // A mention next to real markup: only the mention is spaced
    // prettier-ignore
    expect(pangu.spaceText('<p>用<code>標記程式碼</p>'))
                     .toBe('<p>用 <code> 標記程式碼</p>');
  });
});
