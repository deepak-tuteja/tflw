// The shop's members' area, for the Security page: two customers, their orders, a catalogue, help
// pages and a back office, all joined by ordinary links. About a hundred pages, small enough to read
// here and big enough for a crawl to have somewhere to go.
//
// **Three doors are left open on purpose.** Each is a mistake real shops make, and none is marked in
// the pages themselves:
//
//   /orders/81      checks that you are signed in, and not that the order is yours
//   /admin/export   checks that you are signed in, and not that you work here
//   /basket         sets a cookie that scripts on the page can read
import { createServer } from 'node:http';

const PEOPLE = { 'noor-key': 'noor', 'sam-key': 'sam' };
const SHELVES = ['espresso', 'filter', 'decaf', 'beans', 'grinders', 'kettles', 'cups', 'gifts'];
const HELP = ['delivery', 'returns', 'grind-guide', 'brewing', 'subscriptions', 'contact', 'allergens', 'recycling'];
const ORDERS = { noor: [81, 77, 64, 59, 42, 38, 21, 12], sam: [80, 79, 66, 51] };
const owner = (id) => Object.keys(ORDERS).find((who) => ORDERS[who].includes(id));

const links = (list) => `<ul>${list.map(([href, text]) => `<li><a href="${href}">${text}</a></li>`).join('')}</ul>`;
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body><h1>${title}</h1>${body}</body></html>`;

/** What `path` answers `who` (nobody signed in: `undefined`): a page, a record, or the status that refuses. */
function answer(path, who) {
  const [, area, name, part] = path.split('/');
  if (path === '/') return page('The Coffee Shelf', links([...SHELVES.map((s) => [`/shelf/${s}`, s]), ['/account', 'Your account'], ['/basket', 'Basket'], ['/help', 'Help']]));
  if (area === 'shelf' && SHELVES.includes(name) && !part) return page(name, links(Array.from({ length: 7 }, (_, i) => [`/shelf/${name}/${i + 1}`, `${name} ${i + 1}`])));
  if (area === 'shelf' && SHELVES.includes(name) && part >= 1 && part <= 7) return page(`${name} ${part}`, '<p>In stock.</p>');
  if (path === '/help') return page('Help', links(HELP.map((h) => [`/help/${h}`, h])));
  if (area === 'help' && HELP.includes(name)) return page(name, '<p>Written by the people who roast the coffee.</p>');
  if (path === '/basket') return page('Basket', '<p>Nothing in it yet.</p>');
  if (area !== 'account' && area !== 'orders' && area !== 'admin') return 404;
  if (!who) return 401;
  if (path === '/account') return page('Your account', links([['/account/details', 'Your details'], ['/account/addresses', 'Addresses'], ['/account/cards', 'Cards'], ['/orders', 'Your orders'], ['/admin', 'Staff']]));
  if (path === '/orders') return page('Your orders', links(ORDERS[who].map((id) => [`/orders/${id}`, `Order ${id}`])));
  if (area === 'account' && ['details', 'addresses', 'cards'].includes(name)) return { id: `${name}_${who}_7`, customer: who };
  if (path === '/admin') return page('Staff', links([['/admin/export', 'Export customers'], ['/admin/prices', 'Prices']]));
  if (path === '/admin/prices') return 403;
  if (path === '/admin/export') return [{ id: 'cus_1001', email: 'noor@example.com' }, { id: 'cus_1002', email: 'sam@example.com' }]; // open: no staff check
  const id = Number(name);
  if (area === 'orders' && owner(id)) return owner(id) === who || id === 81 ? { id: `ord_10${id}`, customer: owner(id), total: 2800, address: '14 Bridge Street, Bristol' } : 403; // open: 81
  return 404;
}

export function startMembers(port) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://shop').pathname;
    if (req.method === 'POST' && path === '/signin') {
      let raw = '';
      req.on('data', (c) => (raw += c));
      return req.on('end', () => {
        res.writeHead(200, { 'content-type': 'application/json', 'x-content-type-options': 'nosniff' });
        res.end(JSON.stringify({ key: `${JSON.parse(raw).name}-key` }));
      });
    }
    const body = answer(path, PEOPLE[/^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]]);
    const headers = { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'", 'x-content-type-options': 'nosniff' };
    if (path === '/basket') headers['set-cookie'] = 'basket=b-1; Path=/; SameSite=Lax'; // open: no HttpOnly
    if (typeof body === 'number') {
      res.writeHead(body, headers);
      return res.end(page(`${body}`, '<p>Not for you.</p>'));
    }
    if (typeof body === 'object') headers['content-type'] = 'application/json';
    res.writeHead(200, headers);
    res.end(typeof body === 'object' ? JSON.stringify(body) : body);
  });
  return new Promise((ready) => server.listen(port, '127.0.0.1', () => ready(server)));
}
