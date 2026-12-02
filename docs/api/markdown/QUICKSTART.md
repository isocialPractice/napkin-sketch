# Markdown Flow and Clean Language Accents: quickstart

[API hub](../../../API.md) · [Reference](README.md) · **Quickstart** · [Cheatsheet](CHEATSHEET.md)

A Markdown file drawn as SVG from Node: its front matter gives the page, and
its body renders as Markdown, its code colored.

## The whole thing in three steps

1. Save this as `notes.md`:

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

2. Save this as `drawMarked.mjs` beside it:

```js
// drawMarked.mjs
import { drawMarkdown } from '@isocialpractice/napkin-sketch/markdown';
import { readFile, writeFile } from 'node:fs/promises';

const input = process.argv[2] ?? 'notes.md';
const { svg, diagnostics } = drawMarkdown(await readFile(input, 'utf8'));
await writeFile(input.replace(/\.(md|markdown)$/i, '') + '.svg', svg);
console.log(diagnostics.length); // 0
```

3. Run `node drawMarked.mjs notes.md`, and `notes.svg` appears: a 480 by 320
   page with "Acme Corp" over a rule, the two bullets, and the Python on a
   rounded panel, `def` and `return` red and the comment grey. The comment
   at the top shows nothing.

## From the command line

`napkin-sketch draw notes.md --to svg,png` writes `notes.svg` and `notes.png`;
`napkin-sketch check notes.md` says what the front matter could not use, each
at its line. `--markdown` reads any input as a Markdown file, standard input
among them.

## In the app

File > Import a `.md` file and pick **Linked**, which follows the file as it
is edited, or **Raw Data**, a copy you edit in the app. Either way it lands on
a new layer named after the file.

## With no front matter

A file with no front matter is set as point type at the margin, and the page
fits it: only the file's own newlines break a line. Give it `page: 480`, a
width alone, for text that wraps on a page as tall as it needs.

## The same from a script

The heading, the bullets and the code are one Markdown Flow text, which a
script writes with `markdown`:

```napkin
napkin 1
page 480 320
background #ffffff
text "## Acme Corp\n\n- Widgets up\n- Gadgets steady\n\n```python\ndef total(prices):\n    return sum(prices)  # in cents\n```" at 40 40 size 16 box 400 markdown
```

## Another language

Code in a language beyond the 36 common ones is plain until it is installed:

```js
import { registerAccentLanguage } from '@isocialpractice/napkin-sketch/markdown';
import fortran from 'highlight.js/lib/languages/fortran';

registerAccentLanguage('fortran', fortran);
```

## Where to go next

- [The reference](README.md): the front matter, the three layouts, every
  call, the themes, and readers of your own.
- [The cheatsheet](CHEATSHEET.md): the calls on one page.
- [The command line](../cli/README.md): `draw` and `check` on a Markdown file.
- [Drawing with napkin script](../drawing/README.md#text): the `markdown`
  flag, `textconfig` and `accent`.
