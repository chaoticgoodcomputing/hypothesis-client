import { $imports, anchor, describe as describeRange } from '../shadow-dom';

describe('annotator/anchoring/shadow-dom', () => {
  let container;
  let host;
  let firstText;
  let secondText;

  // Renders as "Title" "First paragraph" "Second" " " "line" "Footer". The light
  // DOM of the host is not rendered.
  beforeEach(() => {
    container = document.createElement('div');
    container.innerHTML =
      '<h1>Title</h1><div>First paragraph</div><footer>Footer</footer>';
    host = container.querySelector('div');
    host.attachShadow({ mode: 'open' }).innerHTML =
      '<p>First paragraph</p><p>Second<br>line</p>';
    const [first, second] = host.shadowRoot.querySelectorAll('p');
    firstText = first.firstChild;
    secondText = second.firstChild;
  });

  afterEach(() => {
    $imports.$restore();
  });

  function createRange(start, startOffset, end, endOffset) {
    const range = new Range();
    range.setStart(start, startOffset);
    range.setEnd(end, endOffset);
    return range;
  }

  it('describes a range using only a quote', () => {
    const range = createRange(firstText, 6, secondText, 6);
    assert.deepEqual(describeRange(container, range), [
      {
        type: 'TextQuoteSelector',
        exact: 'paragraphSecond',
        prefix: 'TitleFirst ',
        suffix: ' lineFooter',
      },
    ]);
  });

  it('limits length of context', () => {
    const text = 'a'.repeat(50) + 'quote' + 'b'.repeat(50);
    firstText.data = text;
    const [selector] = describeRange(
      container,
      createRange(firstText, 50, firstText, 55),
    );
    assert.equal(selector.prefix, 'a'.repeat(32));
    assert.equal(selector.suffix, 'b'.repeat(32));
  });

  it('returns no selectors if range is not rendered in root', () => {
    const notRendered = host.firstChild;
    assert.deepEqual(
      describeRange(container, createRange(notRendered, 0, notRendered, 5)),
      [],
    );
    assert.deepEqual(
      describeRange(container, createRange(firstText, 0, host.shadowRoot, 1)),
      [],
    );
  });

  [
    () => createRange(firstText, 6, firstText, 15),
    () => createRange(firstText, 6, secondText, 6),
    () => createRange(secondText, 0, secondText.parentNode.lastChild, 4),
  ].forEach(getRange => {
    it('anchors a described range', () => {
      const range = getRange();
      const [selector] = describeRange(container, range);
      const anchored = anchor(container, selector);

      for (const prop of ['startContainer', 'startOffset', 'endContainer']) {
        assert.equal(anchored[prop], range[prop]);
      }
      assert.equal(anchored.endOffset, range.endOffset);
    });
  });

  it('matches quote against rendered text', () => {
    const matchQuote = sinon.stub().returns(null);
    $imports.$mock({ './match-quote': { matchQuote } });

    assert.throws(() => {
      anchor(container, {
        type: 'TextQuoteSelector',
        exact: 'paragraph',
        prefix: 'First ',
        suffix: 'Second',
      });
    }, 'Quote not found');
    assert.calledOnceWithExactly(
      matchQuote,
      'TitleFirst paragraphSecond lineFooter',
      'paragraph',
      { prefix: 'First ', suffix: 'Second' },
    );
  });

  [
    // Match in light and shadow DOM
    { start: 0, end: 10 },
    // Match with no text nodes after start or before end
    { start: 100, end: 110 },
    { start: 0, end: 0 },
  ].forEach(match => {
    it('throws if match does not map to a range', () => {
      $imports.$mock({ './match-quote': { matchQuote: () => match } });
      assert.throws(() => {
        anchor(container, { type: 'TextQuoteSelector', exact: 'quote' });
      }, 'Quote does not map to a range');
    });
  });
});
