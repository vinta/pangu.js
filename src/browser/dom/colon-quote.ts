import { AN, CJK } from '../../shared/index.js';
import { DomWalker } from './dom-walker.js';

export interface ColonQuote {
  reading: 'opening' | 'closing';
  // The colon and the quote are in the current text node; otherwise the boundary is between them
  insideCurrent: boolean;
  // A space already separates the colon and the quote in the current text node
  spaced: boolean;
}

const COLON_QUOTE_AT_END = new RegExp(`[${CJK}]: ?(["'])$`);
const COLON_AT_END = new RegExp(`[${CJK}]:$`);
const WORD_CHARACTER = new RegExp(`[${CJK}${AN}]`);
const APOSTROPHE = /[A-Za-z]/;
const BLOCK_SEPARATOR = '\u0000';

interface BlockText {
  text: string;
  offsets: Map<Text, number>;
}

// Reads the quotation across the content nodes of one block, which text spacing cannot see
export function readColonQuote(current: Text | Element, next: Text | Element): ColonQuote | null {
  if (!(current instanceof Text)) {
    return null;
  }

  let quoteNode: Text;
  let offset: number;
  let insideCurrent: boolean;
  if (COLON_QUOTE_AT_END.test(current.data)) {
    quoteNode = current;
    offset = current.data.length - 1;
    insideCurrent = true;
  } else if (COLON_AT_END.test(current.data) && next instanceof Text && /^["']/.test(next.data)) {
    quoteNode = next;
    offset = 0;
    insideCurrent = false;
  } else {
    return null;
  }

  let root: Node = current;
  while (root.parentNode && root !== document.body && !DomWalker.blockTags.test(root.nodeName)) {
    root = root.parentNode;
  }
  if (!root.contains(next)) {
    return null;
  }

  const block = collectBlockText(root);
  const start = block.offsets.get(quoteNode);
  if (start === undefined) {
    return null;
  }
  const text = block.text;
  const index = start + offset;
  const quote = text[index];
  if (quote !== '"' && quote !== "'") {
    return null;
  }

  let begin = text.lastIndexOf(BLOCK_SEPARATOR, index) + 1;
  let end = text.indexOf(BLOCK_SEPARATOR, index);
  if (end === -1) {
    end = text.length;
  }
  if (quote === "'") {
    begin = Math.max(begin, text.lastIndexOf('\n', index) + 1);
    const lineEnd = text.indexOf('\n', index);
    if (lineEnd !== -1) {
      end = Math.min(end, lineEnd);
    }
  }
  const spaced = insideCurrent && current.data.slice(-2, -1) === ' ';

  let open = -1;
  for (let i = begin; i < end; i++) {
    if (text[i] !== quote) {
      continue;
    }
    if (i !== index && quote === "'" && isApostrophe(text, i)) {
      continue;
    }
    if (open === -1) {
      // A single quote right after a letter or digit is an apostrophe or a prime, not an opening quote
      if (quote === "'" && i !== index && /^[A-Za-z0-9]$/.test(text[i - 1] ?? '')) {
        continue;
      }
      open = i;
    } else {
      if (i === index) {
        return { reading: 'closing', insideCurrent, spaced };
      }
      if (open === index) {
        const following = text[index + 1] ?? '';
        if (i === index + 1 || !following || /\s/.test(following)) {
          return null;
        }
        if (quote === "'" && !WORD_CHARACTER.test(following)) {
          return null;
        }
        return { reading: 'opening', insideCurrent, spaced };
      }
      open = -1;
    }
  }
  return null;
}

function isApostrophe(text: string, index: number) {
  const before = text[index - 1] ?? '';
  const after = text[index + 1] ?? '';
  if (APOSTROPHE.test(before) && APOSTROPHE.test(after)) {
    return true;
  }
  return after === 's' && !APOSTROPHE.test(text[index + 2] ?? '') && WORD_CHARACTER.test(before);
}

function collectBlockText(root: Node): BlockText {
  let text = '';
  const offsets = new Map<Text, number>();
  const visit = (node: Node) => {
    if (node instanceof Text) {
      offsets.set(node, text.length);
      text += node.data;
      return;
    }
    let separator = '';
    if (node instanceof Element) {
      if (DomWalker.isIgnoredElement(node)) {
        if (DomWalker.isCodeElement(node)) {
          text += 'A';
        }
        return;
      }
      if (node !== root) {
        if (node.nodeName === 'BR') {
          separator = '\n';
        } else if (DomWalker.blockTags.test(node.nodeName) || /^(hr|pre)$/i.test(node.nodeName)) {
          separator = BLOCK_SEPARATOR;
        }
      }
    }
    text += separator;
    for (let child = node.firstChild; child; child = child.nextSibling) {
      visit(child);
    }
    text += separator;
  };
  visit(root);
  return { text, offsets };
}
