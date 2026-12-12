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

  it('space only quoted text attributes', () => {
    expect(pangu.spaceText('<input aria-description="前往另一种语言写成的文章。117种语言可用">')).toBe('<input aria-description="前往另一种语言写成的文章。117 种语言可用">');

    // Regex boundaries: keep the delimiter, whitespace around the equals sign and the complete attribute name
    expect(pangu.spaceText("<input placeholder = '測試123'>")).toBe("<input placeholder = '測試 123'>");
    expect(pangu.spaceText('<div title=測試123>')).toBe('<div title=測試123>');
    expect(pangu.spaceText(`<div TITLE='say "測試123"'>`)).toBe(`<div TITLE='say "測試 123"'>`);
    expect(pangu.spaceText('<div data-item.title="測試123" title="測試123">')).toBe('<div data-item.title="測試123" title="測試 123">');
    expect(pangu.spaceText(`<div data-html = " title='測試123'">`)).toBe(`<div data-html = " title='測試123'">`);
    expect(pangu.spaceText('<input value="測試123">')).toBe('<input value="測試123">');
    expect(pangu.spaceText("<input value='測試123'>")).toBe("<input value='測試123'>");
    expect(pangu.spaceText("<div data-title='測試123'>")).toBe("<div data-title='測試123'>");
    expect(pangu.spaceText(`<input value='say "測試123"'>`)).toBe(`<input value='say "測試123"'>`);
    expect(pangu.spaceText('<input type="hidden" value="測試123">')).toBe('<input type="hidden" value="測試123">');
    expect(pangu.spaceText('<form id="測試123"></form><input form="測試123">')).toBe('<form id="測試123"></form><input form="測試123">');
    expect(pangu.spaceText('<input list="測試123"><datalist id="測試123"></datalist>')).toBe('<input list="測試123"><datalist id="測試123"></datalist>');

    // URL, token, and ID-reference values stay as written
    expect(pangu.spaceText('<a href="/zh-CN/docs/MDN/Community/Contributing/Translated_content#活跃语言"></a>')).toBe(
      '<a href="/zh-CN/docs/MDN/Community/Contributing/Translated_content#活跃语言"></a>',
    );
    expect(pangu.spaceText('<h2 id="什么是-javascript-语言">标题</h2>')).toBe('<h2 id="什么是-javascript-语言">标题</h2>');
    expect(pangu.spaceText('<a aria-controls="toc-宣傳-sublist"></a>')).toBe('<a aria-controls="toc-宣傳-sublist"></a>');
    expect(pangu.spaceText('<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">标题</h2>')).toBe(
      '<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">标题</h2>',
    );
    expect(pangu.spaceText("<a href='#什么是-javascript-语言'></a>")).toBe("<a href='#什么是-javascript-语言'></a>");
    expect(pangu.spaceText('<h2 ID="什么是-javascript-语言">標題</h2>')).toBe('<h2 ID="什么是-javascript-语言">標題</h2>');
    expect(pangu.spaceText('<div class="中文-block"></div>')).toBe('<div class="中文-block"></div>');
    expect(pangu.spaceText('<div style="color:紅色"></div>')).toBe('<div style="color:紅色"></div>');
    expect(pangu.spaceText('<label for="什麼-id"></label>')).toBe('<label for="什麼-id"></label>');
    expect(pangu.spaceText('<form action="/搜尋-q"></form>')).toBe('<form action="/搜尋-q"></form>');
    expect(pangu.spaceText('<button formaction="/搜尋-q"></button>')).toBe('<button formaction="/搜尋-q"></button>');
    expect(pangu.spaceText('<img src="封面-zh.jpg" alt="測試image">')).toBe('<img src="封面-zh.jpg" alt="測試 image">');
    expect(pangu.spaceText('<video poster="封面-zh.jpg"></video>')).toBe('<video poster="封面-zh.jpg"></video>');
    expect(pangu.spaceText('<img srcset="封面-zh.jpg 1x" alt="測試image">')).toBe('<img srcset="封面-zh.jpg 1x" alt="測試 image">');
    expect(pangu.spaceText('<button onclick="alert(\'測試123\')"></button>')).toBe('<button onclick="alert(\'測試123\')"></button>');
    expect(pangu.spaceText('<span aria-labelledby="toc-宣傳" aria-label="測試123"></span>')).toBe('<span aria-labelledby="toc-宣傳" aria-label="測試 123"></span>');
    expect(pangu.spaceText('<input name="用戶-id" value="測試123">')).toBe('<input name="用戶-id" value="測試123">');
    expect(pangu.spaceText('<div controls="測試123"></div>')).toBe('<div controls="測試123"></div>');
    expect(pangu.spaceText('<div hx-target="#toc-宣傳" data-noteta-code="代碼-A"></div>')).toBe('<div hx-target="#toc-宣傳" data-noteta-code="代碼-A"></div>');
    expect(pangu.spaceText('<blockquote cite="來源-zh" title="參見JavaScript"></blockquote>')).toBe('<blockquote cite="來源-zh" title="參見 JavaScript"></blockquote>');
  });

  it('space the value of button and reset inputs only', () => {
    // Regex boundaries: type can follow value, use mixed case or be unquoted
    expect(pangu.spaceText('<input type="button" value="測試123">')).toBe('<input type="button" value="測試 123">');
    expect(pangu.spaceText("<INPUT VALUE = '測試123' TYPE = 'ReSeT'>")).toBe("<INPUT VALUE = '測試 123' TYPE = 'ReSeT'>");
    expect(pangu.spaceText('<input type=button value="測試123">')).toBe('<input type=button value="測試 123">');
    expect(pangu.spaceText('<input type=button value=測試123>')).toBe('<input type=button value=測試123>');
    expect(pangu.spaceText('<input type="submit" name="action" value="測試123">')).toBe('<input type="submit" name="action" value="測試123">');
    expect(pangu.spaceText('<input type="text" value="測試123" placeholder="測試123">')).toBe('<input type="text" value="測試123" placeholder="測試 123">');
    expect(pangu.spaceText('<input data-type="button" value="測試123">')).toBe('<input data-type="button" value="測試123">');
    expect(pangu.spaceText('<input data-html=" type=button" value="測試123">')).toBe('<input data-html=" type=button" value="測試123">');
    expect(pangu.spaceText('<input type=reset\u00a0 value="測試123">')).toBe('<input type=reset\u00a0 value="測試123">');
    expect(pangu.spaceText('<input type type=button value="測試123">')).toBe('<input type type=button value="測試123">');
    expect(pangu.spaceText('<button type="button" value="測試123">測試123</button>')).toBe('<button type="button" value="測試123">測試 123</button>');
  });

  it('space the label of an option, optgroup or track only', () => {
    // Regex boundaries: label and value on the same tag, and the same attribute on a custom element
    expect(pangu.spaceText('<option label="測試123" value="測試123">測試123</option>')).toBe('<option label="測試 123" value="測試123">測試 123</option>');
    expect(pangu.spaceText("<optgroup label='測試123'>")).toBe("<optgroup label='測試 123'>");
    expect(pangu.spaceText('<track label="測試123">')).toBe('<track label="測試 123">');
    expect(pangu.spaceText('<mdn-button label="測試123">')).toBe('<mdn-button label="測試123">');
  });

  it('keep a greater-than sign inside a quoted attribute', () => {
    // Regex boundaries: a comparison inside a handler and a quoted value before another attribute
    expect(pangu.spaceText(`<button onclick="if (n > 0) alert('測試123')" title="測試123">`)).toBe(`<button onclick="if (n > 0) alert('測試123')" title="測試 123">`);
    expect(pangu.spaceText(`<div title='1 > 0' id="測試123">`)).toBe(`<div title='1 > 0' id="測試123">`);
  });

  it('protect paired tags and attributes on hyphenated elements', () => {
    // Reduced from the Japanese entry in MDN's language switcher
    expect(pangu.spaceText('<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">')).toBe(
      '<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">',
    );

    // Regex boundaries: paired tags, a bare mention, and a closing name with the same prefix
    expect(pangu.spaceText('前面<mdn-button title="測試123">測試123</mdn-button>後面')).toBe('前面<mdn-button title="測試 123">測試 123</mdn-button>後面');
    expect(pangu.spaceText('前面<mdn-button>測試123</mdn-button>後面')).toBe('前面<mdn-button>測試 123</mdn-button>後面');
    expect(pangu.spaceText('前面<mdn-button>後面')).toBe('前面 <mdn-button> 後面');
    expect(pangu.spaceText('前面<mdn>後面</mdn-button>')).toBe('前面 <mdn> 後面</mdn-button>');
  });

  it('handle < > symbols as HTML tags', () => {
    expect(pangu.spaceText('<p>一行文本</p>')).toBe('<p>一行文本</p>');
    expect(pangu.spaceText('<p>文字<strong>加粗</strong></p>')).toBe('<p>文字<strong>加粗</strong></p>');
    expect(pangu.spaceText('<div>測試<span>內容</span>結束</div>')).toBe('<div>測試<span>內容</span>結束</div>');
    expect(pangu.spaceText('<a href="#">連結</a>')).toBe('<a href="#">連結</a>');
    expect(pangu.spaceText('<img src="test.jpg" alt="測試圖片">')).toBe('<img src="test.jpg" alt="測試圖片">');

    // Multiple tags
    expect(pangu.spaceText('<p>第一段</p><p>第二段</p>')).toBe('<p>第一段</p><p>第二段</p>');
    expect(pangu.spaceText('<h1>標題</h1><p>內容</p>')).toBe('<h1>標題</h1><p>內容</p>');

    // Nested tags
    // prettier-ignore
    expect(pangu.spaceText('<div><p>嵌套<strong>測試</strong></p></div>'))
                     .toBe('<div><p>嵌套<strong>測試</strong></p></div>');

    // <br> or <hr> must stay untouched
    expect(pangu.spaceText('文字<br>換行')).toBe('文字<br>換行');
    expect(pangu.spaceText('文字<br />換行')).toBe('文字<br />換行');
    expect(pangu.spaceText('第一段<hr>第二段')).toBe('第一段<hr>第二段');
    expect(pangu.spaceText('第一段<hr />第二段')).toBe('第一段<hr />第二段');

    // Real-world markup stays untouched
    expect(pangu.spaceText('<ul><li>第一項</li><li>第二項</li></ul>')).toBe('<ul><li>第一項</li><li>第二項</li></ul>');
    expect(pangu.spaceText('<button disabled>送出表單</button>')).toBe('<button disabled>送出表單</button>');
    expect(pangu.spaceText('<img src="photo.jpg">上面是圖片')).toBe('<img src="photo.jpg">上面是圖片');

    // prettier-ignore
    expect(pangu.spaceText('<attackOnJava>那一天，人類終於回想起了，曾經一度被XML所支配的恐懼</attackOnJava> <!-- 進擊的Java -->'))
                     .toBe('<attackOnJava>那一天，人類終於回想起了，曾經一度被 XML 所支配的恐懼</attackOnJava> <!-- 進擊的 Java -->');
  });

  it('handle < > symbols as tag mention', () => {
    expect(pangu.spaceText('在這裡插入一個<div>標籤')).toBe('在這裡插入一個 <div> 標籤');
    expect(pangu.spaceText('型別是List<String>的容器')).toBe('型別是 List<String> 的容器');
    expect(pangu.spaceText('把文字包在<span>裡面')).toBe('把文字包在 <span> 裡面');
    expect(pangu.spaceText('每個<li>代表一個列表項目')).toBe('每個 <li> 代表一個列表項目');
    expect(pangu.spaceText('用<table>排版是過時的做法')).toBe('用 <table> 排版是過時的做法');
    expect(pangu.spaceText('HTML的<head>放的是metadata')).toBe('HTML 的 <head> 放的是 metadata');
    expect(pangu.spaceText('<html>是整份文件的根元素')).toBe('<html> 是整份文件的根元素');
    expect(pangu.spaceText('這裡放<Spinner />元件')).toBe('這裡放 <Spinner /> 元件');

    // Generic type parameters read as tag mentions too
    expect(pangu.spaceText('回傳Promise<string>就好')).toBe('回傳 Promise<string> 就好');
    expect(pangu.spaceText('用Vec<u8>儲存位元組')).toBe('用 Vec<u8> 儲存位元組');
    expect(pangu.spaceText('先引入<iostream>標頭檔')).toBe('先引入 <iostream> 標頭檔');

    // A mention next to real markup: only the mention is spaced
    expect(pangu.spaceText('<p>用<code>標記程式碼</p>')).toBe('<p>用 <code> 標記程式碼</p>');
  });
});
