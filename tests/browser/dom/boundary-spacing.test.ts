import { describe, expect, it } from 'vitest';
import type { BoundarySpacingContext, BoundarySpacingDecision, TextNodeSpacingContext, TextNodeSpacingDecision } from '../../../src/browser/dom/boundary-spacing';
import { decideBoundarySpacing, decideTextNodeSpacing, respaceCurrentTail, spaceColonBeforeQuoteAtEnd, startsWithQuotation } from '../../../src/browser/dom/boundary-spacing';

// A boundary that the spacing engine wants a space at, with every veto turned off
const boundarySpacingContext: BoundarySpacingContext = {
  currentTail: '中',
  nextFirst: 'a',
  nextStartsWithQuotation: false,
  currentEndsWithSpace: false,
  nextStartsWithSpace: false,
  whitespaceBetween: false,
  contentBetween: false,
  spaceLikeBetween: false,
  blockEdgeBetween: false,
  currentBoundaryIsSpaceSensitive: false,
  nextBoundaryIsIgnored: false,
  nextBoundaryIsSpaceSensitive: false,
  precedingNodeHidden: () => false,
  currentNodeHidden: () => false,
  nextNodeHidden: () => false,
  inGridOrFlexContainer: () => false,
  codeElementMarginBetween: () => false,
};

// A layout-dependent fact that the decision must not need on this path
function neverConsulted(name: string) {
  return () => {
    throw new Error(`${name} must not be consulted`);
  };
}

// The next boundary is space-sensitive, so the space goes onto the current text node
const appendCurrentBoundary: Partial<BoundarySpacingContext> = { nextBoundaryIsSpaceSensitive: true };

// Neither text node may be modified, so the space needs a <pangu> element
const insertElementBoundary: Partial<BoundarySpacingContext> = { nextBoundaryIsSpaceSensitive: true, currentBoundaryIsSpaceSensitive: true };

const textNode: TextNodeSpacingContext = {
  text: '中文abc',
  previousElementLastChar: null,
};

interface BoundaryCase {
  name: string;
  context: Partial<BoundarySpacingContext>;
  decision: BoundarySpacingDecision;
}

interface TextNodeCase {
  name: string;
  context: Partial<TextNodeSpacingContext>;
  decision: TextNodeSpacingDecision;
}

function boundaryContext(overrides: Partial<BoundarySpacingContext>) {
  return { ...boundarySpacingContext, ...overrides };
}

function textNodeContext(overrides: Partial<TextNodeSpacingContext>) {
  return { ...textNode, ...overrides };
}

describe('decideBoundarySpacing()', () => {
  const decisionCases: BoundaryCase[] = [
    { name: 'prepends to the next text node when neither boundary is space-sensitive', context: {}, decision: 'prepend-next' },
    { name: 'appends to the current text node when only the next boundary is space-sensitive', context: appendCurrentBoundary, decision: 'append-current' },
    { name: 'inserts an element when both boundaries are space-sensitive', context: insertElementBoundary, decision: 'insert-element' },
    { name: 'does nothing when collectable text sits between the nodes', context: { contentBetween: true }, decision: 'none' },
    { name: 'does nothing when collectable text sits between space-sensitive nodes', context: { ...insertElementBoundary, contentBetween: true }, decision: 'none' },
    { name: 'does nothing when a block edge sits between the nodes', context: { blockEdgeBetween: true }, decision: 'none' },
    { name: 'does nothing when the next boundary is ignored', context: { nextBoundaryIsIgnored: true }, decision: 'none' },
    { name: 'does nothing when a code element margin sits between the nodes', context: { ...appendCurrentBoundary, codeElementMarginBetween: () => true }, decision: 'none' },
  ];

  it.each(decisionCases)('$name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });

  const existingSpaceCases: BoundaryCase[] = [
    { name: 'the current text node already ends with a space', context: { currentEndsWithSpace: true }, decision: 'none' },
    { name: 'the next text node already starts with a space', context: { nextStartsWithSpace: true }, decision: 'none' },
    { name: 'whitespace sits between the two text nodes', context: { whitespaceBetween: true }, decision: 'none' },
    { name: 'a space-like element sits between the two text nodes', context: { spaceLikeBetween: true }, decision: 'none' },
  ];

  it.each(existingSpaceCases)('does nothing when $name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });

  const probeCases: BoundaryCase[] = [
    { name: 'CJK then half-width', context: { currentTail: '中', nextFirst: 'a' }, decision: 'prepend-next' },
    { name: 'half-width then CJK', context: { currentTail: 'a', nextFirst: '中' }, decision: 'prepend-next' },
    { name: 'kana then half-width', context: { currentTail: 'の', nextFirst: 'a' }, decision: 'prepend-next' },
    { name: 'CJK before an opening curly quote', context: { currentTail: '期評等', nextFirst: '“' }, decision: 'prepend-next' },
    { name: 'CJK then CJK', context: { currentTail: '中', nextFirst: '文' }, decision: 'none' },
    { name: 'half-width then half-width', context: { currentTail: 'a', nextFirst: 'b' }, decision: 'none' },
    // Hangul is outside the CJK class of shared, so the probe reports no spacing
    { name: 'hangul then half-width', context: { currentTail: '한', nextFirst: 'a' }, decision: 'none' },
    // AN_COLON_CJK needs the alphanumeric character before the colon, so the
    // decision flips with the tail context
    { name: 'colon with alphanumeric context then CJK', context: { currentTail: 'g:', nextFirst: '低' }, decision: 'prepend-next' },
    { name: 'colon without context then CJK', context: { currentTail: ':', nextFirst: '低' }, decision: 'none' },
    { name: 'a colon before a quotation', context: { currentTail: '表示:', nextFirst: '"', nextStartsWithQuotation: true }, decision: 'prepend-next' },
    { name: 'a colon before a closing quote', context: { currentTail: '姓名:', nextFirst: '"' }, decision: 'none' },
    { name: 'a spaced opening single quote then CJK', context: { currentTail: ": '", nextFirst: '他' }, decision: 'none' },
    // The probe spaces inside the tail here (中 g), never at the junction
    { name: 'a space that belongs inside the tail', context: { currentTail: '中g', nextFirst: 'x' }, decision: 'none' },

    // FIXME: Reverted with the flush-boundary spacing feature; needs the nextHead context field back. Re-enable with the feature
    // The junction alone has no CJK, but nextHead reaches the 十 inside the brackets, so AN_LEFT_BRACKET gets its context (the Google Calendar case)
    // { name: 'a CJK just past the junction window', context: { currentTail: 'g 1', nextFirst: '(', nextHead: '(十九)' }, decision: 'prepend-next' },
    // { name: 'no CJK anywhere near the junction', context: { currentTail: 'g 1', nextFirst: '(', nextHead: '(999' }, decision: 'none' },
  ];

  it.each(probeCases)('probes the spacing engine with $name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });

  const quoteCases: BoundaryCase[] = [
    { name: 'a straight quote before CJK', context: { currentTail: '"', nextFirst: '中' }, decision: 'none' },
    { name: 'CJK before a straight quote', context: { currentTail: '中', nextFirst: '"' }, decision: 'none' },
    { name: 'a curly quote before CJK', context: { currentTail: '“', nextFirst: '中' }, decision: 'none' },
    { name: 'CJK before a curly quote', context: { currentTail: '中', nextFirst: '”' }, decision: 'none' },
    { name: 'kana before a straight quote', context: { currentTail: 'の', nextFirst: '"' }, decision: 'none' },
    { name: 'a straight quote before kana', context: { currentTail: '"', nextFirst: 'の' }, decision: 'none' },
    { name: 'a quote at the tail end before CJK', context: { currentTail: '文"', nextFirst: '中' }, decision: 'none' }, // The veto reads the last character of the tail, not the whole tail
  ];

  it.each(quoteCases)('skips spacing for $name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });

  const visibilityCases: BoundaryCase[] = [
    { name: 'a hidden preceding node vetoes prepend-next', context: { precedingNodeHidden: () => true }, decision: 'none' },
    { name: 'a hidden current node vetoes append-current', context: { ...appendCurrentBoundary, currentNodeHidden: () => true }, decision: 'none' },
    { name: 'a hidden next node vetoes append-current', context: { ...appendCurrentBoundary, nextNodeHidden: () => true }, decision: 'none' },
    { name: 'a hidden current node vetoes insert-element', context: { ...insertElementBoundary, currentNodeHidden: () => true }, decision: 'none' },
    { name: 'a hidden next node vetoes insert-element', context: { ...insertElementBoundary, nextNodeHidden: () => true }, decision: 'none' },
    { name: 'a hidden current node leaves prepend-next alone', context: { currentNodeHidden: () => true }, decision: 'prepend-next' },
    { name: 'a hidden preceding node leaves append-current alone', context: { ...appendCurrentBoundary, precedingNodeHidden: () => true }, decision: 'append-current' },
    { name: 'a hidden preceding node leaves insert-element alone', context: { ...insertElementBoundary, precedingNodeHidden: () => true }, decision: 'insert-element' },
  ];

  it.each(visibilityCases)('$name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });

  const insertElementCases: BoundaryCase[] = [
    { name: 'a Grid/Flexbox container downgrades insert-element', context: { ...insertElementBoundary, inGridOrFlexContainer: () => true }, decision: 'none' },
    { name: 'a Grid/Flexbox container leaves prepend-next alone', context: { inGridOrFlexContainer: () => true }, decision: 'prepend-next' },
    { name: 'a Grid/Flexbox container leaves append-current alone', context: { ...appendCurrentBoundary, inGridOrFlexContainer: () => true }, decision: 'append-current' },
  ];

  it.each(insertElementCases)('$name', ({ context, decision }) => {
    expect(decideBoundarySpacing(boundaryContext(context))).toBe(decision);
  });
});

describe('respaceCurrentTail()', () => {
  it('writes the interior space of a split pipe junction back into the tail', () => {
    expect(respaceCurrentTail('蒸馏|', '训')).toBe('蒸馏 |');
  });

  it('returns null when the junction space is the only space', () => {
    expect(respaceCurrentTail('中', 'a')).toBeNull();
  });

  it('returns null when the junction reading adds no space at the junction', () => {
    expect(respaceCurrentTail('中', '文')).toBeNull();
  });
});

describe('decideTextNodeSpacing()', () => {
  const standaloneQuoteCases: TextNodeCase[] = [
    { name: 'a straight quote after CJK', context: { text: '"', previousElementLastChar: '中' }, decision: 'prepend-space' },
    { name: 'a left curly quote after CJK', context: { text: '“', previousElementLastChar: '中' }, decision: 'prepend-space' },
    { name: 'a right curly quote after CJK', context: { text: '”', previousElementLastChar: '中' }, decision: 'prepend-space' },
    { name: 'a straight quote after kana', context: { text: '"', previousElementLastChar: 'の' }, decision: 'prepend-space' },
  ];

  it.each(standaloneQuoteCases)('prepends a space to $name', ({ context, decision }) => {
    expect(decideTextNodeSpacing(textNodeContext(context))).toBe(decision);
  });

  const quoteSkipCases: TextNodeCase[] = [
    { name: 'the previous element ends with half-width', context: { text: '"', previousElementLastChar: 'a' }, decision: 'none' },
    { name: 'there is no previous element', context: { text: '"', previousElementLastChar: null }, decision: 'none' },
  ];

  it.each(quoteSkipCases)('leaves a standalone quote alone when $name', ({ context, decision }) => {
    expect(decideTextNodeSpacing(textNodeContext(context))).toBe(decision);
  });

  const textSpacingCases: TextNodeCase[] = [
    { name: 'more than one character', context: { text: '""', previousElementLastChar: '中' }, decision: 'apply-text-spacing' },
    { name: 'a single character that is not a quote', context: { text: 'a', previousElementLastChar: '中' }, decision: 'apply-text-spacing' },
  ];

  it.each(textSpacingCases)('applies text spacing to a text node of $name', ({ context, decision }) => {
    expect(decideTextNodeSpacing(textNodeContext(context))).toBe(decision);
  });

  it('treats a leading space as part of the text node', () => {
    expect(decideTextNodeSpacing(textNodeContext({ text: ' "', previousElementLastChar: '中' }))).toBe('apply-text-spacing');
  });
});

describe('layout-dependent facts are consulted lazily', () => {
  const layoutFactsUnavailable: Partial<BoundarySpacingContext> = {
    precedingNodeHidden: neverConsulted('precedingNodeHidden'),
    currentNodeHidden: neverConsulted('currentNodeHidden'),
    nextNodeHidden: neverConsulted('nextNodeHidden'),
    inGridOrFlexContainer: neverConsulted('inGridOrFlexContainer'),
  };

  it('consults no layout fact when the text nodes are already spaced', () => {
    expect(decideBoundarySpacing(boundaryContext({ ...layoutFactsUnavailable, currentEndsWithSpace: true }))).toBe('none');
  });

  it('consults no layout fact when the probe reports no spacing', () => {
    expect(decideBoundarySpacing(boundaryContext({ ...layoutFactsUnavailable, currentTail: '中', nextFirst: '文' }))).toBe('none');
  });

  it('consults no layout fact when a block edge sits between the nodes', () => {
    expect(decideBoundarySpacing(boundaryContext({ ...layoutFactsUnavailable, blockEdgeBetween: true }))).toBe('none');
  });

  it('leaves the code element margin unconsulted when a block edge sits between the nodes', () => {
    expect(decideBoundarySpacing(boundaryContext({ blockEdgeBetween: true, codeElementMarginBetween: neverConsulted('codeElementMarginBetween') }))).toBe('none');
  });

  it('leaves hidden-node and grid/flex unconsulted on the prepend-next path', () => {
    const context = boundaryContext({
      currentNodeHidden: neverConsulted('currentNodeHidden'),
      nextNodeHidden: neverConsulted('nextNodeHidden'),
      inGridOrFlexContainer: neverConsulted('inGridOrFlexContainer'),
    });
    expect(decideBoundarySpacing(context)).toBe('prepend-next');
  });

  it('leaves preceding-node and grid/flex unconsulted on the append-current path', () => {
    const context = boundaryContext({ ...appendCurrentBoundary, precedingNodeHidden: neverConsulted('precedingNodeHidden'), inGridOrFlexContainer: neverConsulted('inGridOrFlexContainer') });
    expect(decideBoundarySpacing(context)).toBe('append-current');
  });
});

describe('startsWithQuotation()', () => {
  it('reads a double quote as opening only when another one follows', () => {
    expect(startsWithQuotation('"星艦已準備好發射，正在等待FAA核准"')).toBe(true);
    expect(startsWithQuotation('"')).toBe(false);
  });

  it('reads a single quote as opening only before CJK, a letter, or a digit', () => {
    expect(startsWithQuotation("'他未出生便已经消失'")).toBe(true);
    expect(startsWithQuotation("',")).toBe(false);
  });
});

describe('spaceColonBeforeQuoteAtEnd()', () => {
  it('spaces a colon after CJK from the quote that ends the text', () => {
    expect(spaceColonBeforeQuoteAtEnd('我覺得以維基百科:"')).toBe('我覺得以維基百科: "');
    expect(spaceColonBeforeQuoteAtEnd("内容写她爸时:'")).toBe("内容写她爸时: '");
  });

  it('leaves a spaced colon and a quote earlier in the text alone', () => {
    expect(spaceColonBeforeQuoteAtEnd('我覺得以維基百科: "')).toBe('我覺得以維基百科: "');
    expect(spaceColonBeforeQuoteAtEnd('請更正:"淞滬會戰')).toBe('請更正:"淞滬會戰');
  });
});
