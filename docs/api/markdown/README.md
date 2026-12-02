# Markdown Flow and Clean Language Accents

[API hub](../../../API.md) · **Reference** · [Quickstart](QUICKSTART.md) · [Cheatsheet](CHEATSHEET.md)

`@isocialpractice/napkin-sketch/markdown` gives `@isocialpractice/napkin-sketch` its readers: marked's lexer, so
a Markdown Flow text draws as its Markdown renders, and highlight.js, so code
is colored as its language reads it. This page is the reference for that
entry, for the calls in `@isocialpractice/napkin-sketch` that read with what it gives, for
drawing a whole Markdown file, and for installing a language beyond the 36
common ones.

**Contents**

- [What this is](#what-this-is)
- [The mental model](#the-mental-model)
- [Reference](#reference)
  - [The entry](#the-entry)
  - [Reading Markdown: markdownToType](#reading-markdown-markdowntotype)
  - [A text in Markdown Flow](#a-text-in-markdown-flow)
  - [Drawing a Markdown file: drawMarkdown and markdownScript](#drawing-a-markdown-file-drawmarkdown-and-markdownscript)
  - [Coloring code: accentRuns](#coloring-code-accentruns)
  - [Installing a language: registerAccentLanguage](#installing-a-language-registeraccentlanguage)
  - [Themes and the page](#themes-and-the-page)
  - [Readers of your own](#readers-of-your-own)
- [Worked examples](#worked-examples)
- [Limits](#limits)
- [For agents](#for-agents)
- [See also](#see-also)

## What this is

Two of the app's type features read text with libraries: **Markdown Flow**,
where a text is typed as Markdown and shown as it renders, reads with
[marked](https://marked.js.org)'s lexer; **Clean Language Accents**, where
code is colored by its language, reads with
[highlight.js](https://highlightjs.org). The core holds neither. It reads
with the lexer and the highlighter it is given, so `@isocialpractice/napkin-sketch` stays
small and runs anywhere, and `@isocialpractice/napkin-sketch/markdown` is the entry that gives
them.

Importing it once is all a program does. After that, `@isocialpractice/napkin-sketch` draws a
Markdown Flow text as its Markdown renders, colors a fenced code block whose
language is installed, and colors a paragraph's `accent`: on the page, in SVG,
PDF and PNG, and in an Illustrator script. The command line, the app and
`@isocialpractice/napkin-sketch/node` import it already.

A whole Markdown file draws too. `drawMarkdown` reads the file's front
matter into a page, sets its body on that page as one Markdown Flow text, and
gives the SVG; `markdownScript` gives the napkin script the file becomes,
which `napkin-sketch draw notes.md` draws in every format and the app
imports onto a layer of its own.

## The mental model

```text
 import '@isocialpractice/napkin-sketch/markdown'
    --> setMarkdownLexer(marked's lexer)          Markdown Flow reads with it
    --> setAccentHighlighter(highlight.js, 36)    Clean Language Accents read with it

 a text, flow markdown --> markdownToType --> what is shown: text, runs, paragraphs
 code + a language    --> accentRuns     --> colored runs, in Napkin Light or Dark
 registerAccentLanguage(id, definition)   --> one more of highlight.js's 193
 notes.md: front matter + body --> markdownScript --> page, background, one text
                               --> drawMarkdown   --> that script drawn as SVG
```

What is drawn is worked out as the text is laid out, never stored: the
Markdown stays the text, and the accent stays the paragraph's language.

## Reference

### The entry

| Export | What it is |
| --- | --- |
| `markdownToType(source, theme?, options?)` | Markdown read with marked's lexer: what a text shows |
| `drawMarkdown(source, options?)` | A whole Markdown file drawn as SVG: `{ ok, svg, diagnostics, script }` |
| `markdownScript(source, options?)` | The napkin script a Markdown file becomes: `{ script, diagnostics, page, bodyLine }` |
| `readMarkdownFile(source, options?)` | A Markdown file's front matter, read, and its body |
| `registerAccentLanguage(id, definition?)` | Installs a language; true when it is installed |
| `unregisterAccentLanguage(id)` | Takes a language away: its code is plain from then on |
| `accentLanguagesInstalled()` | The ids installed now, the 36 common ones to begin with |
| `markedLexer` | marked's lexer, as Markdown Flow reads with it |
| `hljsHighlighter` | highlight.js, as Clean Language Accents read with it |
| `MARKDOWN_THEME`, `MARKDOWN_CONFIG_NAMES` | How each part of Markdown looks, and the Text Configurations that style it |
| `markdownEnter(source, index)` | What Enter does at `index`: a list or a quote carried on |

It shares one core with the package's other entries and the command line,
so the readers it registers are the ones every entry reads with - a
language installed through it colors code drawn through
`@isocialpractice/napkin-sketch/node` too - in one program however many
times any of them is imported.

### Reading Markdown: markdownToType

`markdownToType(source)` reads Markdown as a text shows it: its `text`, with
the Markdown taken out; `runs`, the attributes of each stretch, a Text
Configuration's link among them; `paras`, each paragraph's alignment, list,
shade and quote bar; `configs`, the configurations the runs follow; `map`,
where in the source each character came from; and `blocks`, the source's
blocks. Headings, emphasis, inline and fenced code, lists and task lists,
quotes, rules, links and GitHub's tables are read; an image is its alt text.

```js
import { markdownToType } from '@isocialpractice/napkin-sketch/markdown';

const shown = markdownToType('# Acme Corp\n\nSales are **up**:\n\n- Widgets\n- Gadgets');
shown.text; // 'Acme Corp\nSales are up:\nWidgets\nGadgets'
shown.paras[2]?.list; // { kind: 'bullet', level: 1 }
```

### A text in Markdown Flow

A text whose `typeset.flow` is `markdown` keeps its Markdown as its text and
is drawn as the Markdown renders. A script makes one with `markdown`:

```napkin
textconfig "Markdown Heading 1" color #27486d
text "# Acme Corp\n\nSales are **up**:\n\n- Widgets\n- Gadgets" at 40 60 size 14 markdown
```

Each part is styled by a Text Configuration of the book's - Markdown Heading
1 to 6, Markdown Code, Markdown Code Block, Markdown Quote and Markdown Link -
so restyling one restyles every text that uses it. `withMarkdownConfigs`
gives a text the ones it is missing, `markdownShown` is the text as it is
drawn, and `markdownMissing` names the fenced blocks whose language is not
installed.

Headings 1 and 2 have a rule under them, and a fenced or indented code block
sits on one panel, padded round its lines and rounded at its corners, as
GitHub shows them. `MARKDOWN_THEME.headingRule` holds the levels, the rule's
color and its gap below the heading (`[1, 2]`, `#d0d7de`, 0.3 of the
heading's size); `MARKDOWN_THEME.codePanel` holds the panel's pad and its
corners' radius (0.85 and 0.4 of the text's size). The rule reaches the
frame's side, or in point type as far as the widest line; the panel is the
frame's width, or the widest code line and its pads. An HTML comment shows
nothing, and the caret in it shows it as typed; any other HTML shows as it is
written.

### Drawing a Markdown file: drawMarkdown and markdownScript

`drawMarkdown(source)` draws a Markdown file's text as SVG, and
`markdownScript(source)` gives the napkin script it draws, for `evaluate`,
`renderBook` or a saved `.napkin`. A file may open with front matter: a `---`
line, `key: value` lines, and a closing `---` or `...` line.

````md
---
page: 480 320
background: "#ffffff"
---
<!-- notes.md -->
## Acme Corp

- Widgets up
- Gadgets steady

```python
def total(prices):
    return sum(prices)  # in cents
```
````

| Key | Value | Unless given |
| --- | --- | --- |
| `page` | A width and a height, or a width alone, in px, in, mm or pt: `480 320`, `6in 4in`, `480, 320` | The page fits the text |
| `background` | A color as a script writes one (`#ffffff`, `white`), or `none` for a transparent page | The page's own paper |
| `size` | The text's size | `16` |
| `margin` | One length, on every side | `40` |
| `font` | A family name | The script's default |

A value may be quoted. Unquoted, `#ffffff` is the color, where YAML would read
a comment; a comment after a space (`size: 16 # body`) is left off. Blank
lines and `#` lines are skipped. The body is everything after the front
matter, its trailing blank lines left off; a file that does not open with
`---`, or has no closing line, is all body.

| Front matter | The page | The text |
| --- | --- | --- |
| `page: W H` | W by H | Area type W less both margins wide, at the margin; what runs past the bottom is cut, and said |
| `page: W` | W wide, as tall as the text and both margins | Area type, as above |
| none | As wide and as tall as the text and its margins | Point type at the margin: only the file's own newlines break a line |

For the file above, `markdownScript` gives:

```napkin
napkin 1
page 480 320
background #ffffff
text "<!-- notes.md -->\n## Acme Corp\n\n- Widgets up\n- Gadgets steady\n\n```python\ndef total(prices):\n    return sum(prices)  # in cents\n```" at 40 40 size 16 box 400 markdown
```

`readMarkdownFile(source)` gives the front matter read and the body:
`{ body, bodyLine, page, background, size, margin, font, given, diagnostics }`,
every length in pixels. The fit lays the text out with `options.measure`, the
built-in face's unless given, and rounds up to whole pixels; `options.size` and
`options.margin` are the defaults for what the front matter leaves out.

`drawMarkdown` draws with the same measure it fitted with, so a page that fits
in a caller's face is the page drawn: its lines break where that face breaks
them, and a measure whose widths are the face's own (`exact`) pins each
character. Two more options set the file in a caller's look:

```ts
const { svg } = drawMarkdown(source, {
  measure,
  codeFont: '"Helvetica Neue", Arial, sans-serif',
  inks: { text: '#414143', heading: '#1f3a5f', rule: '#c9ced6', panel: '#f2f4f7', codeColors: { keyword: '#8a1c3c' } },
});
```

| Ink | What it colors | In the script |
| --- | --- | --- |
| `text` | Paragraphs, list items and their markers, tables | `color` |
| `heading` | Every heading, levels 1 to 6 | A `textconfig` a level |
| `code`, `codeHighlight` | Inline code, and its background | `textconfig "Markdown Code"` |
| `codeText` | A code block's characters where no accent colors them | `textconfig "Markdown Code Block"` |
| `quote`, `link` | A quote's text, a link's text | Their `textconfig` |
| `rule` | The rule under headings 1 and 2, a quote's bar, a horizontal rule | Drawn only |
| `panel` | A code block's panel | Drawn only |
| `codeColors` | A code block's accent colors, by role (`keyword`, `string`, `number`, `comment`, `title`, `type`, `tag`, `addition`, `deletion`) | Drawn only |

Each ink is optional, and one not given keeps Markdown Flow's own. The inks
with a word in the script are written into it, before the text, each
`textconfig` carrying what Markdown Flow makes its configuration with - a
heading's bold, code's face and background - with the ink over it. `rule`,
`panel` and `codeColors` have none, so `drawMarkdown` draws them and the script
leaves them out. A role `codeColors` leaves out keeps the accent theme's: the
one for `panel` when a panel is given, so code on a dark panel is colored for
it. `codeFont` sets inline code and code blocks in a family of the caller's,
and the fit measures them in it. An ink that is not a color, or a role that is
not one, is thrown as a `TypeError`.

Placed in a composition with `placeBrand` or `inlineSvg`, the SVG keeps its
words as text: each run of it becomes a text element where it was set, in its
own size, face and ink. `placeBrand` does not clip, so place a page that fits:
step `size` down while `markdownScript(source, options)` says
`markdown-overflow`, which needs no SVG and costs about a millisecond a call.

Every diagnostic is at a line of the Markdown file: the front matter's at its
key, and what running the script reports at the body's first line, since the
whole body is one text. All three of the file's own codes are warnings, and the
file still draws:

| Code | Said when |
| --- | --- |
| `front-matter-key` | A key the front matter does not take, a key given twice, or a line that is not `key: value`, such as a YAML list |
| `front-matter-value` | A value that does not read, or a margin that leaves no room across the page; the default is used |
| `markdown-overflow` | The text runs past the bottom of a page the front matter fixes; `page: <width>` alone fits it |

### Coloring code: accentRuns

`accentRuns(code, language)` colors code as a language reads it: its `runs`,
each a stretch, the highlight.js scope that colors it and the color; the
`language` it was read as; and `missing`, the language asked for when none is
installed by that name. A language is its id or an alias (`py`, `ts`), `auto`
for the installed language it reads most like, or `none`.

```js
import { accentRuns } from '@isocialpractice/napkin-sketch';
import '@isocialpractice/napkin-sketch/markdown';

const { runs, language } = accentRuns('def total(prices):\n    return sum(prices)', 'py');
language; // 'python'
runs[0]; // { start: 0, end: 3, scope: 'keyword', color: '#cf222e' }
```

A paragraph's `accent` colors it the same way as the text is laid out, a run
of paragraphs with one accent read as one piece of code; `applyAccent` sets
it, and a script's `accent python` does it for the next text.

### Installing a language: registerAccentLanguage

The 36 languages of highlight.js's common set are installed when the entry
is imported. Any other of its 193 is installed from its definition, which
highlight.js ships one file a language:

```js
import { accentRuns } from '@isocialpractice/napkin-sketch';
import { registerAccentLanguage, unregisterAccentLanguage } from '@isocialpractice/napkin-sketch/markdown';
import fortran from 'highlight.js/lib/languages/fortran';

registerAccentLanguage('fortran', fortran); // true
accentRuns('x = 1', 'fortran').language; // 'fortran'
unregisterAccentLanguage('fortran');
accentRuns('x = 1', 'fortran').missing; // 'fortran'
```

A common language taken away comes back with `registerAccentLanguage(id)`
and no definition. `ACCENT_LANGUAGES` in `@isocialpractice/napkin-sketch` lists all 193, by
id, name and aliases, and `accentLanguage(name)` finds one by any of them.

### Themes and the page

Code is colored in **Napkin Light** or **Napkin Dark** (`ACCENT_THEMES`),
every color at least 4.5:1 against its theme's code shade. Each page picks
the one its paper suits - Dark on a page white text reads better on - unless
`setAccentOptions({ theme: 'light' })` or `'dark'` picks one for all.
`setAccentOptions({ detect: true })` reads a fenced block that names no
language for the one it reads most like. Every writer colors each page for
its own paper; `withAccentPage(background, make)` does the same for a
program's own drawing.

### Readers of your own

The core takes any lexer and highlighter of the same shape:
`setMarkdownLexer(lexer)` with a function from Markdown to marked's tokens,
and `setAccentHighlighter(highlighter)` with `highlight`, `highlightAuto` and
`resolve`, giving highlight.js's HTML, which `hljsHtmlToRuns` reads - only its
spans and entities, anything else as the text it is, so nothing is ever
rendered as HTML. Null takes either away: Markdown then shows as typed, and
code is plain.

## Worked examples

A page with a Markdown Flow note and a Python listing, written as SVG:

```js
import { drawSvg } from '@isocialpractice/napkin-sketch';
import '@isocialpractice/napkin-sketch/markdown';

const { svg, diagnostics } = drawSvg(
  'napkin 1\npage 480 320\nbackground #ffffff\n' +
    'text "## Acme Corp\\n\\n- **Widgets** up\\n- Gadgets steady" at 40 60 size 16 markdown\n' +
    'font "Consolas" 14\naccent python\n' +
    'text "def total(prices):\\n    return sum(prices)  # in cents" at 40 200\n',
);
diagnostics.length; // 0
```

The same script draws its heading, bullets and colored code from the command
line, which imports the entry already:
`napkin-sketch draw note.napkin --to svg,png`.

The Markdown file above, `notes.md`, drawn from a file and written beside it:

```js
import { drawMarkdown } from '@isocialpractice/napkin-sketch/markdown';
import { readFile, writeFile } from 'node:fs/promises';

const { svg, diagnostics } = drawMarkdown(await readFile('notes.md', 'utf8'));
await writeFile('notes.svg', svg);
diagnostics.length; // 0
```

`notes.svg` is the 480 by 320 page: "Acme Corp" with its rule, the two
bullets, and the Python on its panel. `napkin-sketch draw notes.md --to
svg,png` writes the same from the command line.

## Limits

- **No readers, no rendering.** Without the entry - or readers of one's own -
  a Markdown Flow text shows its Markdown as typed, and code is plain: the
  text is never lost, only drawn as it is.
- **Images are their alt text.** A Markdown image is not fetched.
- **Detection guesses.** `auto` and detection pick the installed language
  code reads most like; a short snippet may read as another.
- **Front matter is `key: value` lines, not YAML.** A list, a nested key or
  a multi-line value is passed over, with a warning.
- **A PNG without `--font` sets code in the built-in face**, as every other
  text: its colors and panel are there, its monospace is not.
- **A long line in point type makes a wide page**, since only the file's
  newlines break a line; `page: <width>` sets the text in a frame that wraps.
- **The entry is ESM**, as `@isocialpractice/napkin-sketch` is, and holds marked and
  highlight.js's common set: about 390 KB.

## For agents

- **Import `@isocialpractice/napkin-sketch/markdown` once, before drawing**, when a script has
  `markdown` or `accent`; the command line and `@isocialpractice/napkin-sketch/node` need
  nothing.
- **Name languages by id** (`python`, `typescript`); an alias reads too, and
  the script keeps the id.
- **Install a language before the text that uses it is drawn**: what is
  drawn is worked out then.
- **Read `missing`** from `accentRuns`, and `markdownMissing(text)`, to say
  which languages a drawing needs installed.
- **Draw a whole Markdown file with `drawMarkdown`**, or
  `napkin-sketch draw notes.md`; give it `page: <width>` front matter for text
  that wraps, and read each diagnostic's `line`, which is the file's.

## See also

- [Drawing with napkin script](../drawing/README.md#text): `text ...
  markdown`, `textconfig` and `accent`.
- [Using napkin-sketch from code](../node/README.md): the package's entries,
  and `drawFile('notes.md')`.
- [The command line](../cli/README.md): `draw` and `check` on a Markdown file,
  and `--markdown`.
- [The drawing engines](../engines/README.md): the type engine, Text
  Configurations and the layout these readers feed.
- [`src/markdown/`](../../../src/markdown/): the entry, marked's lexer and
  highlight.js's reader; and
  [`src/core/type/markdown-flow.ts`](../../../src/core/type/markdown-flow.ts)
  and [`accents.ts`](../../../src/core/type/accents.ts), the core.
