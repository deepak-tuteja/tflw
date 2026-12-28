// The web pages the guide's browser samples use: a small shop, in the site's own dark so that a
// picture of it sits quietly beside the text. Each page has just what one section is about,
// drawn at twice its size so that the picture stays sharp on a good screen.
const STYLE = `<style>
  :root { color-scheme: dark; accent-color: #f2a93b; zoom: 2; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 22px 26px; background: #17171b; color: #f2f0ec; font: 15px/1.55 -apple-system, system-ui, 'Segoe UI', sans-serif; }
  h1 { margin: 0 0 14px; font-size: 21px; } p { margin: 8px 0; color: #bdb9b2; }
  label { display: block; margin: 9px 0; color: #bdb9b2; }
  input:not([type=checkbox]), select { display: block; width: 100%; margin-top: 3px; padding: 7px 9px; border: 1px solid #6a6872; border-radius: 6px; background: #0e0e11; color: #f2f0ec; font: inherit; }
  button, .link { padding: 7px 14px; border: 1px solid #6a6872; border-radius: 6px; background: #2c2b33; color: #f2f0ec; font: inherit; cursor: pointer; }
  button:disabled { color: #8a8790; border-color: #45434c; }
  a { color: #f2a93b; }
  ul { margin: 0 0 14px; padding: 0; list-style: none; } li { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #33313a; }
  .said { color: #8fd19e; } .zone { padding: 30px; border: 1px dashed #6a6872; border-radius: 8px; text-align: center; color: #bdb9b2; }
</style>`;
const html = (title, body, script = '') => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>${STYLE}<body><main><h1>${title}</h1>${body}</main><script>const $ = (s) => document.querySelector(s);${script}</script></body></html>`;

const item = (name) => `<li>${name}<button>Remove</button></li>`;

const PAGES = {
  '/order': html(
    'Your order',
    `<label>Name <input id="name"></label>
     <label>Grind <select id="grind"><option>Whole beans</option><option>Espresso</option><option>Filter</option></select></label>
     <label><input type="checkbox" id="gift"> Gift wrap</label>
     <button id="go">Place order</button><p class="said" id="said"></p>`,
    `$('#go').onclick = () => { $('#said').textContent = 'Thank you, ' + $('#name').value + '. ' + $('#grind').value + ($('#gift').checked ? ', gift wrapped.' : '.'); };`,
  ),
  '/cart': html(
    'Your cart',
    `<ul aria-label="Coffee">${item('Espresso blend')}</ul><ul aria-label="Mugs">${item('Blue mug')}${item('Travel mug')}</ul>
     <label>Discount code <input id="code"></label><button id="pay">Pay</button>`,
    `document.querySelectorAll('li button').forEach((b) => (b.onclick = () => b.parentElement.remove()));`,
  ),
  '/account': html(
    'New account',
    `<label>Name <input></label><label>Email <input type="email"></label><label>Town <input></label><button id="go">Create account</button><p class="said" id="said"></p>`,
    `$('#go').onclick = () => { $('#said').textContent = 'Welcome, ' + $('input').value; };`,
  ),
  '/orders-list': html(
    'Your orders',
    `<ul aria-label="Orders"><li>Espresso blend<button id="cancel">Cancel order</button></li></ul><p class="said" id="said"></p>`,
    `$('#cancel').onclick = () => { if (confirm('Really cancel this order?')) { $('li').remove(); $('#said').textContent = 'Your order is cancelled'; } };`,
  ),
  '/help': html('Help', `<p>Do you have a question about your order?</p><p><a href="/terms" target="_blank">Read our terms</a></p>`),
  '/terms': html('Our terms', `<p>You can return anything within 30 days.</p><p>Coffee that has been opened stays with you.</p>`),
  '/files': html(
    'Your papers',
    `<p><a href="/invoice.pdf" download>Download invoice</a></p><div class="zone" id="zone">Drop your receipt here</div>`,
    `const z = $('#zone'); z.ondragover = (e) => e.preventDefault(); z.ondrop = (e) => { e.preventDefault(); z.textContent = 'Got it: ' + e.dataTransfer.files[0].name; z.className = 'zone said'; };`,
  ),
  '/import': html(
    'Import your products',
    `<p id="state">Reading the file …</p><button id="next" disabled>Next</button>`,
    `setTimeout(() => { $('#state').textContent = '248 products are ready'; $('#state').className = 'said'; $('#next').disabled = false; }, 900);`,
  ),
  '/checkout': html(
    'Checkout',
    `<p id="when"></p><button id="pay">Pay</button><p id="said"></p>`,
    `fetch('/delivery/BS1').then((r) => r.json()).then((d) => { $('#when').textContent = 'Arrives in ' + d.days + ' days'; });
     $('#pay').onclick = () => fetch('/payments', { method: 'POST' }).then((r) => { $('#said').textContent = r.ok ? 'Paid. Thank you!' : 'Payment is not possible right now. Please try again later.'; });`,
  ),
  '/newsletter': `<!doctype html><html lang="en"><meta charset="utf-8"><title>Newsletter</title>${STYLE}<body><main><h1>Newsletter</h1><p style="color:#4a4850">New coffee, once a month.</p><input placeholder="" id="mail"><p><button>Subscribe</button></p></main></body></html>`,
};

export const pageOf = (path) => {
  if (path === '/invoice.pdf') return { headers: { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="invoice-1042.pdf"' }, body: '%PDF-1.4' };
  return PAGES[path] ? { headers: { 'content-type': 'text/html; charset=utf-8' }, body: PAGES[path] } : null;
};
