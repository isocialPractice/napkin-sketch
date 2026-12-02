/**
 * A linked Markdown text, followed: read again from its file, with no DOM.
 *
 * A Markdown file imported as Linked (core/script/markdown-file.ts
 * `markdownImportMarks`) is a Markdown Flow text holding the file's body as
 * its last copy, and, when the front matter gives a background, a paper
 * rectangle under it, both carrying `link: { href, kind: 'markdown' }`. Read
 * again, the file gives the text its new body and its frame - area type the
 * page's width less the margins, or point type with no page - and the paper
 * its new size and color; a paper is added when a background appears and
 * taken away when it goes. What the front matter does not name stays as the
 * person left it: where the text and its paper were moved to, their layer,
 * and their style, the text's size and font among them unless the front
 * matter now gives them.
 *
 * The host reads the file: the app's main process, or for outputs a
 * {@link LinkResolver} - the one linked pictures are drawn through.
 * {@link refreshMarkdownLinks} gives a book with every linked text read
 * again, its last copy kept where the file cannot be read.
 */

import type { LinkResolver } from './link.js';
import { isMarkdownLink, linkName } from './link.js';
import { markdownImportMarks, readMarkdownFile } from './script/markdown-file.js';
import type { Diagnostic } from './script/instructions.js';
import type { TypeMeasure } from './type/measure.js';
import { withTypeset } from './type/model.js';
import { createId, type SketchBook, type Sketch, type Stroke } from './types.js';

/** True when a stroke is a linked Markdown text's paper: a mark that is no text, linked to a Markdown file. */
export function isMarkdownPaper(stroke: Stroke): boolean {
  return stroke.tool !== 'text' && stroke.tool !== 'image' && stroke.link?.kind === 'markdown';
}

/** A linked text's paper: the mark on its layer, no text, linked to the same file; null when it has none. */
export function markdownPaperOf(strokes: readonly Stroke[], text: Stroke): Stroke | null {
  const href = text.link?.href;
  if (href === undefined) return null;
  return strokes.find((stroke) => stroke !== text && isMarkdownPaper(stroke) && stroke.link!.href === href && stroke.layer === text.layer) ?? null;
}

/** The files a set of strokes follows: each linked text's href, once, in order. */
export function markdownLinkHrefs(strokes: readonly Stroke[]): string[] {
  const hrefs: string[] = [];
  for (const stroke of strokes) if (isMarkdownLink(stroke) && !hrefs.includes(stroke.link!.href)) hrefs.push(stroke.link!.href);
  return hrefs;
}

/** A mark moved by `dx`, `dy`: its points, and its path's anchors and handles. */
function moved(stroke: Stroke, dx: number, dy: number): Stroke {
  if (dx === 0 && dy === 0) return stroke;
  const at = (p: { x: number; y: number }): { x: number; y: number } => ({ x: p.x + dx, y: p.y + dy });
  return {
    ...stroke,
    points: stroke.points.map((p) => ({ ...p, ...at(p) })),
    ...(stroke.vector
      ? {
          vector: {
            ...stroke.vector,
            anchors: stroke.vector.anchors.map((a) => ({ ...a, p: at(a.p), ...(a.hIn ? { hIn: at(a.hIn) } : {}), ...(a.hOut ? { hOut: at(a.hOut) } : {}) })),
          },
        }
      : {}),
  };
}

/** What a linked text and its paper become when their file reads anew. */
export interface MarkdownFollow {
  /** The text as the file now gives it: its id, its layer and its place kept. */
  text: Stroke;
  /** Its paper as the file now gives it - the one it had, made over, or a new one - or null when the file gives none. */
  paper: Stroke | null;
  /** The paper it had, when the file now gives none. */
  removed: Stroke | null;
  /** Whether anything changed. */
  changed: boolean;
  /** What the front matter could not use, at the file's lines. */
  diagnostics: Diagnostic[];
}

/**
 * A linked text and its paper as `source`, the file's text now, gives them.
 * The text takes the new body and the frame the front matter's page gives
 * it; its size and font only when the front matter names them; everything
 * else - where it is, its color, its effects, its layer - stays. The paper
 * takes the new size and color where it was; a new one goes the margin up
 * and to the left of the text, where an import would have put it.
 */
export function followMarkdownFile(text: Stroke, paper: Stroke | null, source: string, options: { measure?: TypeMeasure } = {}): MarkdownFollow {
  const href = text.link!.href;
  const file = readMarkdownFile(source);
  const made = markdownImportMarks(source, { fileName: linkName(href), mode: 'linked', href, measure: options.measure });
  const madeText = made.marks.find((mark) => mark.tool === 'text')!;
  const madePaper = made.marks.find((mark) => mark.tool !== 'text') ?? null;
  // The text: the new body and frame, at its own place.
  const spec = text.typeset ?? { kind: 'point' as const };
  const frame = madeText.typeset?.kind === 'area' ? madeText.typeset.frame : undefined;
  const { frame: _frame, ...rest } = spec;
  const named = (key: 'size' | 'font'): boolean => file.given.includes(key);
  const next = withTypeset(
    {
      ...text,
      text: madeText.text,
      ...(named('size') ? { fontSize: madeText.fontSize } : {}),
      ...(named('font') ? { fontFamily: madeText.fontFamily } : {}),
    },
    { ...rest, kind: frame ? 'area' : 'point', ...(frame ? { frame } : {}), flow: 'markdown' },
  );
  // The paper: made over where it was, or new beside the text, or gone.
  let nextPaper: Stroke | null = null;
  if (madePaper) {
    const anchor = text.points[0] ?? { x: 0, y: 0 };
    const madeAt = madeText.points[0] ?? { x: 0, y: 0 };
    const from = madePaper.points[0] ?? { x: 0, y: 0 };
    const to = paper ? (paper.points[0] ?? from) : { x: anchor.x - madeAt.x + from.x, y: anchor.y - madeAt.y + from.y };
    const shaped = moved(madePaper, to.x - from.x, to.y - from.y);
    nextPaper = paper
      ? { ...paper, points: shaped.points, ...(shaped.vector ? { vector: shaped.vector } : {}), fill: shaped.fill, noStroke: shaped.noStroke }
      : { ...shaped, id: createId('st'), layer: text.layer };
  }
  const removed = !madePaper && paper ? paper : null;
  // What a reading can change, compared: the rest is the text's and the paper's own, and stays.
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  const textSays = (s: Stroke): unknown[] => [s.text, s.typeset?.kind, s.typeset?.frame ?? null, s.fontSize, s.fontFamily];
  const paperSays = (s: Stroke | null): unknown[] => (s ? [s.points.map((p) => [p.x, p.y]), s.vector?.anchors ?? null, s.fill ?? null] : []);
  const changed = !same(textSays(next), textSays(text)) || !same(paperSays(nextPaper), paperSays(paper)) || removed !== null;
  return { text: next, paper: nextPaper, removed, changed, diagnostics: made.diagnostics };
}

/**
 * A page's marks with each linked Markdown text, and its paper, read again:
 * `read` gives a file's text by its href, or null when it cannot be read,
 * and then the text keeps its last copy - or undefined for a file not read
 * this time, whose texts are left as they are. The marks come back in their order,
 * a new paper just under its text; `changed` says whether any did, and
 * `missing` which files could not be read.
 */
export function followMarkdownPage(
  strokes: readonly Stroke[],
  read: (href: string) => string | null | undefined,
  options: { measure?: TypeMeasure } = {},
): { strokes: Stroke[]; changed: boolean; missing: string[] } {
  const missing: string[] = [];
  const texts = new Map<string, string | null | undefined>();
  const replaced = new Map<Stroke, Stroke>();
  const before = new Map<Stroke, Stroke>();
  const gone = new Set<Stroke>();
  let changed = false;
  for (const text of strokes) {
    if (!isMarkdownLink(text)) continue;
    const href = text.link!.href;
    if (!texts.has(href)) texts.set(href, read(href));
    const source = texts.get(href);
    if (source === undefined) continue;
    if (source === null) {
      if (!missing.includes(href)) missing.push(href);
      continue;
    }
    const paper = markdownPaperOf(strokes, text);
    const follow = followMarkdownFile(text, paper, source, options);
    if (!follow.changed) continue;
    changed = true;
    replaced.set(text, follow.text);
    if (paper && follow.paper) replaced.set(paper, follow.paper);
    else if (!paper && follow.paper) before.set(text, follow.paper);
    if (follow.removed) gone.add(follow.removed);
  }
  if (!changed) return { strokes: [...strokes], changed: false, missing };
  const out: Stroke[] = [];
  for (const stroke of strokes) {
    if (gone.has(stroke)) continue;
    const under = before.get(stroke);
    if (under) out.push(under);
    out.push(replaced.get(stroke) ?? stroke);
  }
  return { strokes: out, changed: true, missing };
}

/**
 * A book with every linked Markdown text read again through `resolver` - the
 * one linked pictures are drawn through - as {@link followMarkdownPage}
 * does. A file that cannot be read keeps its text's last copy, and is said
 * once a page through `onWarning`. The book given is not changed.
 */
export function refreshMarkdownLinks(
  book: SketchBook,
  resolver: LinkResolver,
  options: { measure?: TypeMeasure; onWarning?: (message: string) => void } = {},
): SketchBook {
  const decoder = new TextDecoder();
  const read = (href: string): string | null => {
    const file = resolver(href);
    return file ? decoder.decode(file.bytes).replace(/^﻿/, '') : null;
  };
  let changed = false;
  const sketches: Sketch[] = book.sketches.map((sketch) => {
    const followed = followMarkdownPage(sketch.strokes, read, { measure: options.measure });
    for (const href of followed.missing) {
      options.onWarning?.(`page "${sketch.name}": linked Markdown file "${href}" could not be read, so its last copy was drawn`);
    }
    if (!followed.changed) return sketch;
    changed = true;
    return { ...sketch, strokes: followed.strokes };
  });
  return changed ? { ...book, sketches } : book;
}
