import type { TextQuoteSelector } from '../../types/api';
import { flatChildNodes } from '../util/flat-tree';
import { matchQuote } from './match-quote';
import { renderedTextOf } from './rendered-text';
import { QUOTE_CONTEXT_LENGTH } from './types';

/**
 * Return the text of `root` as rendered, including shadow roots, and the text
 * nodes it consists of with the offset where each one starts.
 */
function flatText(root: Element) {
  const textNodes: Array<{ node: Text; start: number }> = [];
  const { text } = renderedTextOf(root, flatChildNodes, (node, start) =>
    textNodes.push({ node, start }),
  );
  return { text, textNodes };
}

/**
 * Describe a range inside a shadow root.
 *
 * Text in a shadow root is not part of `root.textContent`, so it cannot be
 * described by its position there. It is described only by a quote, taken from
 * the text of `root` as rendered.
 *
 * @param range - Range which starts and ends in text nodes
 */
export function describe(root: Element, range: Range): TextQuoteSelector[] {
  const { text, textNodes } = flatText(root);
  const startNode = textNodes.find(t => t.node === range.startContainer);
  const endNode = textNodes.find(t => t.node === range.endContainer);
  if (!startNode || !endNode) {
    return [];
  }

  const start = startNode.start + range.startOffset;
  const end = endNode.start + range.endOffset;
  return [
    {
      type: 'TextQuoteSelector',
      exact: text.slice(start, end),
      prefix: text.slice(Math.max(0, start - QUOTE_CONTEXT_LENGTH), start),
      suffix: text.slice(end, end + QUOTE_CONTEXT_LENGTH),
    },
  ];
}

/**
 * Find a quote in the text of `root` as rendered, including shadow roots.
 */
export function anchor(root: Element, quote: TextQuoteSelector): Range {
  const { text, textNodes } = flatText(root);
  const { exact, prefix, suffix } = quote;
  const match = matchQuote(text, exact, { prefix, suffix });
  if (!match) {
    throw new Error('Quote not found');
  }

  // First text node which ends after the start of the match, and last which
  // starts before the end of it.
  const startNode = textNodes.find(
    ({ node, start }) => start + node.data.length > match.start,
  );
  const endNode = textNodes.filter(({ start }) => start < match.end).pop();

  // A DOM range cannot span more than one tree.
  if (
    !startNode ||
    !endNode ||
    startNode.node.getRootNode() !== endNode.node.getRootNode()
  ) {
    throw new Error('Quote does not map to a range');
  }

  const range = new Range();
  range.setStart(startNode.node, Math.max(0, match.start - startNode.start));
  range.setEnd(
    endNode.node,
    Math.min(endNode.node.data.length, match.end - endNode.start),
  );
  return range;
}
