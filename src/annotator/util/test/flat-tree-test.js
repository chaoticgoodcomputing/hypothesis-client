import { flatChildNodes, openShadowRoots, pageShadowRoot } from '../flat-tree';

function createHost(html, tag = 'div') {
  const host = document.createElement(tag);
  host.attachShadow({ mode: 'open' }).innerHTML = html;
  return host;
}

describe('annotator/util/flat-tree', () => {
  describe('pageShadowRoot', () => {
    it('returns open shadow root', () => {
      const host = createHost('');
      assert.equal(pageShadowRoot(host), host.shadowRoot);
    });

    it('returns `null` if element has no accessible shadow root', () => {
      const host = document.createElement('div');
      assert.isNull(pageShadowRoot(host));
      host.attachShadow({ mode: 'closed' });
      assert.isNull(pageShadowRoot(host));
    });

    it("returns `null` for the client's own UI", () => {
      assert.isNull(pageShadowRoot(createHost('', 'hypothesis-adder')));
    });
  });

  describe('openShadowRoots', () => {
    it("returns element's own and nested shadow roots", () => {
      const outer = createHost('<p></p>');
      const inner = createHost('');
      outer.shadowRoot.querySelector('p').append(inner);
      const parent = document.createElement('div');
      parent.append(outer, createHost('', 'hypothesis-adder'));

      const expected = [outer.shadowRoot, inner.shadowRoot];
      assert.deepEqual(openShadowRoots(outer), expected);
      assert.deepEqual(openShadowRoots(parent), expected);
    });
  });

  describe('flatChildNodes', () => {
    it('returns child nodes of an element', () => {
      const el = document.createElement('div');
      el.innerHTML = 'one<b>two</b>';
      assert.deepEqual(flatChildNodes(el), [...el.childNodes]);
    });

    it('returns child nodes of shadow root for a shadow host', () => {
      const host = createHost('one<b>two</b>');
      host.append('Not rendered');
      assert.deepEqual(flatChildNodes(host), [...host.shadowRoot.childNodes]);
    });

    it('returns nodes assigned to a slot, or its fallback content', () => {
      const host = createHost('<slot>Fallback</slot>');
      const slot = host.shadowRoot.querySelector('slot');
      assert.deepEqual(flatChildNodes(slot), [slot.firstChild]);

      host.append('Assigned');
      assert.deepEqual(flatChildNodes(slot), [host.firstChild]);
    });
  });
});
