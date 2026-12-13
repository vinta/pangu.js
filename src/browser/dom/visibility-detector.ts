export class VisibilityDetector {
  // Answers repeat heavily within one spacing batch: every boundary re-checks
  // the same ancestor chain (p → body → html). Scoped to a batch via clearCache()
  // because page styles can change between batches
  private cache = new WeakMap<Element, boolean>();

  public clearCache() {
    this.cache = new WeakMap();
  }

  public isElementVisuallyHidden(element: Element) {
    const style = getComputedStyle(element);

    if (style.display === 'none') {
      return true;
    }

    if (style.visibility === 'hidden') {
      return true;
    }

    if (parseFloat(style.opacity) === 0) {
      return true;
    }

    // Check clip: rect patterns (screen reader only content)
    // Common patterns: rect(1px, 1px, 1px, 1px) or rect(0, 0, 0, 0)
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- legacy screen-reader-only CSS still uses clip
    const clip = style.clip;
    if (clip && (clip.includes('rect(1px, 1px, 1px, 1px)') || clip.includes('rect(0px, 0px, 0px, 0px)') || clip.includes('rect(0, 0, 0, 0)'))) {
      return true;
    }

    // Check height: 1px; width: 1px patterns (screen reader only content).
    // height/width are layout-dependent, so reading them forces a reflow on a
    // dirty tree — gate them behind the style-only overflow/position checks
    if (style.overflow === 'hidden' && style.position === 'absolute') {
      const height = parseInt(style.height, 10);
      const width = parseInt(style.width, 10);

      if (height === 1 && width === 1) {
        return true;
      }
    }

    return false;
  }

  public shouldSkipSpacingAfterNode(node: Node) {
    let element = node instanceof Element ? node : node.parentElement;
    while (element) {
      if (this.isElementVisuallyHiddenCached(element)) {
        return true;
      }
      element = element.parentElement;
    }
    return false;
  }

  public shouldSkipSpacingBeforeNode(node: Node) {
    // Stop at the first previous sibling, even when it is a comment.
    while (!node.previousSibling && node.parentElement) {
      node = node.parentElement;
    }

    const previous = node.previousSibling;
    if (previous instanceof Element) {
      return this.isElementVisuallyHiddenCached(previous);
    }
    return previous instanceof Text && previous.parentElement !== null && this.isElementVisuallyHiddenCached(previous.parentElement);
  }

  private isElementVisuallyHiddenCached(element: Element) {
    const cached = this.cache.get(element);
    if (cached !== undefined) {
      return cached;
    }
    const hidden = this.isElementVisuallyHidden(element);
    this.cache.set(element, hidden);
    return hidden;
  }
}
