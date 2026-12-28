// The parts of the basket the API page's top shows, and the check each one writes. Every check here is
// also a line of `example/parts/parts.tflw`, which is run (`scripts/tops.test.mjs` holds the two
// together), so a card cannot write a check that tflw would not accept.
const quote = (v) => (typeof v === 'string' ? `"${v}"` : String(v));

export const CHECKS = (basket) => {
  const [line] = basket.lines;
  const field = (name) => ({ name, value: quote(basket[name]), check: `expect body.${name} equals ${quote(basket[name])}` });
  const inLine = (name) => ({ name, value: quote(line[name]), check: `expect body.lines[0].${name} equals ${quote(line[name])}` });
  return [
    { name: '', value: '201 Created', check: 'expect status equals 201' },
    { name: 'id', value: quote(basket.id), check: 'expect body.id matches "^bsk_"' },
    field('currency'),
    { name: 'customer', value: '{ name: null, … }', check: 'expect body.customer.name equals null' },
    { name: 'lines', value: '[ 1 line ]', check: 'expect body.lines has count 1' },
    field('subtotal'),
    field('discount'),
    field('total'),
    inLine('name'),
    inLine('unitPrice'),
    inLine('qty'),
    inLine('lineTotal'),
  ];
};
