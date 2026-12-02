/**
 * A Markdown file as a drawing: its front matter read into a page, and its
 * body set as one Markdown Flow text (core/type/markdown-flow.ts) on it.
 *
 * A file may open with front matter - a `---` line, `key: value` lines, and a
 * closing `---` or `...` line - which gives the page (`page: 480 320`), its
 * paper (`background: #ffffff`), and the text's size, margin and font. The
 * keys are read here, not by a YAML reader: each line is one key and its
 * value, a value may be quoted, and an unquoted `#ffffff` is the color, where
 * YAML would read a comment. Anything else is said as a warning and passed
 * over, and the file still draws.
 *
 * The body is laid out three ways. With a page's width and height, it is area
 * type the page's width less the margins, and the page cuts what runs past its
 * bottom. With a width alone, the page's height fits the text. With no page,
 * it is point type - only the file's own newlines break a line - and the page
 * fits the text both ways. The fit lays the text out once with the measure it
 * is given, the built-in face's unless the host has another, and rounds up to
 * whole pixels.
 *
 * {@link markdownScript} writes it all as a napkin script, by the object form
 * and the formatter, so a value from the file is read before it is placed and
 * never pasted into script text. {@link drawMarkdown} draws that script as
 * SVG. Every diagnostic is at a line of the Markdown file: the front matter's
 * at its key's line, and what running the script reports at the body's first
 * line, since the whole body is one text. The text renders as Markdown only
 * once a lexer is registered, which `napkin-sketch/markdown`, the app and the
 * command line do.
 *
 * {@link markdownImportMarks} gives the same page as the marks the app
 * imports onto a layer of their own: the paper as a rectangle, and the text,
 * linked to its file or a copy of its own.
 */

import { strokeBounds } from '../bounds.js';
import { isLengthUnit, toPx } from '../units.js';
import { ACCENT_THEMES, type AccentRole } from '../type/accents.js';
import { MARKDOWN_CONFIG_NAMES, MARKDOWN_THEME, withMarkdownLook, type MarkdownConfigKey } from '../type/markdown-flow.js';
import { HEADLESS_MEASURE, type TypeMeasure } from '../type/measure.js';
import { TYPE_LIMITS, type CharAttrs } from '../type/model.js';
import { makeDiagnostic, suggest } from './diagnostics.js';
import { drawSvgMeasured, type DrawSvgOptions, type DrawSvgResult } from './draw.js';
import { evaluate } from './evaluate.js';
import { formatScript } from './format.js';
import { SCRIPT_VERSION, type Diagnostic, type DiagnosticCode, type Instruction, type TextConfigInstruction } from './instructions.js';
import { createId, type Stroke } from '../types.js';
import { isColor, readLengthLiteral } from './values.js';

/** How a Markdown file is read: defaults for what its front matter leaves out, and what the fit measures with. */
export interface MarkdownFileOptions {
  /** The text's size when the front matter gives none: 16 unless given. */
  size?: number;
  /** The margin on every side when the front matter gives none: 40 unless given. */
  margin?: number;
  /** What the fit measures with: the built-in face's, as the command line's, unless given. The app passes its own. */
  measure?: TypeMeasure;
}

/**
 * The inks a Markdown file is drawn in, over Markdown Flow's own, so a
 * caller's palette reaches every part of it. Each is a color as a script
 * takes one, and each is optional: one not given keeps Markdown Flow's.
 */
export interface MarkdownInks {
  /** The text: paragraphs, list items and their markers, tables. */
  text?: string;
  /** Every heading, levels 1 to 6. */
  heading?: string;
  /** The rule under headings 1 and 2, a quote's bar, and a horizontal rule. */
  rule?: string;
  /** Inline code's characters. */
  code?: string;
  /** Inline code's background. */
  codeHighlight?: string;
  /** A code block's characters, where its accent colors none. */
  codeText?: string;
  /** A code block's panel. */
  panel?: string;
  /** A code block's accent colors, by role. A role not given keeps the accent theme's: the one for `panel` when it is given. */
  codeColors?: Partial<Record<AccentRole, string>>;
  /** A quote's text. */
  quote?: string;
  /** A link's text. */
  link?: string;
}

/** How {@link markdownScript} and {@link drawMarkdown} set a Markdown file: what the fit measures with, and its inks and code face. */
export interface MarkdownScriptOptions extends MarkdownFileOptions {
  /**
   * The inks it is drawn in. `text`, `heading`, `code`, `codeHighlight`,
   * `codeText`, `quote` and `link` are written into the script, as its own
   * `color` and `textconfig` lines; `rule`, `panel` and `codeColors` have
   * no word in the script, so `drawMarkdown` draws them and the script
   * leaves them out.
   */
  inks?: MarkdownInks;
  /** The family code is set in, inline and in blocks: Markdown Flow's monospace list unless given. Written into the script, and fitted with. */
  codeFont?: string;
}

/** A Markdown file read: its body, and what its front matter gives, every length in pixels. */
export interface MarkdownFile {
  /** What is set as the text: everything after the front matter, its trailing blank lines left off, its line ends `\n`. */
  body: string;
  /** The body's first line in the file, 1-based. */
  bodyLine: number;
  /** The page's width, and its height when the front matter gives one; null with no `page`. */
  page: { width: number; height: number | null } | null;
  /** The page's color, or `none` for a transparent page; null for the page's default paper. */
  background: string | null;
  size: number;
  margin: number;
  /** The family the text is set in; null for the script's default. */
  font: string | null;
  /** The keys the front matter gives and reads, each once, in the order first given. */
  given: FrontMatterKey[];
  /** What the front matter could not use, each at its line in the file. */
  diagnostics: Diagnostic[];
}

/** A Markdown file as a napkin script: the script, what was said of the file, and the page it draws, in pixels. */
export interface MarkdownScript {
  script: string;
  diagnostics: Diagnostic[];
  page: { width: number; height: number };
  /** The body's first line in the file: where what running the script reports belongs. */
  bodyLine: number;
}

/** The text's size and margin when neither the front matter nor the caller gives one. */
export const MARKDOWN_FILE_DEFAULTS = { size: 16, margin: 40 } as const;

/** The keys front matter takes, in the order they are listed. */
export const FRONT_MATTER_KEYS = ['page', 'background', 'size', 'margin', 'font'] as const;

/** A key front matter takes. */
export type FrontMatterKey = (typeof FRONT_MATTER_KEYS)[number];

const FENCE_OPEN = /^---[ \t]*$/;
const FENCE_CLOSE = /^(?:---|\.\.\.)[ \t]*$/;
const KEY_LINE = /^([A-Za-z][A-Za-z0-9_-]*)[ \t]*:(?:[ \t]+(.*?))?[ \t]*$/;

/** A diagnostic at a line of the file. */
function at(code: DiagnosticCode, message: string, line: number): Diagnostic {
  return makeDiagnostic(code, message, { line });
}

/** A value as written: unquoted from single or double quotes, or cut at a comment a space before a `#`. */
function unquote(raw: string): string {
  const value = raw.trim();
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1).replace(/\\(["\\])/g, '$1');
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'");
  return value.replace(/\s+#.*$/, '');
}

/** A length as the script reads one - a number, with `px`, `in`, `mm` or `pt` - in pixels; null when it does not read. */
function lengthOf(text: string): number | null {
  const literal = readLengthLiteral(text);
  if (!literal) return null;
  if (literal.unit === null) return literal.value;
  return isLengthUnit(literal.unit) ? toPx(literal.value, literal.unit) : null;
}

/**
 * Reads a Markdown file: its front matter, when its first line is `---` and a
 * later line is `---` or `...`, and its body. A byte order mark is passed
 * over and every line end is read as `\n`. What the front matter does not
 * give is the caller's default, else 16 for the size and 40 for the margin.
 */
export function readMarkdownFile(source: string, options: MarkdownFileOptions = {}): MarkdownFile {
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const diagnostics: Diagnostic[] = [];
  const file: MarkdownFile = {
    body: '',
    bodyLine: 1,
    page: null,
    background: null,
    size: options.size ?? MARKDOWN_FILE_DEFAULTS.size,
    margin: options.margin ?? MARKDOWN_FILE_DEFAULTS.margin,
    font: null,
    given: [],
    diagnostics,
  };
  // Front matter: a fence on the first line and one after it; else the whole file is the body.
  const close = FENCE_OPEN.test(lines[0] ?? '') ? lines.findIndex((line, i) => i > 0 && FENCE_CLOSE.test(line)) : -1;
  const seen = new Map<FrontMatterKey, number>();
  for (let i = 1; i < close; i++) {
    const line = lines[i];
    const n = i + 1;
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    const m = KEY_LINE.exec(line);
    if (!m) {
      diagnostics.push(at('front-matter-key', `Front matter takes \`key: value\` lines, and \`${line.trim()}\` is not one; it is passed over.`, n));
      continue;
    }
    const name = m[1];
    if (!(FRONT_MATTER_KEYS as readonly string[]).includes(name)) {
      const meant = suggest(name, FRONT_MATTER_KEYS);
      diagnostics.push(at('front-matter-key', `\`${name}\` is not a front matter key${meant ? `; did you mean \`${meant}\`?` : '.'} The keys are ${FRONT_MATTER_KEYS.map((key) => `\`${key}\``).join(', ')}.`, n));
      continue;
    }
    const key = name as FrontMatterKey;
    if (seen.has(key)) diagnostics.push(at('front-matter-key', `\`${key}\` is given again here, after line ${seen.get(key)}; this one is used.`, n));
    seen.set(key, n);
    const said = diagnostics.length;
    readValue(file, key, unquote(m[2] ?? ''), n, diagnostics);
    if (diagnostics.length === said && !file.given.includes(key)) file.given.push(key);
  }
  const bodyFrom = close > 0 ? close + 1 : 0;
  const body = lines.slice(bodyFrom);
  while (body.length > 0 && body[body.length - 1].trim() === '') body.pop();
  file.body = body.join('\n');
  file.bodyLine = bodyFrom + 1;
  return file;
}

/** One front matter value, read into the file; one that does not read is said and the default kept. */
function readValue(file: MarkdownFile, key: FrontMatterKey, value: string, line: number, out: Diagnostic[]): void {
  const bad = (message: string): void => {
    out.push(at('front-matter-value', message, line));
  };
  switch (key) {
    case 'page': {
      const parts = value.split(/[\s,]+/).filter((part) => part !== '');
      const sides = parts.map(lengthOf);
      if (parts.length < 1 || parts.length > 2 || sides.some((side) => side === null || !(side > 0))) {
        bad(`\`page: ${value}\` does not read: give a width and a height, or a width alone, each more than 0 and in px, in, mm or pt (\`page: 480 320\`, \`page: 6in 4in\`). The page fits the text instead.`);
        return;
      }
      file.page = { width: sides[0]!, height: sides[1] ?? null };
      return;
    }
    case 'background':
      if (value.toLowerCase() === 'none') file.background = 'none';
      else if (isColor(value)) file.background = value;
      else bad(`\`background: ${value}\` is not a color: give one as a script does (\`#ffffff\`, \`white\`, \`rgb(255 255 255)\`), or \`none\`. The page keeps its own paper.`);
      return;
    case 'size': {
      const size = lengthOf(value);
      const { min, max } = TYPE_LIMITS.fontSize;
      if (size === null || size < min || size > max) bad(`\`size: ${value}\` is not a text size from ${round(min)} to ${round(max)} px; ${file.size} is used.`);
      else file.size = size;
      return;
    }
    case 'margin': {
      const margin = lengthOf(value);
      if (margin === null || margin < 0) bad(`\`margin: ${value}\` is not a length of 0 or more; ${file.margin} is used.`);
      else file.margin = margin;
      return;
    }
    case 'font':
      if (value === '') bad('`font:` names no family; the script\'s default is used.');
      else file.font = value;
      return;
  }
}

/** A number as a message shows it: to two places at most. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The script's instructions for a file: its page, its paper, its font, its inks and its one text, the text in area type `box` wide when given. */
function instructions(file: MarkdownFile, page: { width: number; height: number }, margin: number, box: number | null, set: SetIn = {}): Instruction[] {
  const script: Instruction[] = [{ verb: 'napkin', version: SCRIPT_VERSION }, { verb: 'page', width: page.width, height: page.height }];
  if (file.background !== null) script.push({ verb: 'background', color: file.background === 'none' ? null : file.background });
  if (file.font !== null) script.push({ verb: 'font', family: file.font });
  script.push(...inkLines(set));
  script.push({ verb: 'text', text: file.body, x: margin, y: margin, size: file.size, ...(box !== null ? { box } : {}), markdown: true });
  return script;
}

/** What a file is set in beyond its front matter: the inks and the code face a caller gives. */
type SetIn = Pick<MarkdownScriptOptions, 'inks' | 'codeFont'>;

/** The inks a script carries; `rule`, `panel` and `codeColors` it leaves to the draw. */
const SCRIPT_INKS = ['text', 'heading', 'code', 'codeHighlight', 'codeText', 'quote', 'link'] as const;

/**
 * Each ink and the code face as the script's own lines: `color` for the
 * text, and a `textconfig` for each Markdown configuration they touch. A
 * `textconfig` defines its configuration whole, so each carries what
 * Markdown Flow first makes it with - a heading's bold, code's face and
 * background - with the caller's over it. Nothing when nothing is given, so
 * the script is what it was.
 */
function inkLines({ inks = {}, codeFont }: SetIn): Instruction[] {
  const lines: Instruction[] = [];
  if (inks.text !== undefined) lines.push({ verb: 'color', color: inks.text });
  const config = (key: MarkdownConfigKey, over: Partial<CharAttrs>): void => {
    const a: Partial<CharAttrs> = { ...MARKDOWN_THEME.configs[key], ...over };
    const line: TextConfigInstruction = { verb: 'textconfig', name: MARKDOWN_CONFIG_NAMES[key] };
    if (a.fontStyle !== undefined) line.face = a.fontStyle;
    if (a.fontFamily !== undefined) line.family = a.fontFamily;
    if (a.highlight !== undefined) line.highlight = a.highlight;
    if (a.underline) line.underline = true;
    if (a.color !== undefined) line.color = a.color;
    lines.push(line);
  };
  const only = <T extends object>(fields: T): Partial<T> => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as Partial<T>;
  if (inks.heading !== undefined) for (const level of [1, 2, 3, 4, 5, 6]) config(`heading${level}` as MarkdownConfigKey, { color: inks.heading });
  const code = only({ color: inks.code, highlight: inks.codeHighlight, fontFamily: codeFont });
  if (Object.keys(code).length > 0) config('code', code);
  const block = only({ color: inks.codeText, fontFamily: codeFont });
  if (Object.keys(block).length > 0) config('codeBlock', block);
  if (inks.quote !== undefined) config('quote', { color: inks.quote });
  if (inks.link !== undefined) config('link', { color: inks.link });
  return lines;
}

/** The inks given, each checked: one that is not a color is a caller's mistake, and is thrown. */
function checkInks(inks: MarkdownInks | undefined, codeFont: string | undefined, where: string): void {
  if (codeFont !== undefined && codeFont.trim() === '') throw new TypeError(`${where}: codeFont names no family`);
  if (!inks) return;
  const each: Array<[string, string | undefined]> = [
    ...[...SCRIPT_INKS, 'rule', 'panel'].map((key): [string, string | undefined] => [key, inks[key as keyof MarkdownInks] as string | undefined]),
    ...Object.entries(inks.codeColors ?? {}).map(([role, color]): [string, string | undefined] => [`codeColors.${role}`, color]),
  ];
  for (const role of Object.keys(inks.codeColors ?? {})) {
    if (!(role in ACCENT_THEMES.light.colors)) throw new TypeError(`${where}: inks.codeColors.${role} is not an accent role; the roles are ${Object.keys(ACCENT_THEMES.light.colors).join(', ')}`);
  }
  for (const [key, color] of each) {
    if (color !== undefined && !isColor(color)) throw new TypeError(`${where}: inks.${key} is not a color: ${JSON.stringify(color)}`);
  }
}

/** Where a script's text reaches, laid out with `measure`: its bounds' right and bottom, or its anchor when it draws nothing. */
function reach(script: Instruction[], measure: TypeMeasure, margin: number): { right: number; bottom: number } {
  const run = evaluate(script, { timestamp: '1970-01-01T00:00:00.000Z' });
  const text = run.book.sketches[0]?.strokes.find((stroke) => stroke.tool === 'text');
  const bounds = text ? strokeBounds(text, measure) : null;
  return { right: bounds?.maxX ?? margin, bottom: bounds?.maxY ?? margin };
}

/** A Markdown file laid out: the file read, the page, the margin the text is at, the box it wraps in, and what was said. */
interface LaidOut {
  file: MarkdownFile;
  page: { width: number; height: number };
  margin: number;
  box: number | null;
  diagnostics: Diagnostic[];
  /** The inks and code face it is set in. */
  set: SetIn;
}

/**
 * A Markdown file laid out as its front matter says: a fixed page, a width
 * with the height fitted, or a page fitted both ways around point type. A
 * margin that leaves no room across a fixed width is said, and the default
 * margin used, or none when that leaves none either. Text that runs past a
 * fixed page's bottom is said with `markdown-overflow`.
 */
function layOut(source: string, options: MarkdownScriptOptions): LaidOut {
  const file = readMarkdownFile(source, options);
  const diagnostics = [...file.diagnostics];
  const measure = options.measure ?? HEADLESS_MEASURE;
  const pageLine = frontMatterLine(source, 'page');
  const set: SetIn = { inks: options.inks, codeFont: options.codeFont };
  let margin = file.margin;
  let page: { width: number; height: number };
  let box: number | null = null;
  if (file.page) {
    const width = file.page.width;
    if (width - 2 * margin < 1) {
      const fallback = width - 2 * MARKDOWN_FILE_DEFAULTS.margin >= 1 ? MARKDOWN_FILE_DEFAULTS.margin : 0;
      diagnostics.push(
        at('front-matter-value', `A margin of ${round(margin)} on each side leaves no room across a page ${round(width)} wide; ${fallback} is used.`, frontMatterLine(source, 'margin') ?? pageLine ?? 1),
      );
      margin = fallback;
    }
    box = Math.max(1, width - 2 * margin);
    const height = file.page.height ?? Math.max(1, Math.ceil(reach(instructions(file, { width, height: 1 }, margin, box, set), measure, margin).bottom + margin));
    page = { width, height };
    if (file.page.height !== null) {
      const bottom = reach(instructions(file, page, margin, box, set), measure, margin).bottom;
      if (bottom > height + 0.5) {
        diagnostics.push(
          at(
            'markdown-overflow',
            `The text runs ${Math.ceil(bottom - height)} px past the bottom of the ${round(width)} x ${round(height)} page, which cuts it there; \`page: ${round(width)}\` alone fits the page's height to the text.`,
            pageLine ?? file.bodyLine,
          ),
        );
      }
    }
  } else {
    // Point type: the page fits the text, its margin on every side.
    const fit = reach(instructions(file, { width: 1, height: 1 }, margin, null, set), measure, margin);
    page = { width: Math.max(1, Math.ceil(fit.right + margin)), height: Math.max(1, Math.ceil(fit.bottom + margin)) };
  }
  return { file, page, margin, box, diagnostics, set };
}

/**
 * A Markdown file as a napkin script: its page as {@link layOut} lays it
 * out, its paper, its font, the inks and code face the options give, and
 * its one Markdown Flow text, at the margin. Throws a TypeError for an ink
 * that is not a color.
 */
export function markdownScript(source: string, options: MarkdownScriptOptions = {}): MarkdownScript {
  checkInks(options.inks, options.codeFont, 'markdownScript');
  const { file, page, margin, box, diagnostics, set } = layOut(source, options);
  return { script: formatScript(instructions(file, page, margin, box, set)), diagnostics, page, bodyLine: file.bodyLine };
}

/** How a Markdown file comes into the app: following the file, or as a copy of its own. */
export type MarkdownImportMode = 'linked' | 'raw';

/** How {@link markdownImportMarks} reads a file, and what it is called. */
export interface MarkdownImportOptions extends MarkdownFileOptions {
  /** The file's name, which the new layer takes: `notes.md`. */
  fileName: string;
  mode: MarkdownImportMode;
  /** Where the file is, as a linked text keeps it (core/link.ts `linkHrefFor`); `linked` needs it. */
  href?: string;
}

/** A Markdown file as marks for a new layer, as the app imports it. */
export interface MarkdownImport {
  /** The new layer's name: the file's. */
  layerName: string;
  /** Bottom first: the paper's rectangle when the front matter gives a background, then the text. On no layer yet; linked, both carry the link. */
  marks: Stroke[];
  /** The page the file draws, which the rectangle is the size of. The app's own page is not resized to it. */
  page: { width: number; height: number };
  /** What the front matter could not use, at the file's lines. */
  diagnostics: Diagnostic[];
}

/**
 * A Markdown file as the marks its drawn page holds, where that page holds
 * them, for a new layer named after the file: a rectangle the page's size at
 * its top-left, filled with the front matter's background, when it gives one
 * that is not `none`; then the text at the margin, in area type when the
 * front matter gives a width and point type when not, in its size and font.
 * The text holds the body, the front matter applied and gone from it. Linked,
 * it carries `link` to the file, the body its last copy; raw, it is a
 * Markdown Flow text of its own. The fit measures with `measure`, the app's.
 */
export function markdownImportMarks(source: string, options: MarkdownImportOptions): MarkdownImport {
  const { file, page, margin, box, diagnostics } = layOut(source, options);
  const script: Instruction[] = [{ verb: 'napkin', version: SCRIPT_VERSION }, { verb: 'page', width: page.width, height: page.height }];
  if (file.background !== null && file.background !== 'none') {
    script.push({ verb: 'fill', fill: file.background }, { verb: 'stroke', on: false }, { verb: 'rect', x: 0, y: 0, width: page.width, height: page.height });
  }
  if (file.font !== null) script.push({ verb: 'font', family: file.font });
  script.push({ verb: 'text', text: file.body, x: margin, y: margin, size: file.size, ...(box !== null ? { box } : {}), markdown: true });
  // A script's ids are the same on every run; marks joining a book take ids of their own.
  const marks = evaluate(script, { timestamp: '1970-01-01T00:00:00.000Z' }).book.sketches[0].strokes.map(({ layer: _layer, ...mark }) => ({ ...mark, id: createId(mark.tool === 'text' ? 'tx' : 'st') }) as Stroke);
  if (options.mode === 'linked') {
    if (options.href === undefined || options.href.trim() === '') throw new Error('markdownImportMarks: a linked import needs the href of its file');
    // The text follows the file, and so does its paper, which a new reading resizes or takes away.
    for (const mark of marks) mark.link = { href: options.href, kind: 'markdown' };
  }
  return { layerName: options.fileName, marks, page, diagnostics };
}

/** The line a front matter key is on in the file, the last time it is given; null when it is not. */
function frontMatterLine(source: string, key: FrontMatterKey): number | null {
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  if (!FENCE_OPEN.test(lines[0] ?? '')) return null;
  let found: number | null = null;
  for (let i = 1; i < lines.length && !FENCE_CLOSE.test(lines[i]); i++) {
    if (KEY_LINE.exec(lines[i])?.[1] === key) found = i + 1;
  }
  return found;
}

/**
 * What running a file's script reported, at the file's lines: each at the
 * body's first line, since the whole body is one text, its column and index
 * left out.
 */
export function atMarkdownLines(diagnostics: readonly Diagnostic[], bodyLine: number): Diagnostic[] {
  return diagnostics.map(({ column: _column, index: _index, ...rest }) => ({ ...rest, line: bodyLine }));
}

/**
 * Draws a Markdown file as SVG: {@link markdownScript}, then `drawSvg`. Its
 * diagnostics are the file's first, then what running the script reported,
 * each at a line of the file; its script is the one it drew.
 *
 * With `measure`, the text is laid out with it as well as fitted, so the
 * page its fit measured is the page it draws, in the caller's face. With
 * `inks`, the rules, the code panel and its accent colors are drawn in
 * theirs too, which the script has no words for and leaves out.
 */
export function drawMarkdown(source: string, options: MarkdownScriptOptions & DrawSvgOptions = {}): DrawSvgResult & { script: string } {
  const { size, margin, measure, inks, codeFont, ...draw } = options;
  checkInks(inks, codeFont, 'drawMarkdown');
  const made = markdownScript(source, { size, margin, measure, inks, codeFont });
  const look = inks ? { rule: inks.rule, panel: inks.panel, codeColors: inks.codeColors } : null;
  const drawn = withMarkdownLook(look, () => drawSvgMeasured(made.script, draw, measure));
  return { ok: drawn.ok, svg: drawn.svg, diagnostics: [...made.diagnostics, ...atMarkdownLines(drawn.diagnostics, made.bodyLine)], script: made.script };
}
