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
import { nodeIsElement, nodeIsShadowRoot } from './node';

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

/**
 * Return true if `node` is `root`, or is rendered within it.
 */
export function flatContains(root: Node, node: Node): boolean {
  let current: Node | null = node;
  while (current && current !== root) {
    const parent: Node | null = current.parentNode;
    const slot: Node | null = (current as Element | Text).assignedSlot;
    if (slot) {
      current = slot;
    } else if (nodeIsShadowRoot(parent)) {
      current = parent.host;
    } else if (parent && nodeIsElement(parent) && parent.shadowRoot) {
      // Child of a shadow host which is not assigned to a slot.
      return false;
    } else {
      current = parent;
    }
  }
  return current === root;
}
