import { NAME_SUFFIX_AT_END, Pangu } from '../shared/index.js';
import { decideBoundarySpacing, decideTextNodeSpacing, respaceCurrentTail } from './dom/boundary-spacing.js';
import { DomWalker } from './dom/dom-walker.js';
import { VisibilityDetector } from './dom/visibility-detector.js';
import { TaskQueue, TaskScheduler, type TaskSchedulerConfig } from './scheduling/task-scheduler.js';
import { debounce, once, waitForVideosToLoad } from './scheduling/timing.js';

export interface AutoSpacePageConfig {
  pageDelayMs?: number;
  nodeDelayMs?: number;
  nodeMaxWaitMs?: number;
}

interface UnsettledTextNode {
  node: Text; // the spaced but unsettled text is in node.data
  unspaced: string;
}

export interface SettledTextNode extends UnsettledTextNode {
  settled: string;
}

export interface LateFix {
  node: Text;
  settled: string;
  data: string;
}

export class BrowserPangu extends Pangu {
  private static readonly trailingWhitespace = /\s$/;
  private static readonly leadingWhitespace = /^\s/;

  // A code element reads as one ANS letter at a boundary, whatever it holds: its own first character would bring a symbol reading, and a leading slash stays tight. See ADR 0037
  private static readonly codeElementJunctionText = 'A';

  // Pre-paint re-space stays bounded: subtrees with more content nodes than this fall back to the queue
  private static readonly maxSyncContentNodes = 256;

  private autoSpacePageObserver: MutationObserver | null = null;

  // Last data we wrote per text node: distinguishes pangu's own mutation records
  // (data still equals the entry, drop them) from page re-renders of spaced content
  // (data differs, re-space before the next paint)
  private lastWrittenData = new WeakMap<Text, string>();

  // Text nodes a late fix wrote. While such a node still holds what pangu last wrote, the rules leave its text alone and only pair its boundaries
  private lateFixedTextNodes = new WeakSet<Text>();

  public readonly taskScheduler = new TaskScheduler();
  public readonly visibilityDetector = new VisibilityDetector();

  // A callback called after spaceContentNodes() settles a batch of text nodes, carrying each node's text before/after spacing
  // The Chrome extension's AI spacing uses it to apply late fixes from LLM
  public onTextNodesSettled: ((settledTextNodes: SettledTextNode[]) => void) | null = null;

  // PUBLIC

  public autoSpacePage({ pageDelayMs = 1000, nodeDelayMs = 500, nodeMaxWaitMs = 2000 }: AutoSpacePageConfig = {}) {
    if (!(document.body instanceof Node)) {
      return;
    }

    if (this.autoSpacePageObserver) {
      return;
    }

    const observer = this.setupAutoSpacePageObserver(nodeDelayMs, nodeMaxWaitMs);

    // Skipped once stopAutoSpacePage() dropped this observer before the delay elapsed
    waitForVideosToLoad(
      pageDelayMs,
      once(() => {
        if (this.autoSpacePageObserver === observer) {
          this.spacePage();
        }
      }),
    );
  }

  public spacePage() {
    // Page title
    const title = document.querySelector('head > title');
    if (title) {
      this.spaceNode(title);
    }

    // Page body
    this.spaceNode(document.body);
  }

  public spaceNode(node: Node) {
    // Only process nodes with actual content (excluding text nodes that contain only whitespace)
    const contentNodes = DomWalker.collectContentNodes(node, true);
    this.schedule(() => this.spaceContentNodes(contentNodes));
  }

  public stopAutoSpacePage() {
    if (this.autoSpacePageObserver) {
      this.autoSpacePageObserver.disconnect();
      this.autoSpacePageObserver = null;
    }
  }

  public applyLateFixes(lateFixes: readonly LateFix[]) {
    this.schedule(() => {
      for (const lateFix of lateFixes) {
        if (!lateFix.node.isConnected || lateFix.node.data !== lateFix.settled || DomWalker.isIgnoredNode(lateFix.node)) {
          continue;
        }

        lateFix.node.data = lateFix.data;
        this.lastWrittenData.set(lateFix.node, lateFix.data);
        this.lateFixedTextNodes.add(lateFix.node);
      }
    });
  }

  // INTERNAL

  private isGridOrFlexContainer(node: Node) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }
    const style = window.getComputedStyle(node as Element);
    const display = style.display;
    return display === 'grid' || display === 'inline-grid' || display === 'flex' || display === 'inline-flex';
  }

  private spaceContentNodes(contentNodes: (Text | Element)[]) {
    // Visibility answers are memoized per batch; styles may change between batches
    this.visibilityDetector.clearCache();

    // Text nodes waiting for the batch to settle: unspaced text captured now, settled text read at the batch tail
    const unsettledTextNodes: UnsettledTextNode[] = [];

    let nextContentNode: Text | Element | null = null;

    // Process nodes in the order provided
    for (const currentContentNode of contentNodes) {
      if (currentContentNode instanceof Text) {
        // A node holding a late fix takes part in boundary spacing only: text spacing would undo the fix. The host still gets it at the batch tail, since a boundary can rewrite it
        if (this.holdsLateFix(currentContentNode)) {
          if (this.onTextNodesSettled) {
            unsettledTextNodes.push({ node: currentContentNode, unspaced: currentContentNode.data });
          }
        } else {
          this.applyTextNodeSpacing(currentContentNode, unsettledTextNodes);
        }
      }

      // Boundary between this content node and the following one, for every adjacent pair rather than only nested tags. The list is in reverse document order, so nextContentNode is the previously visited node
      if (nextContentNode) {
        // Superscripts attach to their base, including when their text is wrapped in a link or another inline element
        const nextSuperscript: Element | null | undefined = nextContentNode.parentElement?.closest('sup');
        if (nextSuperscript && !nextSuperscript.contains(currentContentNode)) {
          nextContentNode = currentContentNode;
          continue;
        }

        const currentBoundaryNode = DomWalker.findBoundaryNode(currentContentNode, 'last');
        const nextBoundaryNode = DomWalker.findBoundaryNode(nextContentNode, 'first');
        const { whitespaceBetween, contentBetween, spaceLikeBetween, blockEdgeBetween } = this.scanBetweenContentNodes(currentContentNode, nextContentNode);

        // Stable bindings for the lazy facts: the loop variables are reassigned across iterations
        const currentNode = currentContentNode;
        const nextNode = nextContentNode;

        // Keep the whole ASCII word before a sign, so a truncated NotAB+ cannot look like the listed AB+
        const currentTail =
          currentContentNode instanceof Text ? (currentContentNode.data.match(/(?<![A-Za-z0-9])[A-Za-z0-9]{3,}[+-]$/)?.[0] ?? currentContentNode.data.slice(-3)) : BrowserPangu.codeElementJunctionText;
        const nextFirst = nextContentNode instanceof Text ? nextContentNode.data.slice(0, 1) : BrowserPangu.codeElementJunctionText;

        const boundarySpacingDecision = decideBoundarySpacing({
          currentTail,
          nextFirst,
          currentEndsWithSpace: BrowserPangu.trailingWhitespace.test(currentContentNode.textContent),
          nextStartsWithSpace: BrowserPangu.leadingWhitespace.test(nextContentNode.textContent),
          whitespaceBetween,
          contentBetween,
          spaceLikeBetween,
          blockEdgeBetween,
          currentBoundaryIsSpaceSensitive: DomWalker.spaceSensitiveTags.test(currentBoundaryNode.nodeName) || currentContentNode.parentElement?.closest('sup')?.contains(nextContentNode) === false,
          nextBoundaryIsIgnored: DomWalker.ignoredTags.test(nextBoundaryNode.nodeName),
          nextBoundaryIsSpaceSensitive: DomWalker.spaceSensitiveTags.test(nextBoundaryNode.nodeName),
          precedingNodeHidden: () => this.isPrecedingNodeHidden(nextNode),
          currentNodeHidden: () => this.isNodeHidden(currentNode),
          nextNodeHidden: () => this.isNodeHidden(nextNode),
          inGridOrFlexContainer: () => !!nextBoundaryNode.parentNode && this.isGridOrFlexContainer(nextBoundaryNode.parentNode),
          codeElementMarginBetween: () => this.hasCodeElementMarginBetween(currentNode, nextNode),
        });

        // A junction space can come with a second space that belongs inside the current text node's tail (CJK/ + CJK reads CJK / CJK): write the respaced tail back before placing the junction space
        // Full-node spacing already preserved listed suffixes; a truncated tail can split them again
        if (boundarySpacingDecision !== 'none' && currentContentNode instanceof Text && !this.holdsLateFix(currentContentNode) && !NAME_SUFFIX_AT_END.test(currentContentNode.data)) {
          const respacedTail = respaceCurrentTail(currentTail, nextFirst);
          if (respacedTail !== null) {
            currentContentNode.data = currentContentNode.data.slice(0, currentContentNode.data.length - currentTail.length) + respacedTail;
            this.lastWrittenData.set(currentContentNode, currentContentNode.data);
          }
        }

        switch (boundarySpacingDecision) {
          case 'prepend-next':
            if (nextContentNode instanceof Text) {
              nextContentNode.data = ` ${nextContentNode.data}`;
              this.lastWrittenData.set(nextContentNode, nextContentNode.data);
            }
            break;
          case 'append-current':
            if (currentContentNode instanceof Text) {
              currentContentNode.data = `${currentContentNode.data} `;
              this.lastWrittenData.set(currentContentNode, currentContentNode.data);
            }
            break;
          case 'insert-element':
            this.insertPanguElement(nextBoundaryNode);
            break;
          case 'none':
            break;
        }
      }

      nextContentNode = currentContentNode;
    }

    // At this point, the text nodes in this batch are "settled": the loop above is over, so nothing in this batch writes to them again
    // Settled only means the rules are done with them. A late fix from applyLateFixes() can still change them in a later batch
    this.emitTextNodesSettled(unsettledTextNodes);
  }

  // A page rewrite breaks the equality, so the node is spaced by the rules again until the host fixes it again
  private holdsLateFix(textNode: Text) {
    return this.lateFixedTextNodes.has(textNode) && this.lastWrittenData.get(textNode) === textNode.data;
  }

  private emitTextNodesSettled(unsettledTextNodes: UnsettledTextNode[]) {
    if (unsettledTextNodes.length === 0) {
      return;
    }

    const settledTextNodes = unsettledTextNodes.map(({ node, unspaced }) => ({ node, unspaced, settled: node.data }));
    this.onTextNodesSettled?.(settledTextNodes);
  }

  private applyTextNodeSpacing(textNode: Text, unsettledTextNodes: UnsettledTextNode[]) {
    // A node the rules space again no longer holds a late fix
    this.lateFixedTextNodes.delete(textNode);
    const textNodeSpacingDecisions = decideTextNodeSpacing({
      text: textNode.data,
      previousElementLastChar: this.findPreviousElementLastChar(textNode),
      precedingNodeHidden: () => this.isPrecedingNodeHidden(textNode),
    });

    for (const textNodeSpacingDecision of textNodeSpacingDecisions) {
      switch (textNodeSpacingDecision) {
        case 'trim-leading-space':
          textNode.data = textNode.data.substring(1);
          this.lastWrittenData.set(textNode, textNode.data);
          break;
        case 'prepend-space':
          textNode.data = ` ${textNode.data}`;
          this.lastWrittenData.set(textNode, textNode.data);
          break;
        case 'apply-text-spacing': {
          if (this.onTextNodesSettled) {
            unsettledTextNodes.push({ node: textNode, unspaced: textNode.data });
          }
          const newText = this.spaceText(textNode.data);
          if (textNode.data !== newText) {
            textNode.data = newText;
            this.lastWrittenData.set(textNode, textNode.data);
          }
          break;
        }
      }
    }
  }

  // Same processing as the queued paths, but synchronous, for pre-paint re-spacing
  // inside the MutationObserver callback. Returns false when the subtree exceeds
  // maxContentNodes, so the caller can fall back to the debounced queue
  private spaceNodeSync(node: Node, maxContentNodes: number) {
    const contentNodes = DomWalker.collectContentNodes(node);
    if (contentNodes.length > maxContentNodes) {
      return false;
    }
    this.spaceContentNodes(this.withNeighborContentNodes(contentNodes).reverse());
    return true;
  }

  // A mutated node's content nodes plus the content node on each side, so the junction with an unchanged sibling is paired too: a placeholder span filled after the page was spaced sits tight against
  // text the page pass already settled
  private withNeighborContentNodes(contentNodes: (Text | Element)[]) {
    const firstContentNode = contentNodes[0];
    const lastContentNode = contentNodes.at(-1);
    if (!firstContentNode || !lastContentNode) {
      return contentNodes;
    }
    const previousContentNode = DomWalker.findAdjacentContentNode(firstContentNode, 'previous');
    const nextContentNode = DomWalker.findAdjacentContentNode(lastContentNode, 'next');
    return [...(previousContentNode ? [previousContentNode] : []), ...contentNodes, ...(nextContentNode ? [nextContentNode] : [])];
  }

  private hasSpacedTextInSubtree(node: Node) {
    if (node instanceof Text) {
      return this.lastWrittenData.has(node);
    }
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (this.lastWrittenData.has(walker.currentNode as Text)) {
        return true;
      }
    }
    return false;
  }

  private insertPanguElement(nextBoundaryNode: Node) {
    const panguSpace = document.createElement('pangu');
    panguSpace.innerHTML = ' ';

    if (nextBoundaryNode.parentNode) {
      nextBoundaryNode.parentNode.insertBefore(panguSpace, nextBoundaryNode);
    }

    // Clean up orphaned space element
    if (!panguSpace.previousElementSibling) {
      if (panguSpace.parentNode) {
        panguSpace.parentNode.removeChild(panguSpace);
      }
    }
  }

  private findPreviousElementLastChar(textNode: Node) {
    const previousNode = textNode.previousSibling;
    if (previousNode?.nodeType === Node.ELEMENT_NODE && previousNode.textContent) {
      return previousNode.textContent.slice(-1);
    }
    return null;
  }

  private scanBetweenContentNodes(currentContentNode: Node, nextContentNode: Node) {
    // Scan the document-order gap between the two content nodes. Whitespace text
    // or a space-like element (an avatar <img> leading the next link) means the
    // nodes are already separated. Collectable text (checked
    // through the same DomWalker rules that build the list, so ignored islands
    // like <textarea> do not count) means the nodes are not adjacent at all
    let whitespaceBetween = false;
    let contentBetween = false;
    let spaceLikeBetween = false;
    let blockEdgeBetween = false;

    const scan = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent) {
        if (/\s/.test(node.textContent)) {
          whitespaceBetween = true;
        }
        if (/\S/.test(node.textContent)) {
          contentBetween = true;
        }
      } else if (node instanceof Element && DomWalker.spaceLikeTags.test(node.nodeName)) {
        spaceLikeBetween = true;
      } else if (node instanceof Element && /^pre$/i.test(node.nodeName)) {
        // A <pre> is a block, so the content nodes on its two sides never share a line
        blockEdgeBetween = true;
      } else if (node instanceof Element && !DomWalker.isIgnoredElement(node)) {
        // Descend so wrapped whitespace counts too. Ignored islands like <textarea>
        // stay invisible, matching how the nodes themselves are collected
        for (let child = node.firstChild; child; child = child.nextSibling) {
          scan(child);
        }
      }
    };

    // Climb from the current content node, scanning the following siblings at each
    // level until one holds the next content node. The climb never escapes the
    // common ancestor because the next content node is found below it first
    let containerOfNext: Node | null = null;
    let node: Node | null = currentContentNode;
    while (node && !containerOfNext) {
      if (DomWalker.blockTags.test(node.nodeName)) {
        blockEdgeBetween = true;
        break;
      }
      let sibling = node.nextSibling;
      while (sibling && !sibling.contains(nextContentNode)) {
        scan(sibling);
        sibling = sibling.nextSibling;
      }
      containerOfNext = sibling;
      node = node.parentNode;
    }

    // Descend to the next content node, scanning the children before its path at
    // each level. Nothing past the next content node is ever visited
    while (containerOfNext && containerOfNext !== nextContentNode) {
      if (DomWalker.blockTags.test(containerOfNext.nodeName)) {
        blockEdgeBetween = true;
        break;
      }
      let child: Node | null = containerOfNext.firstChild;
      while (child && !child.contains(nextContentNode)) {
        scan(child);
        child = child.nextSibling;
      }
      containerOfNext = child;
    }

    return { whitespaceBetween, contentBetween, spaceLikeBetween, blockEdgeBetween };
  }

  // The code element's margin on the side facing the text node: inline-start when it comes after the text, inline-end when it comes before
  private hasCodeElementMarginBetween(currentNode: Text | Element, nextNode: Text | Element) {
    if (nextNode instanceof Element) {
      return parseFloat(window.getComputedStyle(nextNode).marginInlineStart) > 0;
    }
    if (currentNode instanceof Element) {
      return parseFloat(window.getComputedStyle(currentNode).marginInlineEnd) > 0;
    }
    return false;
  }

  private isPrecedingNodeHidden(node: Node) {
    return this.visibilityDetector.shouldSkipSpacingBeforeNode(node);
  }

  private isNodeHidden(node: Node) {
    return this.visibilityDetector.shouldSkipSpacingAfterNode(node);
  }

  // The single seam that decides how spacing work is executed: synchronously
  // or as one idle-time batch. Boundary spacing needs adjacent-node context, so
  // the node list a task closes over is never split across calls
  private schedule(task: () => void) {
    // Stock Safari ships requestIdleCallback behind a preference flag, so fall
    // back to synchronous spacing instead of throwing in TaskQueue
    if (!this.taskScheduler.config.enabled || typeof requestIdleCallback !== 'function') {
      task();
      return;
    }

    this.taskScheduler.queue.add(task);
  }

  private setupAutoSpacePageObserver(nodeDelayMs: number, nodeMaxWaitMs: number) {
    const queue: Node[] = [];

    // Debounce timers outlive disconnect(): both callbacks bail once stopAutoSpacePage() dropped this observer
    const spaceTitleDebounced = debounce(
      () => {
        if (this.autoSpacePageObserver !== observer) {
          return;
        }
        const titleElement = document.querySelector('head > title');
        if (titleElement) {
          this.spaceNode(titleElement);
        }
      },
      nodeDelayMs,
      nodeMaxWaitMs,
    );

    const spaceQueuedNodesDebounced = debounce(
      () => {
        if (this.autoSpacePageObserver !== observer) {
          return;
        }
        // NOTE: a single node could be very big which contains a lot of child nodes
        const nodesToProcess = [...queue];
        queue.length = 0; // Clear the queue

        if (nodesToProcess.length === 0) {
          return;
        }

        // Merge all queued nodes' content nodes into one reverse-document-order pass,
        // so boundary spacing sees pairs that span separately queued nodes.
        // Sort into document order first (mutation order is not document order)
        // and drop duplicate nodes (a parent and its child can both be queued)
        nodesToProcess.sort((a, b) => {
          if (a === b) {
            return 0;
          }
          return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
        });

        const seenContentNodes = new Set<Node>();
        const allContentNodes: (Text | Element)[] = [];
        for (const node of nodesToProcess) {
          const contentNodes = DomWalker.collectContentNodes(node);
          for (const contentNode of this.withNeighborContentNodes(contentNodes)) {
            if (!seenContentNodes.has(contentNode)) {
              seenContentNodes.add(contentNode);
              allContentNodes.push(contentNode);
            }
          }
        }
        allContentNodes.reverse();

        this.schedule(() => this.spaceContentNodes(allContentNodes));
      },
      nodeDelayMs,
      nodeMaxWaitMs,
    );

    // See: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
    const observer = new MutationObserver((mutations) => {
      let titleChanged = false;

      // If this batch removed content we already spaced, there is usually a page re-render
      // So the added nodes below are re-spaced with spaceNodeSync(), before the browser paints the re-rendered text
      let removedSpacedContent = false;
      for (const mutation of mutations) {
        for (const node of mutation.removedNodes) {
          if (this.hasSpacedTextInSubtree(node)) {
            removedSpacedContent = true;
            break;
          }
        }
        if (removedSpacedContent) {
          break;
        }
      }

      // Element: https://developer.mozilla.org/en-US/docs/Web/API/Element
      // Text: https://developer.mozilla.org/en-US/docs/Web/API/Text
      for (const mutation of mutations) {
        // Skip to avoid double processing - title handled separately by spaceTitleDebounced()
        if (mutation.target.parentNode?.nodeName === 'TITLE' || mutation.target.nodeName === 'TITLE') {
          titleChanged = true;
          continue;
        }

        // Queue parent elements for spacing processing
        switch (mutation.type) {
          case 'characterData': {
            // Text content changed (e.g., textContent set to a string with CJK directly followed by ANS)
            const { target: node } = mutation;
            if (node instanceof Text && node.parentNode) {
              const lastWritten = this.lastWrittenData.get(node);
              if (lastWritten !== undefined) {
                if (node.data === lastWritten) {
                  break;
                }

                // The current text node's data doesn't match what we last wrote, which usually means there is a page re-render
                // So re-space it before the next paint so the re-render never paints
                if (this.spaceNodeSync(node.parentNode, BrowserPangu.maxSyncContentNodes)) {
                  break;
                }
              }
              // <p>Hello CJK</p>
              // "Hello CJK" is the text node, <p> is the parent element
              queue.push(node.parentNode); // Queue parent element, not text node
            }
            break;
          }
          case 'childList': {
            // New nodes added to DOM (e.g., innerHTML change, appendChild)
            for (const node of mutation.addedNodes) {
              if (node.nodeType === Node.ELEMENT_NODE) {
                if (removedSpacedContent && this.spaceNodeSync(node, BrowserPangu.maxSyncContentNodes)) {
                  continue;
                }
                queue.push(node); // Element added, process its text content
              } else if (node.nodeType === Node.TEXT_NODE && node.parentNode) {
                if (removedSpacedContent && this.spaceNodeSync(node.parentNode, BrowserPangu.maxSyncContentNodes)) {
                  continue;
                }
                queue.push(node.parentNode); // Text node added, process its parent
              }
            }
            break;
          }
          default:
            break;
        }
      }

      if (titleChanged) {
        spaceTitleDebounced();
      }

      spaceQueuedNodesDebounced();
    });
    this.autoSpacePageObserver = observer;

    // A single MutationObserver can observe multiple targets simultaneously
    observer.observe(document.head, {
      characterData: true,
      childList: true,
      subtree: true,
    });

    observer.observe(document.body, {
      characterData: true,
      childList: true,
      subtree: true,
    });

    return observer;
  }
}

export const pangu = new BrowserPangu();

export { DomWalker, TaskQueue, TaskScheduler, VisibilityDetector };
export type { TaskSchedulerConfig };

export default pangu;
