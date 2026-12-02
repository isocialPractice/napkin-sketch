# Markdown Flow and Clean Language Accents: cheatsheet

[API hub](../../../API.md) · [Reference](README.md) · [Quickstart](QUICKSTART.md) · **Cheatsheet**

Reminders for the Markdown and code readers: the entry, the calls that read with it, whole Markdown files, languages and themes.

## The entry

| Import | Does |
| --- | --- |
| `import '@isocialpractice/napkin-sketch/markdown'` | Gives `@isocialpractice/napkin-sketch` marked's lexer and highlight.js with 36 languages |
| `import { markdownToType } from '@isocialpractice/napkin-sketch/markdown'` | Markdown read with marked's lexer |
| `import { registerAccentLanguage } from '@isocialpractice/napkin-sketch/markdown'` | One more of highlight.js's 193 languages |
| `import { drawMarkdown } from '@isocialpractice/napkin-sketch/markdown'` | A whole Markdown file drawn as SVG |

## A Markdown file

| Call | Gives |
| --- | --- |
| `drawMarkdown(source, options?)` | `{ ok, svg, diagnostics, script }`: the file drawn as SVG, every diagnostic at a line of the file |
| `markdownScript(source, options?)` | `{ script, diagnostics, page, bodyLine }`: the napkin script it becomes |
| `readMarkdownFile(source, options?)` | `{ body, bodyLine, page, background, size, margin, font, given, diagnostics }` |
| `options.size`, `options.margin` | The defaults for what the front matter leaves out: 16 and 40 |
| `options.measure` | What the fit measures with, and `drawMarkdown` lays the text out with: the built-in face's unless given |
| `options.inks` | `text`, `heading`, `rule`, `code`, `codeHighlight`, `codeText`, `panel`, `codeColors`, `quote`, `link`: each optional, Markdown Flow's own unless given |
| `options.codeFont` | The family inline code and code blocks are set in, and fitted in |
| Placed with `placeBrand` | Every run stays text, where it was set; place a page with no `markdown-overflow` |

## Front matter

| Key | Takes | Unless given |
| --- | --- | --- |
| `page` | `480 320`, `6in 4in`, or a width alone: `480` | The page fits the text, in point type |
| `background` | `"#ffffff"`, `white`, or `none` | The page's own paper |
| `size` | The text's size: `16`, `12pt` | `16` |
| `margin` | One length, on every side | `40` |
| `font` | A family name | The script's default |
| Not YAML | `key: value` lines between `---` and `---` or `...`; anything else warns | |
| Codes | `front-matter-key`, `front-matter-value`, `markdown-overflow`: warnings, at the file's lines | |

## From the command line and the app

| Want | Do |
| --- | --- |
| SVG and PNG of `notes.md` | `napkin-sketch draw notes.md --to svg,png` |
| What its front matter cannot use | `napkin-sketch check notes.md` |
| Standard input, or any extension, as Markdown | `napkin-sketch draw - --markdown` |
| From Node | `drawFile('notes.md', { formats: ['svg', 'png'] })` in `@isocialpractice/napkin-sketch/node` |
| In the app, following the file | File > Import, then **Linked**: a new layer, re-read as the file changes |
| In the app, a copy of its own | File > Import, then **Raw Data**; Type > Embed Markdown makes a linked text one |

## Markdown Flow

| Call | Gives |
| --- | --- |
| `markdownToType(source)` | `{ text, runs, paras, configs, map, blocks }`: what a text shows |
| `markdownShown(text)` | The text as it is drawn, or null with no lexer |
| `withMarkdownConfigs(text, configs)` | The text with the Markdown configurations it lacks |
| `markdownMissing(text)` | Its fenced blocks in a language not installed |
| `MARKDOWN_CONFIG_NAMES` | Markdown Heading 1 to 6, Code, Code Block, Quote, Link |
| `MARKDOWN_THEME.headingRule`, `.codePanel` | The rule under headings 1 and 2; a code block's pad and rounded corners |
| `markdownEnter(source, index)` | What Enter does there: a list or a quote carried on |

## Clean Language Accents

| Call | Gives |
| --- | --- |
| `accentRuns(code, language)` | `{ runs, language, missing }` |
| `applyAccent(text, range, language)` | The paragraphs a stretch touches accented; null takes it off |
| `accentLanguage(name)` | A language by id, name or alias |
| `ACCENT_LANGUAGES`, `COMMON_ACCENT_LANGUAGES` | All 193; the 36 installed to begin with |
| `registerAccentLanguage(id, definition)` | Installed; a common one needs no definition |
| `unregisterAccentLanguage(id)`, `accentLanguagesInstalled()` | Taken away; the ids installed |

## Themes

| Call | Does |
| --- | --- |
| `ACCENT_THEMES.light`, `.dark` | Napkin Light and Napkin Dark: a shade, a base and nine colors |
| `setAccentOptions({ theme })` | `auto` (each page's paper), `light` or `dark` for all |
| `setAccentOptions({ detect: true })` | A fenced block with no language read for one |
| `accentThemeFor(background)` | The theme a page's paper picks |
| `withAccentPage(background, make)` | `make` colored for a page on that paper |

## In a script

| Want | Write |
| --- | --- |
| A Markdown note | `text "# Acme Corp\n\n- one" at 40 60 markdown` |
| Its headings restyled | `textconfig "Markdown Heading 1" color #27486d` |
| Code colored | `accent python`, then the `text` |
| Code plain again | `accent none` |

## Readers of your own

| Call | Takes |
| --- | --- |
| `setMarkdownLexer(lexer)` | Markdown to marked's tokens; null for none |
| `setAccentHighlighter(highlighter)` | `{ highlight, highlightAuto, resolve }`; null for none |
| `hljsHtmlToRuns(html, theme)` | highlight.js's HTML read into colored runs, never rendered |
