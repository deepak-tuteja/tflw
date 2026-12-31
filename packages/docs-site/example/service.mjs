// The service the guide's samples run against: a small shop's API, all in memory. A page's samples
// are complete tests, so each section of a page gets a service of its own and finds it untouched.
//
// Three of its answers are slow or bad on purpose, because the pages are about what a test does then:
// an order takes four looks to be shipped, the first `GET /recommendations` fails, and the first
// `POST /payments` is told to come back in a second.
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { pageOf } from './site.mjs';

export const SECRET = 'whsec_the_example_secret';

export function startService() {
  const products = new Map();
  const orders = new Map();
  const buyers = [];
  let next = 1;
  let token = 0;
  let recommended = 0;
  let paid = 0;
  const signed = (req, body) => {
    const [, t, v1] = /^t=(\d+),v1=([0-9a-f]+)$/.exec(req.headers['stripe-signature'] ?? '') ?? [];
    return v1 === createHmac('sha256', SECRET).update(`${t}.${body}`).digest('hex') && Number(t) > startedAt - 300;
  };
  let startedAt = 0;

  const answer = (req, body) => {
    const { pathname, searchParams } = new URL(req.url, 'http://shop');
    const sent = /json/.test(req.headers['content-type'] ?? '') && body !== '' ? JSON.parse(body) : {};
    const [, kind, id] = pathname.split('/');
    switch (`${req.method} /${kind}`) {
      case 'POST /products': {
        const product = { id: next++, ...sent };
        products.set(String(product.id), product);
        return [201, product];
      }
      case 'GET /products':
        if (id) return products.has(id) ? [200, products.get(id)] : [404, { error: 'no such product' }];
        return [200, [{ id: 11, name: 'Desk lamp' }, { id: 12, name: 'Stapler' }].filter(() => searchParams.get('categoryId') === '2')];
      case 'DELETE /products':
        return products.delete(id) ? [200, {}] : [404, { error: 'no such product' }];
      case 'GET /categories':
        return [200, [{ id: 1, name: 'Coffee' }, { id: 2, name: 'Office Supplies' }]];
      case 'POST /login':
      case 'POST /refresh':
        return [200, { accessToken: `tok_${1000 + ++token}` }];
      case 'POST /bookings':
      case 'POST /invites':
        return [201, { id: next++, ...sent }];
      case 'POST /orders': {
        const order = { id: next++, status: 'packing', ...sent, looks: 0 };
        orders.set(String(order.id), order);
        return [201, { ...order, looks: undefined }];
      }
      case 'GET /orders': {
        const order = orders.get(id);
        order.looks++;
        return [200, { id: order.id, status: order.looks < 4 ? 'packing' : 'shipped' }];
      }
      case 'GET /recommendations':
        return ++recommended === 1 ? [500, { error: 'still warming up' }] : [200, ['Espresso blend']];
      case 'POST /payments':
        return ++paid === 1 ? [429, { error: 'slow down' }, { 'retry-after': '1' }] : [201, { paid: true }];
      case 'GET /stock':
        return [200, { sku: id, reserved: buyers.length === 0 ? 0 : 1 }];
      case 'GET /delivery':
        return [200, { days: 2 }];
      case 'POST /webhooks':
        return signed(req, body) ? [200, { received: true }] : [400, { error: 'bad signature' }];
      case 'GET /invoices':
        return [200, []];
      default:
        return [404, { error: 'not found' }];
    }
  };

  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    // The clock of the first signed request is this service's own: a run may pin another day.
    const t = Number(/^t=(\d+)/.exec(req.headers['stripe-signature'] ?? '')?.[1] ?? 0);
    startedAt = Math.max(startedAt, t);
    const send = ([status, json, headers = {}]) => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers });
      res.end(JSON.stringify(json));
    };
    const page = req.method === 'GET' ? pageOf(req.url.split('?')[0]) : null;
    if (page) {
      res.writeHead(200, page.headers);
      return res.end(page.body);
    }
    if (req.url === '/reservations') {
      // Which of the buyers wins is the race. Here it is always the same one, so that the picture on
      // the page does not change from one recording to the next.
      buyers.push({ name: JSON.parse(body).buyer, send });
      await new Promise((r) => setTimeout(r, 150));
      const winner = buyers.map((b) => b.name).sort()[1];
      return send(JSON.parse(body).buyer === winner ? [201, { reserved: true }] : [409, { error: 'sold out' }]);
    }
    send(answer(req, body));
  });
  return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(server)));
}
