/**
 * Utilities for traversing the "flat tree" of a page, which is the tree that is
 * rendered: the children of a shadow host are those of its shadow root, and the
 * children of a `<slot>` are the nodes assigned to it.
 *
 * Closed shadow roots are not accessible to scripts and are ignored. So are the
 * shadow roots of the client's own UI, which is not part of the page's content.
 *
 * See https://drafts.csswg.org/css-scoping/#flat-tree.
 */
import { nodeIsElement } from './node';

/**
 * Return the open shadow root of `element`, unless it belongs to the client.
 */
export function pageShadowRoot(element: Element): ShadowRoot | null {
  return element.localName.startsWith('hypothesis-')
    ? null
    : element.shadowRoot;
}

/**
 * Return all shadow roots in `root`, including `root`'s own and nested ones.
 */
export function openShadowRoots(root: Element | ShadowRoot): ShadowRoot[] {
  const shadowRoots: ShadowRoot[] = [];
  const visit = (element: Element) => {
    const shadowRoot = pageShadowRoot(element);
    if (shadowRoot) {
      shadowRoots.push(shadowRoot, ...openShadowRoots(shadowRoot));
    }
  };
  if (nodeIsElement(root)) {
    visit(root);
  }
  root.querySelectorAll('*').forEach(visit);
  return shadowRoots;
}

/**
 * Return the children of `element` in the flat tree.
 */
export function flatChildNodes(element: Element): Node[] {
  if (element instanceof HTMLSlotElement) {
    const assigned = element.assignedNodes();
    if (assigned.length > 0) {
      return assigned;
    }
  }
  return Array.from((pageShadowRoot(element) ?? element).childNodes);
}
