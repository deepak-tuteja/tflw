// The shop the site's examples run against: `examples/storefront`, the real one, with one thing
// changed at a time.
//
// It wraps the storefront's own handler instead of copying the file, so an example here cannot keep
// showing a shop that no longer exists. Each change is one line a reader could make by hand:
//
//   doorOpen   the cart cookie loses `HttpOnly`, which a security scan finds
//   busy       stock is looked up one request at a time, 14 ms each, which a load test feels
//   wrongSum   a basket's total ignores the quantity, which an API check notices
//   renamed    the order form's "Save for later" button says "Save this order", so a test cannot find it
//   shuffled   the order form's parts stand in another order, which a browser test does not mind
import { startStorefront } from '../../../examples/storefront/server.mjs';

const ORDER = ['save', 'grind', 'line1', 'offers', 'email', 'postcode', 'gift', 'name', 'city'];

/** The order form with its parts moved around and pushed across: same words, other places. */
function shuffle(html) {
  return html.replace(/(<form id="delivery">)([\s\S]*?)(<\/form>)/, (_, open, inside, close) => {
    const parts = inside.match(/<label>[\s\S]*?<\/label>|<button[\s\S]*?<\/button>/g);
    const moved = ORDER.map((name) => parts.find((p) => p.includes(`="${name}"`)));
    if (moved.includes(undefined) || moved.length !== parts.length) throw new Error('the order form has changed: update ORDER in example/shop.mjs');
    return open + moved.map((p, i) => `<div style="margin-left:${(i % 3) * 60}px">${p}</div>`).join('') + close;
  });
}

export async function startShop(port, { doorOpen = false, busy = false, wrongSum = false, renamed = false, shuffled = false } = {}) {
  const server = await startStorefront(port);
  const [shop] = server.listeners('request');
  server.removeAllListeners('request');
  let stock = Promise.resolve();
  server.on('request', async (req, res) => {
    if (busy && req.url === '/items') await (stock = stock.then(() => new Promise((r) => setTimeout(r, 14))));
    if (doorOpen) {
      const set = res.setHeader.bind(res);
      res.setHeader = (name, value) => set(name, name === 'set-cookie' ? value.replace(' HttpOnly;', '') : value);
    }
    const end = res.end.bind(res);
    res.end = (body) => {
      if (req.url === '/' && typeof body === 'string') return end(body.replace('<a href="/signin">', '<a href="/order">Build your order</a> · <a href="/signin">'));
      if (renamed && req.url === '/order') return end(body.replace('Save for later', 'Save this order'));
      if (shuffled && req.url === '/order') return end(shuffle(body));
      if (wrongSum && req.url === '/baskets') {
        const basket = JSON.parse(body);
        const sum = basket.lines.reduce((n, l) => n + l.unitPrice, 0);
        return end(JSON.stringify({ ...basket, subtotal: sum, total: sum - basket.discount }));
      }
      return end(body);
    };
    shop(req, res);
  });
  return server;
}
