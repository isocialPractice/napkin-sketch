/**
 * A Markdown file imported into the app: Linked or Raw Data, on a new layer.
 *
 * Two runs. The first launches with two Markdown files to import, as
 * `-i` hands them over: one dialog asks for both, Linked is the default and
 * Enter takes it, and each file lands on a new layer named after it, above
 * the one before and made active - the front matter's paper as a rectangle
 * at the page's top-left, the text at the margin, linked to its file, each
 * layer's row with a link badge. Each import is one undo step. A linked text
 * refuses typing and says why, Embed Markdown makes it a copy of its own in
 * one undo step, and then it types. The File > Import route, through the
 * check's own reading of a path since a check cannot answer a native file
 * dialog, asks again: Escape cancels and imports nothing, Enter imports
 * Linked, and Raw Data imports a copy with no link.
 *
 * The second launches with a Markdown file and an SVG laid out in a grid, as
 * `-m` hands them over: the Markdown file's page takes its cell as the
 * picture's does, on a layer of its own.
 *
 * The third and fourth open a book holding a text linked to notes.md beside
 * it. At open the text catches up with the file, with no undo step and the
 * book still as saved. Edited on disk, the file is followed - one undo step,
 * Update link - and a background it gains brings a paper; deleted, the text
 * keeps its copy and its row says missing; restored, it is followed again.
 * Saved, closed, the file changed while the app is shut, and opened again,
 * the book reads it anew.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch, connect, sleep, checker, stop } from './cdp.mjs';

const c = checker();
/** A check that two values are the same, compared as JSON. */
const deep = (label, actual, expected) => c.ok(label, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}`);

const dir = mkdtempSync(join(tmpdir(), 'napkin-markdown-import-'));
const notes = join(dir, 'notes.md');
const brief = join(dir, 'brief.md');
const raw = join(dir, 'raw.md');
writeFileSync(notes, readFileSync(resolve(import.meta.dirname, '..', 'markdown', 'notes.md'), 'utf8'));
writeFileSync(brief, '## Widgets\n\n- up\n- steady\n');
writeFileSync(raw, '# Gadgets\n\nA copy of its own.\n');

/** A key's `key`, `code` and virtual key code. */
const KEY = {
  Escape: ['Escape', 'Escape', 27],
  Enter: ['Enter', 'Enter', 13],
  z: ['z', 'KeyZ', 90],
  y: ['y', 'KeyY', 89],
};
const CTRL = 2;

/** Everything a run asks of the page, bound to it. */
function helpers(page) {
  const io = {
    dialog: () => page.evalIn('return window.napkinCheck.markdownImportDialog();'),
    marks: () => page.evalIn('return window.napkinCheck.strokeSummary();'),
    layers: () => page.evalIn('return window.napkinCheck.layerRows();'),
    active: () => page.evalIn('return window.napkinCheck.activeLayerId();'),
    type: (id) => page.evalIn(`return window.napkinCheck.typesetOf(${JSON.stringify(id)});`),
    editor: () => page.evalIn('return window.napkinCheck.typeEditorState();'),
    selected: () => page.evalIn('return window.napkinCheck.selectionBoxes().map((b) => b.id);'),
    toast: () => page.evalIn("return document.getElementById('toast').textContent;"),
    badges: () => page.evalIn("return [...document.querySelectorAll('.layer-row.is-linked')].map((row) => row.querySelector('.layer-name').textContent);"),
    importPath: (path) => page.evalIn(`return window.napkinCheck.importPath(${JSON.stringify(path)});`),
    tool: (id) => page.evalIn(`document.getElementById(${JSON.stringify(id)}).click(); return true;`),
    click: (id) => page.evalIn(`document.getElementById(${JSON.stringify(id)}).click(); return true;`),
    async menu(id, wait = 500) {
      const ran = await page.evalIn(`return await window.napkin.clickAppMenuItem(${JSON.stringify(id)});`);
      await sleep(wait);
      return ran;
    },
    async key(name, modifiers = 0, wait = 300) {
      const [key, code, vk] = KEY[name];
      await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
      if (name === 'Enter') await page.send('Input.dispatchKeyEvent', { type: 'char', key, code, text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: vk, modifiers });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
      await sleep(wait);
    },
    /** A page point, in client pixels. */
    client: (x, y) => page.evalIn(`
      const r = document.getElementById('canvas').getBoundingClientRect();
      const v = window.napkinCheck.viewState();
      return { x: r.left + v.panX + ${x} * v.zoom, y: r.top + v.panY + ${y} * v.zoom };`),
    async mouse(type, p, clickCount = 1) {
      await page.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount });
    },
    async clickAt(p, clicks = 1) {
      await this.mouse('mouseMoved', p, 0);
      for (let n = 1; n <= clicks; n++) {
        await this.mouse('mousePressed', p, n);
        await this.mouse('mouseReleased', p, n);
      }
      await sleep(250);
    },
    /** Waits for the import dialog to be up or down. */
    async dialogIs(open, tries = 60) {
      for (let i = 0; i < tries; i++) {
        if ((await this.dialog()).open === open) return true;
        await sleep(150);
      }
      return false;
    },
    /** The marks on the layer named `name`. */
    async on(name) {
      return (await this.marks()).filter((mark) => mark.layer === name);
    },
    /** The client point at the middle of a text's first glyph, or its last: notes.md's code, clear of brief.md over it. */
    async glyphPoint(id, last = false) {
      const t = await this.type(id);
      const shown = t.glyphs.filter((g) => g.ch.trim() !== '');
      const g = last ? shown[shown.length - 1] : shown[0];
      return this.client(g.x + g.width / 2, g.y - g.size * 0.3);
    },
  };
  return io;
}

/** Starts the page's error log. */
async function start(page) {
  await page.send('Runtime.enable');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.evalIn(`
    window.__errors = [];
    window.addEventListener('error', (ev) => window.__errors.push(String(ev.message)));
    window.addEventListener('unhandledrejection', (ev) => window.__errors.push(String(ev.reason?.message ?? ev.reason)));
    return true;`);
}

// ---- Run 1: two files as -i hands them over ------------------------------------------------------------------
let app = launch({ mode: 'new', sketchName: 'markdown-import', importFiles: [notes, brief] });
try {
  const page = await connect();
  await start(page);
  const io = helpers(page);

  c.ok('the launch import asks how the Markdown files come in', await io.dialogIs(true));
  let d = await io.dialog();
  c.eq('one dialog for both files', d.title, 'Import notes.md and 1 more as');
  c.eq('Linked is the default, focused for Enter', d.focus, 'markdown-import-linked');
  await io.key('Enter', 0, 1200);
  c.ok('Enter takes it and the dialog goes', await io.dialogIs(false));

  // ---- The new layers, and the marks where the page holds them ----------------------------------------------
  let layers = await io.layers();
  deep('each file on a new layer named after it, above the one before', layers.map((l) => l.name), ['Layer 1', 'notes.md', 'brief.md']);
  c.eq('the last one imported is the active layer', await io.active(), layers[2].id);
  const onNotes = await io.on('notes.md');
  deep("notes.md: the front matter's paper, then the text", onNotes.map((m) => m.tool === 'text' ? 'text' : 'paper'), ['paper', 'text']);
  const paper = onNotes[0];
  deep("the paper is the page's size at its top-left, filled with its background", [paper.fill, paper.noStroke, Math.round(paper.bounds.minX), Math.round(paper.bounds.minY), Math.round(paper.bounds.maxX), Math.round(paper.bounds.maxY)], ['#ffffff', true, 0, 0, 480, 320]);
  const notesId = onNotes[1].id;
  let t = await io.type(notesId);
  deep('the text at the margin, area type the width less the margins, in Markdown Flow', [t.anchor, t.kind, t.typeset.flow, t.fontSize], [{ x: 40, y: 40 }, 'area', 'markdown', 16]);
  c.eq('linked to its file, by its full path in a book not yet saved', t.link?.href, notes.replace(/\\/g, '/'));
  c.eq('as a Markdown link', t.link?.kind, 'markdown');
  c.ok('its copy shows as the Markdown renders: the heading, no front matter, no comment', t.shown.startsWith('Acme Corp\nWidgets up'), JSON.stringify(t.shown));
  const onBrief = await io.on('brief.md');
  deep('brief.md has no front matter: no paper, and the text in point type', onBrief.map((m) => m.tool), ['text']);
  const briefId = onBrief[0].id;
  t = await io.type(briefId);
  deep('at the margin', [t.anchor, t.kind, t.link?.kind], [{ x: 40, y: 40 }, 'point', 'markdown']);
  c.ok('the marks arrive selected', (await io.selected()).includes(briefId), JSON.stringify(await io.selected()));
  deep('each layer holding a linked text carries a link badge', await io.badges(), ['brief.md', 'notes.md']);
  const info = await page.evalIn('return window.napkinCheck.pageInfo(0);');
  c.ok("the page keeps its own size, not the file's", info.width !== 480 || info.height !== 320, JSON.stringify({ width: info.width, height: info.height }));

  // ---- One undo step an import ----------------------------------------------------------------------------
  await io.key('z', CTRL, 500);
  deep('one undo takes the last import away whole', (await io.layers()).map((l) => l.name), ['Layer 1', 'notes.md']);
  await io.key('y', CTRL, 500);
  deep('and redo brings it back', (await io.layers()).map((l) => l.name), ['Layer 1', 'notes.md', 'brief.md']);

  // ---- A linked text refuses typing --------------------------------------------------------------------------
  await io.tool('tool-select');
  await io.clickAt(await io.glyphPoint(notesId, true), 2);
  let ed = await io.editor();
  c.ok('a double-click does not begin editing a linked text', ed.id !== notesId, JSON.stringify(ed));
  c.ok('and says why, naming the file and the way out', /notes\.md is linked: edit it in that file.*Embed Markdown/.test(await io.toast()), await io.toast());
  c.ok('it is left selected', (await io.selected()).includes(notesId));

  // ---- Embed Markdown, one undo step ------------------------------------------------------------------------
  await io.menu('embed-markdown');
  t = await io.type(notesId);
  c.eq('Embed Markdown drops the link', t.link, null);
  c.ok('and keeps the copy', t.text.startsWith('<!-- notes.md -->'), JSON.stringify(t.text));
  deep('its row loses the badge', await io.badges(), ['brief.md']);
  await io.key('z', CTRL, 500);
  c.eq('one undo links it again', (await io.type(notesId)).link?.kind, 'markdown');
  await io.key('y', CTRL, 500);
  c.eq('redo embeds it again', (await io.type(notesId)).link, null);
  await io.clickAt(await io.glyphPoint(notesId, true), 2);
  ed = await io.editor();
  c.eq('embedded, it types', ed.id, notesId);
  await io.key('Escape');

  // ---- File > Import's route: Escape cancels, Enter links, Raw Data copies ----------------------------------
  await io.importPath(raw);
  c.ok('File > Import of a Markdown file asks', await io.dialogIs(true));
  c.eq('for that file alone', (await io.dialog()).title, 'Import raw.md as');
  await io.key('Escape', 0, 500);
  c.ok('Escape cancels', await io.dialogIs(false));
  c.ok('and imports nothing', !(await io.layers()).some((l) => l.name === 'raw.md'));
  await io.importPath(raw);
  await io.dialogIs(true);
  await io.key('Enter', 0, 1000);
  let rawLayers = (await io.layers()).filter((l) => l.name === 'raw.md');
  c.eq('Enter imports it Linked, on its own layer', rawLayers.length, 1);
  const linkedRaw = (await io.on('raw.md'))[0];
  c.eq('its text follows the file', (await io.type(linkedRaw.id)).link?.kind, 'markdown');
  await io.importPath(raw);
  await io.dialogIs(true);
  await io.click('markdown-import-raw');
  await sleep(800);
  rawLayers = (await io.layers()).filter((l) => l.name === 'raw.md');
  c.eq('Raw Data imports it on another new layer', rawLayers.length, 2);
  const copies = (await io.marks()).filter((m) => m.layerId === rawLayers[1].id);
  t = await io.type(copies[0].id);
  deep('a Markdown text of its own: no link, the body as its text', [t.link, t.text, t.typeset.flow], [null, '# Gadgets\n\nA copy of its own.', 'markdown']);
  c.ok('which types', await (async () => {
    // Every other text sits at the margin too, linked: hidden, the copy is the one under the pointer.
    await page.evalIn(`
      for (const row of document.querySelectorAll('.layer-row')) {
        if (row.dataset.layerId !== ${JSON.stringify(rawLayers[1].id)} && !row.classList.contains('is-hidden')) row.querySelector('.layer-toggle').click();
      }
      return true;`);
    await sleep(300);
    await io.clickAt(await io.glyphPoint(copies[0].id), 2);
    const editing = (await io.editor()).id === copies[0].id;
    await io.key('Escape');
    return editing;
  })());

  deep('no errors on the page', await page.evalIn('return window.__errors;'), []);
} finally {
  await stop(app);
}

// ---- Run 2: a grid, as -m hands it over -----------------------------------------------------------------------
app = launch({ mode: 'new', sketchName: 'markdown-grid', importFiles: [notes, resolve(import.meta.dirname, '..', 'imports', 'gradient-figure.svg')], importGrid: true });
try {
  const page = await connect();
  await start(page);
  const io = helpers(page);
  c.ok('the grid import asks for the Markdown file', await io.dialogIs(true));
  c.eq('it alone', (await io.dialog()).title, 'Import notes.md as');
  await io.click('markdown-import-raw');
  await sleep(1500);
  const layers = (await io.layers()).map((l) => l.name);
  c.ok('the Markdown file on a layer of its own, beside the picture', layers.includes('notes.md') && layers.length >= 3, JSON.stringify(layers));
  const onNotes = await io.on('notes.md');
  deep('its paper and its text', onNotes.map((m) => m.tool === 'text' ? 'text' : 'paper'), ['paper', 'text']);
  const box = onNotes[0].bounds;
  deep('its page takes the first cell, at the grid margin', [Math.round(box.minX), Math.round(box.minY), Math.round(box.maxX - box.minX), Math.round(box.maxY - box.minY)], [24, 24, 480, 320]);
  const t = await io.type(onNotes[1].id);
  deep('the text keeps its place on the page, the margin in from it', [t.anchor, t.link], [{ x: 64, y: 64 }, null]);
  deep('no errors on the page', await page.evalIn('return window.__errors;'), []);
} finally {
  await stop(app);
}

// ---- Runs 3 and 4: a book that follows notes.md, opened, edited on disk, saved and opened again -----------------
const bookDir = join(dir, 'book');
const bookPath = join(bookDir, 'acme.skbk');
const linked = join(bookDir, 'notes.md');
mkdirSync(bookDir);
writeFileSync(
  bookPath,
  JSON.stringify({
    format: 'napkin-sketch',
    version: 4,
    name: 'acme',
    sketches: [
      {
        id: 'sk_acme',
        name: 'front',
        width: 640,
        height: 480,
        layers: [{ id: 'ly_notes', name: 'notes.md', visible: true, locked: false, opacity: 1 }],
        strokes: [
          {
            id: 'tx_notes',
            tool: 'text',
            color: '#1f2328',
            width: 1,
            points: [{ x: 40, y: 40, pressure: 0.5 }],
            text: '## Acme Corp',
            fontSize: 16,
            layer: 'ly_notes',
            typeset: { kind: 'point', flow: 'markdown' },
            link: { href: 'notes.md', kind: 'markdown' },
          },
        ],
      },
    ],
  }),
);
writeFileSync(linked, '## Acme Corp\n\n- Widgets up\n');

app = launch({ mode: 'book', filePath: bookPath });
try {
  const page = await connect();
  await start(page);
  const io = helpers(page);
  const links = () => page.evalIn('return window.napkinCheck.markdownLinks();');
  /** Waits for the text to show what `want` says, the file followed. */
  const follows = async (want, tries = 40) => {
    for (let i = 0; i < tries; i++) {
      const t = await io.type('tx_notes');
      if (t && want(t)) return t;
      await sleep(150);
    }
    return io.type('tx_notes');
  };
  let t = await follows((x) => x.text.includes('Widgets up'));
  c.eq('at open the text catches up with its file', t.text, '## Acme Corp\n\n- Widgets up');
  let state = await links();
  deep('with no undo step, the book still as saved, and the file watched', [state.canUndo, state.dirty, state.watched], [false, false, ['notes.md']]);

  writeFileSync(linked, '## Acme Corp\n\n- Widgets down\n');
  t = await follows((x) => x.text.includes('Widgets down'));
  c.ok('edited on disk, the file is followed', t.shown.includes('Widgets down'), JSON.stringify(t.shown));
  state = await links();
  c.ok('as a change to the book', state.dirty && state.canUndo, JSON.stringify(state));
  await io.key('z', CTRL, 500);
  c.eq('one undo takes the update back', (await io.type('tx_notes')).text, '## Acme Corp\n\n- Widgets up');
  await io.key('y', CTRL, 500);
  c.eq('and redo brings it', (await io.type('tx_notes')).text, '## Acme Corp\n\n- Widgets down');

  writeFileSync(linked, '---\npage: 300\nbackground: "#ffffff"\n---\n## Acme Corp\n\n- Widgets down\n');
  t = await follows((x) => x.kind === 'area');
  c.eq('a page width in the front matter sets it in a frame', t.kind, 'area');
  const papers = (await io.on('notes.md')).filter((m) => m.tool !== 'text');
  deep('and a background brings a paper, the margin up and to the left of the text', papers.map((m) => [m.fill, Math.round(m.bounds.minX), Math.round(m.bounds.minY), Math.round(m.bounds.maxX)]), [['#ffffff', 0, 0, 300]]);

  rmSync(linked);
  let missing = [];
  for (let i = 0; i < 40 && missing.length === 0; i++) {
    missing = (await links()).missing;
    await sleep(150);
  }
  deep('deleted, the file is missing', missing, ['notes.md']);
  c.eq('the text keeps its last copy', (await io.type('tx_notes')).text, '## Acme Corp\n\n- Widgets down');
  deep('its row says so', await page.evalIn("return [...document.querySelectorAll('.layer-link-badge')].map((b) => b.textContent);"), ['missing']);
  c.ok('and a notice says what happened', /notes\.md could not be read: its text keeps its last copy/.test(await io.toast()), await io.toast());

  writeFileSync(linked, '## Acme Corp\n\n- Widgets restored\n');
  t = await follows((x) => x.text.includes('restored'));
  c.ok('restored, it is followed again', t.text.endsWith('- Widgets restored'), JSON.stringify(t.text));
  deep('and no longer missing', [(await links()).missing, await page.evalIn("return [...document.querySelectorAll('.layer-link-badge')].map((b) => b.textContent);")], [[], ['link']]);
  c.eq('the background gone takes its paper', (await io.on('notes.md')).filter((m) => m.tool !== 'text').length, 0);

  await page.evalIn(`document.getElementById('save').click(); return true;`);
  await sleep(1500);
  const saved = JSON.parse(readFileSync(bookPath, 'utf8')).sketches[0].strokes.find((s) => s.id === 'tx_notes');
  deep('Save writes the text still linked, its copy the file as it was', [saved.link, saved.text], [{ href: 'notes.md', kind: 'markdown' }, '## Acme Corp\n\n- Widgets restored']);
  deep('no errors on the page', await page.evalIn('return window.__errors;'), []);
} finally {
  await stop(app);
}

writeFileSync(linked, '## Acme Corp\n\n- Gadgets, while the app was shut\n');
// A second text keeping the file by its full path, inside the book's folder, as one imported before the book was saved.
const full = linked.replace(/\\/g, '/');
const stored = JSON.parse(readFileSync(bookPath, 'utf8'));
stored.sketches[0].layers.push({ id: 'ly_full', name: 'full path', visible: true, locked: false, opacity: 1 });
stored.sketches[0].strokes.push({ ...stored.sketches[0].strokes.find((s) => s.id === 'tx_notes'), id: 'tx_full', layer: 'ly_full', points: [{ x: 300, y: 40, pressure: 0.5 }], link: { href: full, kind: 'markdown' } });
writeFileSync(bookPath, JSON.stringify(stored));
app = launch({ mode: 'book', filePath: bookPath });
try {
  const page = await connect();
  await start(page);
  const io = helpers(page);
  let t = null;
  for (let i = 0; i < 40; i++) {
    t = await io.type('tx_notes');
    if (t?.text.includes('Gadgets')) break;
    await sleep(150);
  }
  c.eq('opened again, the book reads the file anew', t?.text, '## Acme Corp\n\n- Gadgets, while the app was shut');
  c.eq("a full path inside the book's folder is followed too", (await io.type('tx_full'))?.text, '## Acme Corp\n\n- Gadgets, while the app was shut');
  await page.evalIn(`document.getElementById('save').click(); return true;`);
  await sleep(2000);
  const after = JSON.parse(readFileSync(bookPath, 'utf8')).sketches[0].strokes.find((s) => s.id === 'tx_full');
  c.eq("and Save keeps it by its path from the book's folder", after?.link?.href, 'notes.md');
  c.eq('the book is as saved', (await page.evalIn('return window.napkinCheck.markdownLinks();')).dirty, false);
  deep('no errors on the page', await page.evalIn('return window.__errors;'), []);
} finally {
  await stop(app);
  rmSync(dir, { recursive: true, force: true });
}

process.exit(c.summary() ? 0 : 1);
