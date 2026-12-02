/**
 * A Markdown file as a drawing (core/script/markdown-file.ts, through
 * `napkin-sketch/markdown`): front matter read into a page and its edges -
 * none, a rule with no closing fence, `...`, quotes, units, a comma, an
 * unknown key, a bad value, a YAML list, a byte order mark, CRLF - the three
 * layouts and their fit, the file's own line numbers on every diagnostic, the
 * body drawn exactly as typed, a fixed page's overflow, the picture's file
 * drawn to SVG with its heading rule and code panel, the marks the app
 * imports, and the script Generate Script writes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { drawMarkdown, markdownScript, readMarkdownFile } from '../src/markdown/index.js';
import { markdownImportMarks } from '../src/core/script/markdown-file.js';
import { markdownFileScript } from '../src/core/script/generate.js';
import { evaluate } from '../src/core/script/index.js';
import { strokeBounds } from '../src/core/bounds.js';
import { HEADLESS_MEASURE, type TypeMeasure } from '../src/core/type/measure.js';
import { layoutType } from '../src/core/type/layout.js';
import type { Stroke } from '../src/core/types.js';
import { repoRoot } from './helpers/repo-root.js';

const FIXTURES = join(repoRoot(), 'test', 'markdown');
const NOTES = readFileSync(join(FIXTURES, 'notes.md'), 'utf8');

/** The body of notes.md, as the file has it after its front matter. */
const NOTES_BODY = '<!-- notes.md -->\n## Acme Corp\n\n- Widgets up\n- Gadgets steady\n\n```python\ndef total(prices):\n    return sum(prices)  # in cents\n```';

/** The text a script draws, and the page it is on. */
function drawn(script: string): { text: Stroke; page: { width: number; height: number } } {
  const run = evaluate(script);
  assert.equal(run.ok, true, JSON.stringify(run.diagnostics));
  const sketch = run.book.sketches[0];
  return { text: sketch.strokes.find((stroke) => stroke.tool === 'text')!, page: { width: sketch.width, height: sketch.height } };
}

/** The codes said, each with its line. */
function said(diagnostics: ReadonlyArray<{ code: string; line?: number }>): string[] {
  return diagnostics.map((d) => `${d.line}:${d.code}`);
}

test("the picture's file: its page and paper from the front matter, its body one area text the page's width less the margins", () => {
  const made = markdownScript(NOTES);
  assert.equal(
    made.script,
    `napkin 1\npage 480 320\nbackground #ffffff\ntext ${JSON.stringify(NOTES_BODY).replace(/\\u0060/g, '`')} at 40 40 size 16 box 400 markdown\n`,
  );
  assert.deepEqual(made.page, { width: 480, height: 320 });
  assert.equal(made.bodyLine, 5);
  assert.deepEqual(made.diagnostics, []);
  const { text, page } = drawn(made.script);
  assert.equal(text.text, NOTES_BODY);
  assert.equal(text.typeset?.flow, 'markdown');
  assert.deepEqual(page, { width: 480, height: 320 });
});

test("drawMarkdown draws the picture's file as SVG: the heading's rule and the code's rounded panel are there, and nothing is said", () => {
  const result = drawMarkdown(NOTES);
  assert.equal(result.ok, true);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.script, markdownScript(NOTES).script);
  assert.match(result.svg, /<svg[^>]* width="480" height="320"/);
  assert.match(result.svg, /<rect width="480" height="320" fill="#ffffff"\/>/);
  assert.match(result.svg, /<path d="M40 [\d.]+L440 [\d.]+L440 [\d.]+L40 [\d.]+Z" fill="#d0d7de"\/>/, 'the rule under Acme Corp, the box\'s width');
  assert.match(result.svg, /<path d="M40 [^"]*C[^"]*Z" fill="#f6f8fa"\/>/, 'the code on a rounded panel');
  const shown = /<text [\s\S]*?<\/text>/.exec(result.svg)?.[0] ?? '';
  assert.match(shown, />Acme Corp</);
  assert.doesNotMatch(shown, /notes\.md|&lt;!--/, 'the comment shows nothing; only the kept source holds it');
});

test('a page width alone fits the height to the text; no page fits both, around point type that keeps the file\'s newlines', () => {
  const wide = markdownScript(NOTES.replace('page: 480 320', 'page: 480'));
  const { text } = drawn(wide.script);
  const bounds = strokeBounds(text, HEADLESS_MEASURE)!;
  assert.equal(wide.page.width, 480);
  assert.equal(wide.page.height, Math.ceil(bounds.maxY + 40), 'the margin below the text');
  assert.match(wide.script, / box 400 markdown$/m);

  const loose = markdownScript(NOTES_BODY);
  assert.doesNotMatch(loose.script, / box /, 'point type');
  assert.doesNotMatch(loose.script, /^background /m, 'the page keeps its own paper');
  const point = drawn(loose.script);
  const reach = strokeBounds(point.text, HEADLESS_MEASURE)!;
  assert.equal(reach.minX, 40);
  assert.equal(reach.minY, 40);
  assert.deepEqual(loose.page, { width: Math.ceil(reach.maxX + 40), height: Math.ceil(reach.maxY + 40) });
  assert.deepEqual(point.page, loose.page);

  // Only the file's newlines break a line: a single newline is a break, and a long line stays one line.
  const lines = markdownScript(`line one\nline two\n\n${'Widgets and Gadgets '.repeat(20).trim()}`);
  const set = layoutType(drawn(lines.script).text);
  assert.equal(set.lines.length, 3);
  assert.ok(lines.page.width > 1500, `a long line makes a wide page: ${lines.page.width}`);
  assert.deepEqual(markdownScript('').page, { width: 80, height: 80 }, 'an empty file is its margins');
});

test('front matter is a fence on the first line and one after it, else the file is all body', () => {
  const none = readMarkdownFile('## Acme Corp\n\nWidgets\n\n\n');
  assert.deepEqual([none.body, none.bodyLine, none.page, none.background, none.size, none.margin, none.font], ['## Acme Corp\n\nWidgets', 1, null, null, 16, 40, null]);
  const rule = readMarkdownFile('---\nWidgets: up\n');
  assert.equal(rule.body, '---\nWidgets: up', 'a rule with no closing fence is body');
  assert.equal(rule.page, null);
  assert.deepEqual(rule.diagnostics, []);
  const dots = readMarkdownFile('---\npage: 300 200\n...\nGadgets');
  assert.deepEqual([dots.page, dots.body, dots.bodyLine], [{ width: 300, height: 200 }, 'Gadgets', 4]);
  const later = readMarkdownFile('Intro\n---\npage: 300 200\n---\n');
  assert.equal(later.page, null, 'a fence that is not the first line opens nothing');
  const bom = readMarkdownFile('\uFEFF---\npage: 100 50\n---\nWidgets');
  assert.deepEqual([bom.page, bom.body], [{ width: 100, height: 50 }, 'Widgets']);
  const crlf = readMarkdownFile('---\r\npage: 100 50\r\nfont: Georgia\r\n---\r\n# Acme\r\n\r\nWidgets\r\n');
  assert.deepEqual([crlf.page, crlf.font, crlf.body, crlf.bodyLine], [{ width: 100, height: 50 }, 'Georgia', '# Acme\n\nWidgets', 5]);
});

test('values: quoted or not, a color unquoted, units and a comma, and a comment after a space', () => {
  const read = (lines: string) => readMarkdownFile(`---\n${lines}\n---\nbody`);
  assert.equal(read('background: #ffffff').background, '#ffffff', 'unquoted, a color, where YAML reads a comment');
  assert.equal(read("background: '#fff'").background, '#fff');
  assert.equal(read('background: "rgb(255 255 255)"').background, 'rgb(255 255 255)');
  assert.equal(read('background: white # paper').background, 'white');
  assert.equal(read('background: none').background, 'none');
  assert.deepEqual(read('page: 6in 4in').page, { width: 576, height: 384 });
  assert.deepEqual(read('page: 480, 320').page, { width: 480, height: 320 });
  assert.deepEqual(read('page: 480').page, { width: 480, height: null });
  assert.equal(read('size: 12pt').size, 16);
  assert.equal(read('margin: 0.5in').margin, 48);
  assert.equal(read('margin: 0').margin, 0);
  assert.equal(read('font: "Courier New"').font, 'Courier New');
  const quiet = read('# a comment\n\npage: 480 320');
  assert.deepEqual([quiet.page, quiet.diagnostics], [{ width: 480, height: 320 }, []], 'blank and comment lines are passed over');
  assert.deepEqual(readMarkdownFile('body', { size: 20, margin: 10 }).size, 20, 'the caller\'s defaults');
  assert.deepEqual(readMarkdownFile('body', { size: 20, margin: 10 }).margin, 10);
});

test('what the front matter cannot use is a warning at its line, and the file still draws', () => {
  const file = [
    '---',
    'pages: 480',
    'colour: red',
    'tags:',
    '  - widgets',
    'page: wide',
    'background: paper',
    'size: 0',
    'margin: -4',
    'font:',
    'page: 300 200',
    'page: 320 200',
    '---',
    'Widgets',
  ].join('\n');
  const read = readMarkdownFile(file);
  assert.deepEqual(said(read.diagnostics), [
    '2:front-matter-key',
    '3:front-matter-key',
    '4:front-matter-key',
    '5:front-matter-key',
    '6:front-matter-value',
    '7:front-matter-value',
    '8:front-matter-value',
    '9:front-matter-value',
    '10:front-matter-value',
    '11:front-matter-key',
    '12:front-matter-key',
  ]);
  assert.ok(read.diagnostics.every((d) => d.level === 'warning'));
  assert.match(read.diagnostics[0].message, /did you mean `page`\?/);
  assert.match(read.diagnostics[3].message, /`- widgets` is not one/);
  assert.match(read.diagnostics[9].message, /after line 6; this one is used/, 'a page that did not read was still given');
  assert.match(read.diagnostics[10].message, /after line 11; this one is used/);
  assert.deepEqual([read.page, read.background, read.size, read.margin, read.font], [{ width: 320, height: 200 }, null, 16, 40, null], 'what did not read keeps its default');
  const drawnFile = drawMarkdown(file);
  assert.equal(drawnFile.ok, true);
  assert.deepEqual(said(drawnFile.diagnostics), said(read.diagnostics), 'drawn, the same warnings and nothing more');
  assert.match(drawnFile.svg, /width="320" height="200"/);
});

test("what running the script says is at the body's first line, after the front matter's", () => {
  const result = drawMarkdown('---\npage: 300 200\ncolour: red\n---\n\nWidgets', { limits: { instructions: 2 } });
  assert.equal(result.ok, false);
  assert.deepEqual(said(result.diagnostics), ['3:front-matter-key', '5:budget-exceeded']);
  assert.equal(result.diagnostics[1].column, undefined);
  assert.match(result.svg, /^<\?xml/, 'an SVG all the same');
});

test('a margin with no room across a fixed width falls back, and a fixed page cut short says so at its line', () => {
  const narrow = markdownScript('---\npage: 60\nmargin: 30\n---\nWidgets');
  assert.deepEqual(said(narrow.diagnostics), ['3:front-matter-value']);
  assert.match(narrow.script, /at 0 0 size 16 box 60 markdown/, 'the default leaves none either, so none');
  const fits = markdownScript('---\npage: 200\nmargin: 120\n---\nWidgets');
  assert.match(fits.script, /at 40 40 size 16 box 120 markdown/, 'the default fits, so the default');

  const long = Array.from({ length: 30 }, (_, i) => `- Widget ${i + 1}`).join('\n');
  const cut = markdownScript(`---\nbackground: white\npage: 300 200\n---\n${long}`);
  assert.deepEqual(said(cut.diagnostics), ['3:markdown-overflow']);
  assert.match(cut.diagnostics[0].message, /past the bottom of the 300 x 200 page/);
  assert.match(cut.diagnostics[0].message, /`page: 300` alone/);
  assert.deepEqual(cut.page, { width: 300, height: 200 }, 'the page stays as given');
  assert.deepEqual(markdownScript(`---\npage: 300\n---\n${long}`).diagnostics, [], 'a width alone fits it');
  assert.deepEqual(markdownScript('---\npage: 300 200\n---\nWidgets').diagnostics, []);
});

test('the body is drawn exactly as typed: quotes, backslashes and tabs; a font comes before the text', () => {
  const body = 'Say "hi" to C:\\Users\\demo-user\\notes\n\n```\nindented\twith a tab "and quotes" \\n not a newline\n```';
  const made = markdownScript(`---\nfont: Georgia\nbackground: none\n---\n${body}`);
  assert.match(made.script, /^font "Georgia"\ntext /m);
  assert.match(made.script, /^background none$/m);
  const { text } = drawn(made.script);
  assert.equal(text.text, body);
  assert.equal(text.fontFamily, 'Georgia');
});

test('the fit measures with the measure given', () => {
  const wide: TypeMeasure = { ...HEADLESS_MEASURE, id: 'twice', width: (text, font) => 2 * HEADLESS_MEASURE.width(text, font) };
  const built = markdownScript('Widgets and Gadgets');
  const twice = markdownScript('Widgets and Gadgets', { measure: wide });
  assert.ok(twice.page.width - 80 > 1.9 * (built.page.width - 80), `${twice.page.width} against ${built.page.width}`);
  assert.equal(twice.page.height, built.page.height);
});

test('drawMarkdown draws with the measure it fitted with, so a text that fits is drawn on its page', () => {
  // A face half again as wide: the built-in face breaks the lines where this one would not.
  const wide: TypeMeasure = { ...HEADLESS_MEASURE, id: 'wide', width: (text, font) => 1.5 * HEADLESS_MEASURE.width(text, font) };
  const source = '---\npage: 300 400\nbackground: none\n---\n- Widgets from Acme Corp\n- Gadgets from Contoso\n- Sprockets from Northwind Traders';
  const baselines = (svg: string): number[] => [...new Set([...svg.matchAll(/<tspan x="[\d.]+" y="([\d.]+)"/g)].map((m) => Number(m[1])))];
  const built = drawMarkdown(source, { margin: 20 });
  const fitted = drawMarkdown(source, { margin: 20, measure: wide });
  assert.deepEqual([built.diagnostics, fitted.diagnostics], [[], []]);
  const run = evaluate(fitted.script);
  const lines = layoutType(run.book.sketches[0].strokes.find((stroke) => stroke.tool === 'text')!, wide).lines.length;
  assert.equal(baselines(fitted.svg).length, lines, 'one baseline a line the wide face lays out');
  assert.ok(baselines(fitted.svg).length > baselines(built.svg).length, 'more lines than the built-in face breaks it into');
  assert.equal(drawMarkdown(source, { margin: 20, measure: HEADLESS_MEASURE }).svg, built.svg, 'the built-in measure draws what no measure does');
});

test("inks reach every part: the text's in the script, as its own color and textconfig lines; the rules, the panel and code's accents in the drawing", () => {
  const inks = {
    text: '#414143',
    heading: '#0b3d91',
    rule: '#8a8f98',
    code: '#7a1f00',
    codeHighlight: '#fdf2e9',
    codeText: '#102030',
    panel: '#e8eef5',
    codeColors: { keyword: '#5b2a86' },
    quote: '#5a4a3a',
    link: '#00607a',
  };
  const source = '---\npage: 480\nbackground: none\n---\n## Acme Corp\n\nPick `one`, or [all](https://example.com).\n\n> Quoted\n\n```js\nconst total = 1;\n```';
  const made = markdownScript(source, { inks, codeFont: 'Georgia' });
  const lines = made.script.split('\n');
  assert.ok(lines.includes('color #414143'));
  assert.ok(lines.includes('textconfig "Markdown Heading 2" face "Bold" color #0b3d91'), 'a heading keeps its bold');
  assert.ok(lines.includes('textconfig "Markdown Code" highlight #fdf2e9 family "Georgia" color #7a1f00'), lines.join('\n'));
  assert.ok(lines.includes('textconfig "Markdown Code Block" family "Georgia" color #102030'));
  assert.ok(lines.includes('textconfig "Markdown Quote" color #5a4a3a'));
  assert.ok(lines.includes('textconfig "Markdown Link" underline color #00607a'), 'a link keeps its line');
  assert.ok(lines.findIndex((line) => line.startsWith('text ')) > lines.findIndex((line) => line.startsWith('textconfig')), 'every ink comes before the text');
  assert.doesNotMatch(made.script, /#8a8f98|#e8eef5|#5b2a86/, 'the rule, the panel and the accents have no word in the script');

  const result = drawMarkdown(source, { inks, codeFont: 'Georgia' });
  assert.deepEqual([result.ok, result.diagnostics], [true, []]);
  assert.equal(result.script, made.script);
  const fills = new Set([...result.svg.matchAll(/fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]));
  for (const ink of ['#414143', '#0b3d91', '#8a8f98', '#7a1f00', '#fdf2e9', '#e8eef5', '#5b2a86', '#5a4a3a', '#00607a']) assert.ok(fills.has(ink), `${ink} is drawn`);
  for (const own of ['#1f2328', '#d0d7de', '#f6f8fa', '#eff1f3', '#cf222e', '#57606a', '#0969da']) assert.ok(!fills.has(own), `Markdown Flow's own ${own} is not`);
  assert.match(result.svg, /<path d="[^"]*C[^"]*Z" fill="#e8eef5"\/>/, 'the panel in its ink');

  // A panel alone takes code's accents for it: a dark panel, Napkin Dark's.
  const dark = drawMarkdown(source, { inks: { panel: '#1c2128' } }).svg;
  assert.match(dark, /fill="#ff7b72">const</, "Napkin Dark's keyword on a dark panel");
  // And with no inks, nothing moves.
  assert.equal(drawMarkdown(source).svg, drawMarkdown(source, { inks: {} }).svg);
  assert.equal(markdownScript(source).script, markdownScript(source, { inks: {} }).script);
});

test('an ink that is not a color, a role that is not one, or a code face with no name is thrown', () => {
  assert.throws(() => drawMarkdown('Hi', { inks: { panel: 'not a color' } }), /drawMarkdown: inks\.panel is not a color/);
  assert.throws(() => markdownScript('Hi', { inks: { text: 'nope' } }), /markdownScript: inks\.text is not a color/);
  assert.throws(() => drawMarkdown('Hi', { inks: { codeColors: { variable: '#000000' } as never } }), /inks\.codeColors\.variable is not an accent role/);
  assert.throws(() => drawMarkdown('Hi', { codeFont: ' ' }), /codeFont names no family/);
});

test("a Markdown file's SVG placed in a composition keeps every word as text", async () => {
  const { createComposition, placeBrand } = await import('../src/core/graphic-design/index.js');
  const { svg } = drawMarkdown('---\npage: 480 320\nbackground: none\n---\n## Acme Corp\n\nWidgets *up*, gadgets `steady`.\n\n- One\n- Two');
  const page = createComposition({ width: 480, height: 320 });
  const placed = placeBrand(page, { x: 0, y: 0, width: 480, height: 320 }, { kind: 'vector', svg }, { name: 'notes' });
  assert.deepEqual([placed.mode, placed.notes], ['vector', []]);
  const out = page.toSVG();
  for (const word of ['Acme Corp', 'Widgets ', 'up', 'steady', 'One', 'Two']) assert.match(out, new RegExp(`<text[^>]*><tspan[^>]*>${word}</tspan></text>`), word);
  assert.match(out, /font-weight="700"[^>]*><tspan[^>]*>Acme Corp/, 'the heading stays bold');
  assert.match(out, /font-style="italic"[^>]*><tspan[^>]*>up</, 'the emphasis stays italic');
});

test("an import is the marks the file's page holds, where it holds them, for a new layer named after the file", () => {
  // Raw Data, a fixed page with a background: the paper's rectangle at the top-left, then the area text at the margin.
  const raw = markdownImportMarks(NOTES, { fileName: 'notes.md', mode: 'raw' });
  assert.equal(raw.layerName, 'notes.md');
  assert.deepEqual(raw.page, { width: 480, height: 320 });
  assert.deepEqual(raw.diagnostics, []);
  assert.deepEqual(raw.marks.map((mark) => mark.tool === 'text' ? 'text' : 'rect'), ['rect', 'text'], 'the paper under the text');
  const [paper, text] = raw.marks;
  assert.deepEqual([paper.fill, paper.noStroke], ['#ffffff', true]);
  const box = strokeBounds(paper)!;
  assert.deepEqual([box.minX, box.minY, box.maxX, box.maxY], [0, 0, 480, 320], 'the page\'s size at its top-left');
  assert.deepEqual([text.text, text.points[0].x, text.points[0].y, text.fontSize, text.typeset?.flow, text.typeset?.kind], [NOTES_BODY, 40, 40, 16, 'markdown', 'area']);
  assert.equal(text.link, undefined, 'a copy of its own');
  assert.ok(raw.marks.every((mark) => mark.layer === undefined), 'on no layer yet');
  assert.equal(drawn(markdownScript(NOTES).script).text.typeset?.frame?.anchors[1].p.x, text.typeset?.frame?.anchors[1].p.x, 'the frame a drawn page gives it');

  // Linked: the same marks, the text carrying its file and the body its copy.
  const linked = markdownImportMarks(NOTES, { fileName: 'notes.md', mode: 'linked', href: 'notes.md' });
  const followed = linked.marks.find((mark) => mark.tool === 'text')!;
  assert.deepEqual([followed.link, followed.text], [{ href: 'notes.md', kind: 'markdown' }, NOTES_BODY]);
  assert.throws(() => markdownImportMarks(NOTES, { fileName: 'notes.md', mode: 'linked' }), /needs the href/);

  // No front matter: point type at the margin, no paper; size and font from the front matter set the text's own.
  const loose = markdownImportMarks('## Acme Corp\n\n- Widgets up', { fileName: 'brief.markdown', mode: 'raw' });
  assert.equal(loose.layerName, 'brief.markdown');
  assert.deepEqual(loose.marks.map((mark) => [mark.tool, mark.typeset?.kind ?? null]), [['text', 'point']]);
  const styled = markdownImportMarks('---\npage: 300\nsize: 20\nfont: Georgia\nmargin: 10\nbackground: none\n---\nWidgets', { fileName: 'notes.md', mode: 'raw' });
  const set = styled.marks[0];
  assert.deepEqual([styled.marks.length, set.fontSize, set.fontFamily, set.points[0].x, set.typeset?.kind], [1, 20, 'Georgia', 10, 'area'], 'a transparent page takes no rectangle');
  assert.equal(styled.page.width, 300);
  const warned = markdownImportMarks('---\ncolour: red\n---\nWidgets', { fileName: 'notes.md', mode: 'raw' });
  assert.deepEqual(warned.diagnostics.map((d) => [d.line, d.code]), [[2, 'front-matter-key']]);
});

test('Generate Script from a Markdown file writes the script it becomes, its front matter\'s problems as notes', () => {
  const generated = markdownFileScript('---\ncolour: red\npage: 300 200\n---\n## Acme Corp', 'notes.md', 'notes');
  assert.equal(generated.source, 'notes.md');
  assert.match(generated.text, /^# Written by napkin-sketch from notes\.md\.\n# notes\.md line 2: `colour` is not a front matter key\..*\nnapkin 1\npage 300 200\n/);
  assert.equal(generated.notes.length, 1);
  assert.deepEqual(generated.stats, { instructions: 3, marks: 1, layers: 1, pages: 1 });
  assert.equal(evaluate(generated.text).ok, true);
});
