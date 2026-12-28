// The colours of a code sample, one theme for each version of the site. Keywords carry the brand's
// amber and quoted text is green, as in the samples the main pages draw (`src/tops/`), so a sample
// looks the same wherever a reader meets it.
const theme = (name, type, c) => ({
  name,
  type,
  colors: { 'editor.background': c.ground, 'editor.foreground': c.ink },
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment, fontStyle: '' } },
    { scope: ['keyword', 'storage', 'support.function.builtin', 'entity.name.function', 'support.type.property-name', 'entity.name.tag'], settings: { foreground: c.keyword } },
    { scope: ['string', 'punctuation.definition.string'], settings: { foreground: c.string } },
    { scope: ['constant', 'variable.other.readwrite.alias', 'support.constant'], settings: { foreground: c.value } },
    { scope: ['keyword.operator', 'punctuation', 'meta.brace', 'variable'], settings: { foreground: c.ink } },
  ],
});

export const codeThemes = [
  theme('tflw-dark', 'dark', { ground: '#111114', ink: '#f2f0ec', keyword: '#f2a93b', string: '#a9c7a0', value: '#8fbbe8', comment: '#918d86' }),
  theme('tflw-light', 'light', { ground: '#ffffff', ink: '#1b1a17', keyword: '#8f5400', string: '#3f6b35', value: '#1f5f99', comment: '#6f6b63' }),
];
