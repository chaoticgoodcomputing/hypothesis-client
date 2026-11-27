export function nodeIsElement(node: Node): node is Element {
  return node.nodeType === Node.ELEMENT_NODE;
}

export function nodeIsText(node: Node): node is Text {
  return node.nodeType === Node.TEXT_NODE;
}

export function nodeIsShadowRoot(node: Node | null): node is ShadowRoot {
  return node?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in node;
}

/**
 * Return true if the event target is in an editable context where we should
 * not intercept keyboard shortcuts (e.g. user is typing).
 * Covers INPUT, TEXTAREA, contenteditable, and role="textbox", "searchbox", "combobox" for WCAG 2.1.4.
 */
export function isEditableContext(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }
  const el = target;
  if (['INPUT', 'TEXTAREA'].includes(el.tagName.toUpperCase())) {
    return true;
  }
  if (el.isContentEditable) {
    return true;
  }
  if (
    ['textbox', 'searchbox', 'combobox'].includes(
      el.getAttribute?.('role') || '',
    ) ||
    el.closest?.('[role="textbox"], [role="searchbox"], [role="combobox"]')
  ) {
    return true;
  }
  return false;
}
