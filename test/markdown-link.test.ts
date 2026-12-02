/**
 * A linked Markdown text followed (core/markdown-link.ts): read again, it
 * takes its file's new body and frame, and its paper the new size and color,
 * added and taken away as the background comes and goes; what the front
 * matter does not name stays as the person left it. A file that cannot be
 * read keeps the last copy; the book given is never changed; the writer
 * writes a linked text as its copy under a `linked:` comment.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { followMarkdownFile, followMarkdownPage, isMarkdownPaper, markdownLinkHrefs, markdownPaperOf, refreshMarkdownLinks } from '../src/core/markdown-link.js';
import { markdownImportMarks } from '../src/core/script/markdown-file.js';
import { formatScript, sketchToInstructions } from '../src/core/script/index.js';
import { strokeBounds } from '../src/core/bounds.js';
import { createSketch, createSketchBook, type Stroke } from '../src/core/types.js';
import '../src/markdown/core.js';

const NOTES = '---\npage: 480 320\nbackground: "#ffffff"\n---\n## Acme Corp\n\n- Widgets up';

/** notes.md imported as Linked, on a layer: its paper and its text. */
function imported(source = NOTES, layer = 'ly_notes'): { paper: Stroke | null; text: Stroke; strokes: Stroke[] } {
  const marks = markdownImportMarks(source, { fileName: 'notes.md', mode: 'linked', href: 'notes.md' }).marks.map((mark) => ({ ...mark, layer }));
  return { paper: marks.find((mark) => mark.tool !== 'text') ?? null, text: marks.find((mark) => mark.tool === 'text')!, strokes: marks };
}

/** A mark moved, as a person drags it: its points and its path. */
function dragged(stroke: Stroke, dx: number, dy: number): Stroke {
  return {
    ...stroke,
    points: stroke.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
    ...(stroke.vector ? { vector: { ...stroke.vector, anchors: stroke.vector.anchors.map((a) => ({ ...a, p: { x: a.p.x + dx, y: a.p.y + dy } })) } } : {}),
  };
}

/** A mark's box, rounded. */
function box(stroke: Stroke): number[] {
  const b = strokeBounds(stroke)!;
  return [b.minX, b.minY, b.maxX, b.maxY].map((n) => Math.round(n));
}

test('a linked import is a text and its paper, both following the file; the paper is found by its link and its layer', () => {
  const { paper, text, strokes } = imported();
  assert.deepEqual([text.link, paper?.link], [{ href: 'notes.md', kind: 'markdown' }, { href: 'notes.md', kind: 'markdown' }]);
  assert.equal(isMarkdownPaper(paper!), true);
  assert.equal(isMarkdownPaper(text), false);
  assert.equal(markdownPaperOf(strokes, text), paper);
  assert.equal(markdownPaperOf([...strokes.map((s) => (s === paper ? { ...s, layer: 'elsewhere' } : s))], text), null, 'a paper on another layer is not its');
  assert.deepEqual(markdownLinkHrefs([...strokes, ...strokes]), ['notes.md'], 'each file once, the paper not counted');
  assert.equal(followMarkdownFile(text, paper, NOTES).changed, false, 'the same file changes nothing');
});

test('read again, the text takes the new body and frame where it was moved to, and the paper the new size and color where it was', () => {
  const { paper, text } = imported();
  const movedText = dragged({ ...text, color: '#c0392b' }, 100, 50);
  const movedPaper = dragged(paper!, 100, 50);
  const next = followMarkdownFile(movedText, movedPaper, '---\npage: 600 400\nbackground: "#f6f8fa"\nsize: 20\n---\n## Acme Corp\n\n- Gadgets steady');
  assert.equal(next.changed, true);
  assert.equal(next.text.text, '## Acme Corp\n\n- Gadgets steady');
  assert.deepEqual(next.text.points[0], movedText.points[0], 'where it was moved to');
  assert.equal(next.text.color, '#c0392b', 'its own color stays');
  assert.equal(next.text.fontSize, 20, 'a size the front matter names');
  assert.equal(next.text.id, text.id);
  assert.equal(next.text.typeset?.frame?.anchors[1].p.x, 520, 'the frame the new page gives it: 600 less the margins');
  assert.deepEqual(next.text.link, text.link);
  assert.equal(next.paper?.id, paper!.id, 'the same paper, made over');
  assert.deepEqual(box(next.paper!), [100, 50, 700, 450], 'the new size, at its own place');
  assert.equal(next.paper?.fill, '#f6f8fa');
  assert.equal(next.removed, null);

  // A size the front matter stops naming, or never named, stays as the text has it.
  const unnamed = followMarkdownFile({ ...text, fontSize: 30 }, paper, '---\npage: 480 320\nbackground: "#ffffff"\n---\n## Acme Corp');
  assert.equal(unnamed.text.fontSize, 30);
});

test('a page with no width makes it point type; a background that goes takes the paper, and one that comes brings one', () => {
  const { paper, text } = imported();
  const loose = followMarkdownFile(text, paper, '## Acme Corp');
  assert.deepEqual([loose.text.typeset?.kind, loose.text.typeset?.frame, loose.paper, loose.removed?.id], ['point', undefined, null, paper!.id]);
  const bare = imported('## Acme Corp');
  assert.equal(bare.paper, null);
  const movedText = dragged(bare.text, 30, 20);
  const back = followMarkdownFile(movedText, null, NOTES);
  assert.ok(back.paper && back.paper.id !== movedText.id && back.paper.layer === movedText.layer);
  assert.deepEqual(box(back.paper!), [30, 20, 510, 340], 'the margin up and to the left of the text, as an import puts it');
  assert.deepEqual(back.paper!.link, { href: 'notes.md', kind: 'markdown' });
});

test("a page's texts follow their files; one that cannot be read keeps its copy, and one not asked about is left alone", () => {
  const notes = imported(NOTES, 'ly_a');
  const brief = { ...imported('## Widgets', 'ly_b').text, link: { href: 'brief.md', kind: 'markdown' as const } };
  const plain: Stroke = { id: 'plain', tool: 'pen', color: '#000', width: 1, points: [{ x: 0, y: 0 }] };
  const strokes = [plain, ...notes.strokes, brief];
  const read = followMarkdownPage(strokes, (href) => (href === 'notes.md' ? '## Acme Corp\n\nNew' : null));
  assert.equal(read.changed, true);
  assert.deepEqual(read.missing, ['brief.md']);
  assert.deepEqual(read.strokes.map((s) => s.id), ['plain', notes.text.id, brief.id], 'the paper gone with its background, the order kept');
  assert.equal(read.strokes[1].text, '## Acme Corp\n\nNew');
  assert.equal(read.strokes[2], brief, 'the missing file\'s text keeps its last copy');
  const back = followMarkdownPage(read.strokes, (href) => (href === 'notes.md' ? NOTES : undefined));
  assert.deepEqual(back.missing, []);
  assert.deepEqual(back.strokes.map((s) => (s.tool === 'text' || s.id === 'plain' ? s.id : isMarkdownPaper(s) ? 'paper' : '?')), ['plain', 'paper', notes.text.id, brief.id], 'a new paper just under its text');
  assert.equal(followMarkdownPage(strokes, () => undefined).changed, false);
});

test('refreshMarkdownLinks reads every page through the resolver, says what it could not read, and leaves the book given alone', () => {
  const book = createSketchBook('acme', 'front');
  const page = book.sketches[0];
  page.strokes = imported().strokes.map((s) => ({ ...s, layer: page.layers[0].id }));
  const second = createSketch('back');
  second.strokes = [{ ...imported('## Widgets').text, layer: second.layers[0].id, link: { href: 'gone.md', kind: 'markdown' } }];
  book.sketches.push(second);
  const before = JSON.stringify(book);
  const warnings: string[] = [];
  const encoder = new TextEncoder();
  const fresh = refreshMarkdownLinks(
    book,
    (href) => (href === 'notes.md' ? { bytes: encoder.encode('﻿## Acme Corp\n\n- Gadgets'), mediaType: 'text/markdown' } : null),
    { onWarning: (message) => warnings.push(message) },
  );
  assert.equal(JSON.stringify(book), before, 'the book given is not changed');
  assert.equal(fresh.sketches[0].strokes.find((s) => s.tool === 'text')?.text, '## Acme Corp\n\n- Gadgets', 'its byte order mark left off');
  assert.equal(fresh.sketches[1], book.sketches[1], 'a page with nothing read is the same page');
  assert.deepEqual(warnings, ['page "back": linked Markdown file "gone.md" could not be read, so its last copy was drawn']);
  assert.equal(refreshMarkdownLinks(book, () => null, {}).sketches[0], book.sketches[0], 'nothing read, nothing changed');
});

test('the writer writes a linked text as the copy it holds, its file named in a comment above it', () => {
  const sketch = createSketch('front');
  sketch.strokes = imported().strokes.map((s) => ({ ...s, layer: sketch.layers[0].id }));
  const written = sketchToInstructions(sketch, { decimals: null });
  const text = formatScript(written.script, { comments: written.comments });
  assert.match(text, /^# linked: notes\.md\ntext "## Acme Corp\\n\\n- Widgets up" at 40 40 /m);
  assert.doesNotMatch(formatScript(sketchToInstructions(createSketch('empty')).script), /linked:/);
});
