export class DomWalker {
  public static readonly ignoredClass = 'no-pangu-spacing';
  // rt/rp hold ruby annotations; skipping them keeps boundary spacing on the ruby base text (#353).
  public static readonly ignoredTags = /^(code|kbd|pre|samp|tt|script|style|textarea|iframe|input|rt|rp)$/i;

  public static readonly blockTags = /^(div|p|h1|h2|h3|h4|h5|h6)$/i;

  // <i> is in both lists: an <i> between two text nodes holds no text and separates them, while an <i> around a text node keeps the space outside,
  // because an icon drawn from its text is an inline-block that drops a space inside it. See ADR 0034
  public static readonly spaceLikeTags = /^(br|hr|i|img|pangu)$/i;
  public static readonly spaceSensitiveTags = /^(a|code|del|i|kbd|pre|s|samp|strike|tt|u)$/i;

  public static readonly codeTags = /^(code|kbd|samp|tt)$/i;

  public static collectContentNodes(root: Node, reverse = false) {
    const nodes: (Text | Element)[] = [];

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- JS callers can pass a missing element
    if (!root || root instanceof DocumentFragment) {
      return nodes;
    }

    // A walker never returns its root, and a page can add a code element on its own
    if (root instanceof Element && this.isCodeElement(root)) {
      return [root];
    }

    // A walker never filters its root but rejects every ignored element below it, so checking the root's ancestors once spares the check on each text node
    if (this.isIgnoredNode(root)) {
      return nodes;
    }

    const walker = this.createContentWalker(root, false);

    while (walker.nextNode()) {
      const { currentNode } = walker;
      if (currentNode instanceof Text) {
        nodes.push(currentNode);
      } else if (currentNode instanceof Element) {
        nodes.push(currentNode);
        // A walker descends into the code element it just returned, so resume after its last descendant
        let lastDescendant: Node = currentNode;
        while (lastDescendant.lastChild) {
          lastDescendant = lastDescendant.lastChild;
        }
        walker.currentNode = lastDescendant;
      }
    }

    return reverse ? nodes.reverse() : nodes;
  }

  // The nearest node collectContentNodes() would return before or after the given one, across inline ancestors. The search stops at the closest block ancestor, since boundary spacing never crosses
  // a block edge, and at <body>, so a body text node never pairs with the title
  public static findAdjacentContentNode(contentNode: Text | Element, direction: 'previous' | 'next') {
    let root: Node = contentNode;
    while (root.parentNode && root !== document.body && !this.blockTags.test(root.nodeName)) {
      root = root.parentNode;
    }
    // Starting inside the tree, the walker can enter a code element's subtree, so each text node checks its own ancestors
    const walker = this.createContentWalker(root, true);
    walker.currentNode = contentNode;
    const adjacentNode = direction === 'previous' ? walker.previousNode() : walker.nextNode();
    return adjacentNode instanceof Text || adjacentNode instanceof Element ? adjacentNode : null;
  }

  // The highest ancestor that starts (edge 'first') or ends (edge 'last') with the
  // given content node. Stops ON a space-sensitive element, so the returned boundary
  // node can be the <a> itself
  public static findBoundaryNode(contentNode: Node, edge: 'first' | 'last') {
    let node: Node = contentNode;
    while (node.parentNode && !this.spaceSensitiveTags.test(node.nodeName) && (edge === 'first' ? this.isFirstTextChild(node.parentNode, node) : this.isLastTextChild(node.parentNode, node))) {
      node = node.parentNode;
    }
    return node;
  }

  public static isFirstTextChild(parentNode: Node, targetNode: Node) {
    const { childNodes } = parentNode;

    // Check if targetNode is the first child node (excluding comments) that has textContent
    // Note: textContent includes text from all descendants, so element nodes can match too
    for (const childNode of childNodes) {
      if (childNode.nodeType !== Node.COMMENT_NODE && childNode.textContent) {
        return childNode === targetNode;
      }
    }
    return false;
  }

  public static isLastTextChild(parentNode: Node, targetNode: Node) {
    const { childNodes } = parentNode;

    // Check if targetNode is the last child node (excluding comments) that has textContent
    // Note: textContent includes text from all descendants, so element nodes can match too
    for (let i = childNodes.length - 1; i > -1; i--) {
      const childNode = childNodes[i]!;
      if (childNode.nodeType !== Node.COMMENT_NODE && childNode.textContent) {
        return childNode === targetNode;
      }
    }
    return false;
  }

  // Walks the non-whitespace text nodes under root that are not inside an ignored element, and the code elements. Without shouldCheckAncestors, the caller must check the root's ancestors and move
  // past each returned code element's subtree
  private static createContentWalker(root: Node, shouldCheckAncestors: boolean) {
    return document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) => {
        if (node instanceof Element) {
          if (!this.isIgnoredElement(node)) {
            return NodeFilter.FILTER_SKIP;
          }
          return this.isCodeElement(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }

        if (!node.nodeValue || !/\S/.test(node.nodeValue)) {
          return NodeFilter.FILTER_REJECT;
        }

        return shouldCheckAncestors && this.isIgnoredNode(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
  }

  // A <code>, <kbd>, <samp>, or <tt> element outside any other ignored element. Its text is never collected, but the element itself is, so boundary spacing can put a space outside it. See ADR 0037
  public static isCodeElement(element: Element) {
    return this.codeTags.test(element.nodeName) && /\S/.test(element.textContent) && !(element.parentNode && this.isIgnoredNode(element.parentNode));
  }

  public static isIgnoredNode(node: Node) {
    let currentNode: Node | null = node;
    while (currentNode) {
      if (currentNode instanceof Element && this.isIgnoredElement(currentNode)) {
        return true;
      }
      currentNode = currentNode.parentNode;
    }
    return false;
  }

  public static isIgnoredElement(element: Element) {
    return this.ignoredTags.test(element.nodeName) || this.isContentEditable(element) || element.classList.contains(this.ignoredClass);
  }

  private static isContentEditable(node: Node) {
    return node instanceof HTMLElement && (node.isContentEditable || node.getAttribute('g_editable') === 'true');
  }
}
