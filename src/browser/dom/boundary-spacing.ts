import { ANY_CJK, pangu } from '../../shared/index.js';
import type { ColonQuote } from './colon-quote.js';

const QUOTE = /["\u201c\u201d]/;

// Where the space goes at the boundary between two adjacent content nodes
export type BoundarySpacingDecision = 'none' | 'prepend-next' | 'append-current' | 'insert-element' | 'space-before-current-quote';

// What a single text node needs before its boundaries are considered
export type TextNodeSpacingDecision = 'none' | 'prepend-space' | 'apply-text-spacing';

export interface BoundarySpacingContext {
  // The last three characters, or a whole ASCII word ending in + or -, so a sliced word cannot look like a listed suffix
  currentTail: string;
  nextFirst: string;
  currentEndsWithSpace: boolean;
  nextStartsWithSpace: boolean;
  whitespaceBetween: boolean;
  // Collectable text sits between the nodes, so they are not adjacent and no
  // boundary exists (e.g. an unqueued sibling between two separately mutated
  // nodes). Content the engine never collects (ignored tags like <textarea>) does
  // not count, so spacing across those islands is preserved
  contentBetween: boolean;
  spaceLikeBetween: boolean;
  blockEdgeBetween: boolean;
  currentBoundaryIsSpaceSensitive: boolean;
  nextBoundaryIsIgnored: boolean;
  nextBoundaryIsSpaceSensitive: boolean;
  // These facts read computed styles, so they are supplied lazily and only
  // consulted for boundaries that survive the cheap checks
  precedingNodeHidden: () => boolean;
  currentNodeHidden: () => boolean;
  nextNodeHidden: () => boolean;
  inGridOrFlexContainer: () => boolean;
  // A code element on one side has its own margin on the side facing the text node on the other side
  codeElementMarginBetween: () => boolean;
  colonQuote?: ColonQuote | null;
}

export interface TextNodeSpacingContext {
  text: string;
  previousElementLastChar: string | null;
}

export function decideBoundarySpacing(boundarySpacingContext: BoundarySpacingContext): BoundarySpacingDecision {
  const decision = decideBoundarySpacingAction(boundarySpacingContext);
  const colonQuote = boundarySpacingContext.colonQuote;
  if (decision !== 'none' && colonQuote?.reading === 'opening' && colonQuote.insideCurrent) {
    return 'space-before-current-quote';
  }
  return decision;
}

function decideBoundarySpacingAction(boundarySpacingContext: BoundarySpacingContext): BoundarySpacingDecision {
  if (boundarySpacingContext.currentEndsWithSpace || boundarySpacingContext.nextStartsWithSpace || boundarySpacingContext.whitespaceBetween || boundarySpacingContext.spaceLikeBetween) {
    return 'none';
  }

  if (boundarySpacingContext.contentBetween) {
    return 'none';
  }

  const colonQuote = boundarySpacingContext.colonQuote;
  let needsSpace: boolean;
  if (colonQuote?.reading === 'opening') {
    needsSpace = !colonQuote.spaced;
  } else if (colonQuote?.reading === 'closing' && !colonQuote.insideCurrent) {
    needsSpace = false;
  } else {
    needsSpace = needsBoundarySpace(boundarySpacingContext.currentTail, boundarySpacingContext.nextFirst);
  }
  if (!needsSpace) {
    return 'none';
  }

  if (boundarySpacingContext.blockEdgeBetween) {
    return 'none';
  }

  if (boundarySpacingContext.codeElementMarginBetween()) {
    return 'none';
  }

  if (!boundarySpacingContext.nextBoundaryIsSpaceSensitive) {
    if (boundarySpacingContext.nextBoundaryIsIgnored || boundarySpacingContext.precedingNodeHidden()) {
      return 'none';
    }
    return 'prepend-next';
  }

  if (!boundarySpacingContext.currentBoundaryIsSpaceSensitive) {
    if (boundarySpacingContext.currentNodeHidden() || boundarySpacingContext.nextNodeHidden()) {
      return 'none';
    }
    return 'append-current';
  }

  if (boundarySpacingContext.currentNodeHidden() || boundarySpacingContext.nextNodeHidden()) {
    return 'none';
  }

  // Skip <pangu> element insertion in Grid/Flexbox containers
  // because the element becomes a layout item and breaks the layout
  if (boundarySpacingContext.inGridOrFlexContainer()) {
    return 'none';
  }

  return 'insert-element';
}

export function decideTextNodeSpacing(textNodeSpacingContext: TextNodeSpacingContext): TextNodeSpacingDecision {
  if (!isStandaloneQuote(textNodeSpacingContext.text)) {
    return 'apply-text-spacing';
  }
  return textNodeSpacingContext.previousElementLastChar !== null && ANY_CJK.test(textNodeSpacingContext.previousElementLastChar) ? 'prepend-space' : 'none';
}

// spaceJunction is pure and a page repeats the same few junction windows at
// every boundary, so the spaced junctions are memoized. The cap only guards
// pathological pages with unbounded unique windows
const spacedJunctionCache = new Map<string, string>();
const SPACED_JUNCTION_CACHE_MAX = 4096;

function spaceJunction(currentTail: string, nextFirst: string) {
  const junction = `${currentTail}${nextFirst}`;
  const cached = spacedJunctionCache.get(junction);
  if (cached !== undefined) {
    return cached;
  }

  const spacedJunction = pangu.spaceText(junction);

  if (spacedJunctionCache.size >= SPACED_JUNCTION_CACHE_MAX) {
    spacedJunctionCache.clear();
  }
  spacedJunctionCache.set(junction, spacedJunction);
  return spacedJunction;
}

function needsBoundarySpace(currentTail: string, nextFirst: string) {
  // Only a space right at the junction counts: a space that spaceText puts
  // anywhere else belongs inside the tail, not at the boundary
  return spaceJunction(currentTail, nextFirst).endsWith(` ${nextFirst}`) && !isQuoteNextToCjk(currentTail.slice(-1), nextFirst);
}

// The junction reading can put a second space inside the tail itself: CJK| + CJK reads CJK | CJK, because pipe reading needs both sides of the pipe in view. Returns the tail with its interior
// spaces written in, or null when the tail already reads right. Only meaningful when the boundary decision is a spacing action; on 'none' the tail must stay untouched
export function respaceCurrentTail(currentTail: string, nextFirst: string) {
  const spacedJunction = spaceJunction(currentTail, nextFirst);
  if (!spacedJunction.endsWith(` ${nextFirst}`)) {
    return null;
  }
  const spacedTail = spacedJunction.slice(0, -2);
  return spacedTail === currentTail ? null : spacedTail;
}

function isQuoteNextToCjk(currentLast: string, nextFirst: string) {
  return (QUOTE.test(currentLast) && ANY_CJK.test(nextFirst)) || (ANY_CJK.test(currentLast) && /["\u201d]/.test(nextFirst));
}

function isStandaloneQuote(text: string) {
  return text.length === 1 && QUOTE.test(text);
}
