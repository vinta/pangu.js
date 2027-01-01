import { describe, expect, it } from 'vitest';
import { Pangu } from '../../dist/shared/index.js';

const pangu = new Pangu();

describe('spaceHtml()', () => {
  it('space the text between tags and keep the markup', () => {
    // prettier-ignore
    expect(pangu.spaceHtml('<div><p>當你凝視著bug，bug也凝視著你</p></div>'))
                     .toBe('<div><p>當你凝視著 bug，bug 也凝視著你</p></div>');

    // prettier-ignore
    expect(pangu.spaceHtml('<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">什么是JavaScript</h2>'))
                     .toBe('<a href="#什么是-javascript-语言">链接</a><h2 id="什么是-javascript-语言">什么是 JavaScript</h2>');

    // prettier-ignore
    expect(pangu.spaceHtml('<dc:title>JavaScript引擎</dc:title>'))
                     .toBe('<dc:title>JavaScript 引擎</dc:title>');

    // prettier-ignore
    expect(pangu.spaceHtml('<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">'))
                     .toBe('<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">');
  });

  it('space each piece of text on its own, never across a tag', () => {
    expect(pangu.spaceHtml('文字<br>換行')).toBe('文字<br>換行');
    expect(pangu.spaceHtml('文字<br/>換行')).toBe('文字<br/>換行');
    expect(pangu.spaceHtml('前面<mdn-button>測試123</mdn-button>後面')).toBe('前面<mdn-button>測試 123</mdn-button>後面');
    expect(pangu.spaceHtml('型別是List<String>的容器')).toBe('型別是 List<String>的容器');
  });

  it('keep comments, doctypes and CDATA sections as written', () => {
    expect(pangu.spaceHtml('<!DOCTYPE html><!-- 進擊的Java -->請問Jackey的鼻子有幾個？')).toBe('<!DOCTYPE html><!-- 進擊的Java -->請問 Jackey 的鼻子有幾個？');
    expect(pangu.spaceHtml('<?xml version="1.0" encoding="UTF-8"?><title>JavaScript引擎</title>')).toBe('<?xml version="1.0" encoding="UTF-8"?><title>JavaScript 引擎</title>');
    expect(pangu.spaceHtml('<svg><![CDATA[進擊的Java]]></svg>')).toBe('<svg><![CDATA[進擊的Java]]></svg>');
    // Tokenizer boundaries: the empty comments, the other comment closer and the other bogus comments
    expect(pangu.spaceHtml('<!-->進擊的Java')).toBe('<!-->進擊的 Java');
    expect(pangu.spaceHtml('<!--->進擊的Java')).toBe('<!--->進擊的 Java');
    expect(pangu.spaceHtml('<!--進擊的Java--!>進擊的Java')).toBe('<!--進擊的Java--!>進擊的 Java');
    expect(pangu.spaceHtml('</ 進擊的Java></>進擊的Java')).toBe('</ 進擊的Java></>進擊的 Java');
  });

  it('keep scripts and styles as written', () => {
    // Issue https://github.com/vinta/pangu.js/issues/368
    // prettier-ignore
    expect(pangu.spaceHtml('<style>:host(:not([aria-label="了解GitHub"]))</style><p>了解GitHub</p>'))
                     .toBe('<style>:host(:not([aria-label="了解GitHub"]))</style><p>了解 GitHub</p>');

    // prettier-ignore
    expect(pangu.spaceHtml("<SCRIPT>new RegExp('(?:^|; )中文abc')</SCRIPT ><p>中文abc</p>"))
                     .toBe("<SCRIPT>new RegExp('(?:^|; )中文abc')</SCRIPT ><p>中文 abc</p>");

    // Tokenizer boundary: inside <!-- -->, a nested <script> makes the next </script> part of the code
    // prettier-ignore
    expect(pangu.spaceHtml('<script><!--\ndocument.write("<script></script>中文abc")\n--></script><p>中文abc</p>'))
                     .toBe('<script><!--\ndocument.write("<script></script>中文abc")\n--></script><p>中文 abc</p>');
  });

  it('keep the content of the elements that spacePage() never writes inside', () => {
    expect(pangu.spaceHtml('<textarea>中文abc漢字5566</textarea>')).toBe('<textarea>中文abc漢字5566</textarea>');
    expect(pangu.spaceHtml('<pre><div>請問Jackey的鼻子有幾個？</div></pre>請問Jackey')).toBe('<pre><div>請問Jackey的鼻子有幾個？</div></pre>請問 Jackey');
    expect(pangu.spaceHtml('<code><span>中文abc</span></code><kbd>中文abc</kbd><samp>中文abc</samp><tt>中文abc</tt>中文abc')).toBe(
      '<code><span>中文abc</span></code><kbd>中文abc</kbd><samp>中文abc</samp><tt>中文abc</tt>中文 abc',
    );
    expect(pangu.spaceHtml('<div class="note no-pangu-spacing"><div>中文abc</div>漢字123</div>漢字123')).toBe('<div class="note no-pangu-spacing"><div>中文abc</div>漢字123</div>漢字 123');
    expect(pangu.spaceHtml('<div contenteditable="true">中文abc</div><div contenteditable="false">中文abc</div>')).toBe(
      '<div contenteditable="true">中文abc</div><div contenteditable="false">中文 abc</div>',
    );
    expect(pangu.spaceHtml('<div contenteditable="inherit">JavaScript引擎</div>')).toBe('<div contenteditable="inherit">JavaScript 引擎</div>');
    expect(pangu.spaceHtml('<div contenteditable>JavaScript引擎</div>')).toBe('<div contenteditable>JavaScript引擎</div>');
    expect(pangu.spaceHtml('<div contenteditable="PLAINTEXT-ONLY">JavaScript引擎</div>')).toBe('<div contenteditable="PLAINTEXT-ONLY">JavaScript引擎</div>');
    expect(pangu.spaceHtml('<div g_editable="true">JavaScript引擎</div>')).toBe('<div g_editable="true">JavaScript引擎</div>');
    // The end tags of <rt> and <rp> are optional
    expect(pangu.spaceHtml('<ruby>漢<rp>(<rt>han漢<rp>)</ruby>中文abc')).toBe('<ruby>漢<rp>(<rt>han漢<rp>)</ruby>中文 abc');
    // A title holds text only, so what looks like a tag in it is spaced as a tag mention
    expect(pangu.spaceHtml('<title>在這裡插入一個<div>標籤</title>')).toBe('<title>在這裡插入一個 <div> 標籤</title>');
  });

  it('space only the quoted values of the text attributes', () => {
    // prettier-ignore
    expect(pangu.spaceHtml('<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript引擎">JavaScript引擎</a>'))
                     .toBe('<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript 引擎">JavaScript 引擎</a>');

    // prettier-ignore
    expect(pangu.spaceHtml('<ul aria-labelledby="_R_icqn76H1_" ARIA-LABEL=\'了解GitHub submenu\' data-title="了解GitHub">'))
                     .toBe('<ul aria-labelledby="_R_icqn76H1_" ARIA-LABEL=\'了解 GitHub submenu\' data-title="了解GitHub">');

    expect(pangu.spaceHtml('<img src="測試123.jpg" alt = "測試123">')).toBe('<img src="測試123.jpg" alt = "測試 123">');
    expect(pangu.spaceHtml('<input value="測試123" placeholder="測試123" aria-description="測試123">')).toBe('<input value="測試123" placeholder="測試 123" aria-description="測試 123">');
    expect(pangu.spaceHtml('<a title=JavaScript引擎>連結</a>')).toBe('<a title=JavaScript引擎>連結</a>');
    expect(pangu.spaceHtml('<textarea placeholder="測試123">測試123</textarea>')).toBe('<textarea placeholder="測試 123">測試123</textarea>');
  });

  it('start a quoted value only right after =', () => {
    // A stray quote, as seen on ithome.com.tw
    // prettier-ignore
    expect(pangu.spaceHtml('<a href="https://www.ithome.com.tw/"">看JavaScript</a><p>看JavaScript</p>'))
                     .toBe('<a href="https://www.ithome.com.tw/"">看 JavaScript</a><p>看 JavaScript</p>');

    // prettier-ignore
    expect(pangu.spaceHtml('<div title=\'1>0的A\' id="測試123">測試123</div>'))
                     .toBe('<div title=\'1>0 的 A\' id="測試123">測試 123</div>');
  });

  it('keep character references whole and space the characters they stand for', () => {
    // Issue https://github.com/vinta/pangu.js/issues/368
    expect(pangu.spaceHtml('影讯&amp;购票')).toBe('影讯 &amp; 购票');
    expect(pangu.spaceHtml('<a title="影讯&amp;购票">影讯&购票</a>')).toBe('<a title="影讯 &amp; 购票">影讯 & 购票</a>');
    expect(pangu.spaceHtml('Ready Card&nbsp;每月自動扣款&nbsp;USD 100，3% 現金回饋')).toBe('Ready Card&nbsp;每月自動扣款&nbsp;USD 100，3% 現金回饋');
    expect(pangu.spaceHtml('&lt;div&gt;中文abc漢字5566&lt;/div&gt;')).toBe('&lt;div&gt;中文 abc 漢字 5566&lt;/div&gt;');
    // Reference syntax boundaries: decimal, hexadecimal, a missing semicolon and a name that is not read
    expect(pangu.spaceHtml('&#20013;abc')).toBe('&#20013; abc');
    expect(pangu.spaceHtml('abc&#x4E2D;')).toBe('abc &#x4E2D;');
    expect(pangu.spaceHtml('中&nbsp中')).toBe('中&nbsp中');
    expect(pangu.spaceHtml('中&eacute中')).toBe('中&eacute中');
    expect(pangu.spaceHtml('中&hearts;abc中')).toBe('中&hearts;abc 中');
    expect(pangu.spaceHtml('中&#32;abc')).toBe('中&#32;abc');
    expect(pangu.spaceHtml('陳上進&middot;Vinta')).toBe('陳上進&middot;Vinta');
    expect(pangu.spaceHtml('陳上進·Vinta&amp;')).toBe('陳上進・Vinta&amp;');
  });

  it('keep a < that opens nothing as text', () => {
    expect(pangu.spaceHtml('<p>得到一個A<1的結果</p>')).toBe('<p>得到一個 A<1 的結果</p>');
    // Spacing may strip the spaces inside < >, which would turn this text into a tag
    expect(pangu.spaceHtml('<p>陳上進< Vinta >陳上進</p>')).toBe('<p>陳上進< Vinta >陳上進</p>');
  });

  it('leave the rest of an unclosed construct as written', () => {
    expect(pangu.spaceHtml('看JavaScript<a href="看JavaScript>看JavaScript</a>')).toBe('看 JavaScript<a href="看JavaScript>看JavaScript</a>');
    expect(pangu.spaceHtml('看JavaScript<a title="看JavaScript"')).toBe('看 JavaScript<a title="看JavaScript"');
    expect(pangu.spaceHtml('看JavaScript<!-- 看JavaScript')).toBe('看 JavaScript<!-- 看JavaScript');
    expect(pangu.spaceHtml('看JavaScript<script>看JavaScript')).toBe('看 JavaScript<script>看JavaScript');
    expect(pangu.spaceHtml('看JavaScript<title>看JavaScript')).toBe('看 JavaScript<title>看JavaScript');
  });

  it('honor a self-closing tag only in <svg> and <math>', () => {
    expect(pangu.spaceHtml('<svg><style/></svg>看JavaScript')).toBe('<svg><style/></svg>看 JavaScript');
    expect(pangu.spaceHtml('<svg/><style/>看JavaScript')).toBe('<svg/><style/>看JavaScript');
  });

  it('stay fast on unclosed constructs', () => {
    // Synthetic input: each shape is one tokenizer state repeated. The issue's tag took 1.2 seconds in spaceText()
    const attributes = '<a b="中'.repeat(20000);
    expect(pangu.spaceHtml(attributes)).toBe(attributes);
    const comments = '<!--中'.repeat(20000);
    expect(pangu.spaceHtml(comments)).toBe(comments);
    const scripts = '<script>中</scrip'.repeat(20000);
    expect(pangu.spaceHtml(scripts)).toBe(scripts);
    const lessThans = '<'.repeat(100000);
    expect(pangu.spaceHtml(lessThans)).toBe(lessThans);
  });

  it('space HTML once', () => {
    // prettier-ignore
    expect(pangu.spaceHtml(pangu.spaceHtml('<a title="影讯&amp;购票">當你凝視著bug，bug也凝視著你</a>')))
                                        .toBe('<a title="影讯 &amp; 购票">當你凝視著 bug，bug 也凝視著你</a>');
  });
});
