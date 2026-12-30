// Colours for a line of tflw drawn outside a code sample: in a top's own code box and on the home
// page's windows. `parts` is the one list of keywords both use.
const KEYWORDS =
  /^(test|crawl|api|wait|until|capture|expect|open|click|fill|select|tick|untick|ramp|hold|to|for|over|users|threshold|seed|spider|max|pages|as|equals|matches|has|count|no|is|less|greater|than|not|pause|from|with|field|button|text|body|POST|GET)$/;

/** A line's words, spaces and quoted texts, each with what it is: `string`, `keyword` or `plain`. */
export const parts = (line) =>
  (line.match(/"[^"]*"|[^\s"]+|\s+/g) ?? []).map((text) => ({ text, kind: text[0] === '"' ? 'string' : KEYWORDS.test(text) ? 'keyword' : 'plain' }));

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const TAG = { string: 's', keyword: 'i' };

export const html = (line) => parts(line).map(({ text, kind }) => (TAG[kind] ? `<${TAG[kind]}>${escape(text)}</${TAG[kind]}>` : escape(text))).join('');
