# napkin-sketch

`Ctrl + click` to [read the docs](https://isocialpractice.github.io/napkin-sketch/).

![napkin-sketch: its logo beside the app, a sketch on the canvas with the Layers and Properties panels open](https://raw.githubusercontent.com/isocialPractice/napkin-sketch/main/assets/bannerImage.png)

Quick and easy computer sketching with a drawing GUI that simulates pen and
paper/napkin sketching — featuring an **auto-sharpen** algorithm that turns
stiff, computer-drawn strokes into cleaner, more hand-drawn forms.

Draw with a **mouse, touchscreen, or pen** (pressure-aware), then let
napkin-sketch straighten your lines, round out your circles, square up your
boxes, and re-introduce a subtle organic wobble so the result still reads as
hand-drawn rather than vector-perfect.

## Getting Started

1. **Download.** From npm, for the command line and the API:

   ```bash
   npm install -g @isocialpractice/napkin-sketch
   ```

   or clone the repository:

   ```bash
   git clone https://github.com/isocialPractice/napkin-sketch.git
   cd napkin-sketch
   ```

2. **Install.** Nothing more from npm. In a clone:

   ```bash
   npm install
   npm run build
   ```

3. **Run.** `napkin-sketch` opens the app, once `napkin-sketch --install-gui`
   has added it; in a clone, `npm start` builds, then opens a new blank sketch.
4. **Check it works.** Save the card script under
   [Drawing from a script](#drawing-from-a-script) as `card.napkin`, then draw
   it with no window (in a clone, after `npm link`):

   ```bash
   napkin-sketch draw card.napkin --to svg
   ```

   It prints `card.svg`, and writes the card beside the script.

## Documentation

**New here?** [The Quickstart](https://isocialpractice.github.io/napkin-sketch/quickstart.html) gets you
from a fresh clone to a sharpened sketch in five minutes, and
[the Cheatsheet](https://isocialpractice.github.io/napkin-sketch/cheatsheet.html) puts every shortcut, CLI
flag, and npm script on one page. Drawing from a script rather than by hand?
[The API quickstart](https://isocialpractice.github.io/napkin-sketch/api/quickstart.html) is the whole API
in five steps, [the API overview](https://isocialpractice.github.io/napkin-sketch/api/index.html) is the map
of its documentation, and [the API cheatsheet](https://isocialpractice.github.io/napkin-sketch/api/cheatsheet.html)
puts every verb and flag on one page. The manual itself - every tool,
gesture, menu and setting - is on the
[documentation site](https://isocialpractice.github.io/napkin-sketch/index.html),
written from the Markdown in [`docs/site-src/`](https://github.com/isocialPractice/napkin-sketch/tree/main/docs/site-src).

## [Features](https://isocialpractice.github.io/napkin-sketch/guide/index.html)

- **Draws like a pen** - a pressure-aware brush and marker, a Copic marker with a
  turnable nib, a pencil with a drawing class's kit of graphite and charcoal
  drawn through the paper's grain and a stump to blend it, erasers that cut
  the marks themselves, and text:
  [Tools](https://isocialpractice.github.io/napkin-sketch/guide/tools.html),
  [Gestures and input](https://isocialpractice.github.io/napkin-sketch/guide/gestures.html).
- **Sharpens by hand** - squares up boxes and rounds out circles, and keeps a
  wobble: [Sharpening](https://isocialpractice.github.io/napkin-sketch/guide/sharpen.html).
- **Edits like a vector editor** - anchors and handles, stroke profiles, the
  Transform box, Rotate, Mirror, Mesh Warp, Liquify, which bends marks as
  Illustrator's Warp tools do, and the Wipe Stacks, the Shape Stacker and
  Split, which combine and cut shapes as Illustrator's Pathfinder, Shape
  Builder and Scissors do:
  [Vector paths](https://isocialpractice.github.io/napkin-sketch/guide/vector-paths.html),
  [Transform](https://isocialpractice.github.io/napkin-sketch/guide/transform.html),
  [the Shape Stacker](https://isocialpractice.github.io/napkin-sketch/guide/tools.html#shape-stacker),
  [Split](https://isocialpractice.github.io/napkin-sketch/guide/tools.html#split).
- **Sets type as a vector editor does** - typed on the canvas, in a box, in a
  shape or along a path, with a Type panel of character and paragraph
  attributes, Text Configurations and Expand Text to Shape; Markdown Flow,
  which shows Markdown as it renders, and Clean Language Accents, which color
  code as its language reads it:
  [Type](https://isocialpractice.github.io/napkin-sketch/guide/type.html).
- **Keeps things in order** - layers and groups, clipping masks, and pages
  of any size:
  [Layers](https://isocialpractice.github.io/napkin-sketch/guide/layers.html),
  [Clipping masks](https://isocialpractice.github.io/napkin-sketch/guide/layers.html#clipping-masks),
  [Pages](https://isocialpractice.github.io/napkin-sketch/guide/pages.html).
- **Restyles a page in one click** - Composition Styles, rules keyed by layer
  name, from a panel, the command line or code:
  [Composition Styles](https://isocialpractice.github.io/napkin-sketch/guide/composition-styles.html).
- **Effects and blends, as Illustrator's Appearance and Transparency panels
  have them** - shadows, glows, bevels, embosses, feathers, blurs and color
  adjustments, Splatter's scribbled fill, Warp's twelve styles, and 3D Extrude
  and Revolve turned with a gumball, on a mark's fill, its stroke or the
  whole of it, reordered and switched off in the Appearance panel, and
  following the mark through a scale, a turn or a mirror; and sixteen blend
  modes on layers and groups, under napkin names:
  [Effects](https://isocialpractice.github.io/napkin-sketch/guide/effects.html),
  [Blend modes](https://isocialpractice.github.io/napkin-sketch/guide/layers.html#blend-modes).
- **Round-trips SVG** - imports another editor's layers, curves, gradients and
  clipping masks, and exports them small, with PNG, JPEG and PDF beside:
  [Import and export](https://isocialpractice.github.io/napkin-sketch/guide/import-export.html).
- **Eleven menus and your own keys** - every command in the menu bar, every key
  changeable:
  [Menus and shortcuts](https://isocialpractice.github.io/napkin-sketch/guide/menus-and-shortcuts.html).
- **Writes scripts** - a file, the selected layers or the session's history as
  napkin script: [Automate](https://isocialpractice.github.io/napkin-sketch/guide/automate.html).
- **Draws from scripts** - from a shell, from Node or from any language, with
  no window, and the engines behind the tools are functions a program calls:
  [Drawing from a script](#drawing-from-a-script),
  [The drawing engines](https://isocialpractice.github.io/napkin-sketch/api/engines/index.html).
- **Embeds** - the editor, or only its engine, in a page of your own:
  [Embedding the editor](#embedding-the-editor).
- **Animates, optionally and experimentally** - an add-on that draws frames with an AI helper:
  [Animation Mode](#animation-mode).

## [Installation](https://isocialpractice.github.io/napkin-sketch/install.html)

Requires **Node.js 22.12 or newer**. Beside the command
[Getting Started](#getting-started) installs, the desktop app when you want
it, and the API in a project of your own:

```bash
napkin-sketch --install-gui                      # the desktop app and Electron, about 100 MB
npm install @isocialpractice/napkin-sketch      # the API, in a project of your own
```

The package carries no Electron, so the drawing commands and the API run
wherever Node does. `napkin-sketch --install-gui` adds the desktop app as a
second package, `@isocialpractice/napkin-sketch-gui`, at the command's own
version; `napkin-sketch` then opens it, and `--uninstall-gui` removes it.
From a clone, the app builds and runs in place, as Getting Started runs it.

`npm link` puts the `napkin-sketch` command on your path, and
`npm run dist:win` (or `dist:mac`, `dist:linux`) builds a native installer into
`release/`. If `npm install` or `npm start` fails on Linux or macOS, see
[Troubleshooting install errors](https://isocialpractice.github.io/napkin-sketch/install.html#troubleshooting-install-errors).

## [Usage](https://isocialpractice.github.io/napkin-sketch/guide/command-line.html)

```bash
napkin-sketch [option] [target]
```

| Parameter                | Description                                                           |
| :----------------------- | :-------------------------------------------------------------------- |
| `-b, --book`             | Open a saved sketch book file, using the `.skbk` extension.           |
| `-n, --new`              | New sketch, using `unnamed` or the name passed as `[target]`.         |
| `-f, --full-screen`      | Open the GUI window full screen; the default window is maximized.     |
| `-i, --import`           | Import an SVG, PDF, PNG, JPEG, GIF or WebP into the opening sketch.    |
| `-m, --multiple-imports` | Import a comma-separated list of files, laid out in a grid.           |
| `--sharpen`              | Auto-sharpen a saved sketch so it appears more hand-drawn, then open. |
| `--install-gui`          | Install the desktop app and Electron, about 100 MB.                   |
| `--uninstall-gui`        | Remove the desktop app; `--here` with either, for this project.       |

`napkin-sketch draw`, `check`, `render` and `verbs` run with no window at all;
see [Drawing from a script](#drawing-from-a-script).

## [In-app controls](https://isocialpractice.github.io/napkin-sketch/guide/menus-and-shortcuts.html)

`Ctrl` is `Cmd` on macOS. The app opens with the Select tool in hand:

| Do this                 | Press              |
| :---------------------- | :----------------- |
| Draw with the brush     | `B`                |
| Select                  | `S`                |
| Sharpen the whole page  | `H`                |
| Undo / redo             | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Save                    | `Ctrl+S`           |
| Quick Settings          | `Ctrl+,`           |

Every command's keys are in the
[shortcut table](https://isocialpractice.github.io/napkin-sketch/guide/menus-and-shortcuts.html#keyboard-shortcuts)
and in [the Cheatsheet](https://isocialpractice.github.io/napkin-sketch/cheatsheet.html); **Edit > Edit Keyboard Shortcuts**
changes them. **Help > Verbose** opens this documentation inside the app,
with no network, and **Help > Tool Types** each menu's quickstart.

### [The Shape Eraser](https://isocialpractice.github.io/napkin-sketch/guide/tools.html#shape-eraser)

`Shift+E`, beside the Eraser: select the layers to cut, choose a rectangle,
ellipse, square or circle from the panel under its button, and drag it over
them - what it covers is gone from all of them, in one undo step. **Top
Path** cuts them with the closed path on top instead.

### [Animation Mode](https://isocialpractice.github.io/napkin-sketch/guide/animation-mode.html)

**Experimental.** An optional add-on, not part of a default install, that
draws animation frames with an agentic AI command-line tool you install and
sign in to yourself. Like the two helpers below, it runs that tool on your
account and at its cost, and its commands, forms and files may change in a
minor release.

### [Installing Animation Mode](https://isocialpractice.github.io/napkin-sketch/guide/animation-mode.html#installing-animation-mode)

In a clone: the app that `napkin-sketch --install-gui` adds has no Animation
Mode yet.

```bash
npm run animation-mode -- --install    # then restart the app
```

### [The graphic-designer helper](https://isocialpractice.github.io/napkin-sketch/ai-helpers.html#the-graphic-designer-helper)

**Experimental.** Reads an asset into a design language, then draws more
work like it.

### [The scripting helper](https://isocialpractice.github.io/napkin-sketch/ai-helpers.html#the-scripting-helper)

**Experimental.** Writes a napkin script from a request, for
`napkin-sketch draw --prompt`.

## [How auto-sharpen works](https://isocialpractice.github.io/napkin-sketch/guide/sharpen.html#how-auto-sharpen-works)

Each stroke is classified - straight line, circle or ellipse, polygon, or
freeform - rebuilt as an idealized shape, and given back a small, seeded
wobble so it still reads as drawn by hand.

## [The `.skbk` file format](https://isocialpractice.github.io/napkin-sketch/guide/skbk-format.html)

A sketch book is one human-readable JSON document, written atomically.

## [Embedding the editor](https://isocialpractice.github.io/napkin-sketch/embed.html)

```ts
import { NapkinSketch } from '@isocialpractice/napkin-sketch';
import '@isocialpractice/napkin-sketch/styles.css';

const editor = new NapkinSketch(document.getElementById('host')!);
```

## [Taking only a part](https://isocialpractice.github.io/napkin-sketch/embed.html#taking-only-a-part)

`@isocialpractice/napkin-sketch/graphic-design`, `/sharpen` and `/engines` load one part
without the editor. `napkin-sketch vendor` copies a part into a project that
installs nothing; `napkin-sketch prune` cuts an install to the parts it keeps.

## [Drawing with the graphic-design API](https://isocialpractice.github.io/napkin-sketch/embed.html#drawing-with-the-graphic-design-api)

Composes pages of text, shapes and images, and renders them to SVG or PNG
with no DOM.

## [Drawing from a script](https://isocialpractice.github.io/napkin-sketch/scripting.html)

```napkin
napkin 1
page 400 300
layer "Card"
color #1f2328 width 3 fill #ffe08a
rect 20 20 360 80 r 12
text "Acme Corp" at 200 70 size 28 align center
```

```bash
napkin-sketch draw card.napkin --to svg,png --out out
```

Usage example: https://gist.github.com/jhauga/aac31cbb61f788e4e21578c9039dda8e

## [Packaging a desktop installer](https://isocialpractice.github.io/napkin-sketch/develop/building.html#packaging-a-desktop-installer)

```bash
npm run dist
```

## [Testing](https://isocialpractice.github.io/napkin-sketch/develop/testing.html)

```bash
npm test
npm run build && npm run gui-check
npm run gui-check -- --background   # the same, with the computer still in use
```

## [Project structure](https://isocialpractice.github.io/napkin-sketch/develop/project-structure.html)

`src/` holds the app (`main/`, `renderer/`), the command line (`cli/`), the
package entries (`api/`) and the engine and language (`core/`); `docs/api/`
holds the API documentation and `docs/site-src/` the manual.

## [Development](https://isocialpractice.github.io/napkin-sketch/develop/building.html#development)

```bash
npm run build:watch  # Rebuild on change
npm run typecheck    # Type-check without emitting
npm run site         # Rewrite the documentation site from docs/site-src/ and docs/api/
```

## License

MIT. The code and data napkin-sketch bundles from others - `marked`,
`marked-highlight`, highlight.js and the en-US hyphenation patterns - keep
their own licenses, in [the third-party notices](https://isocialpractice.github.io/napkin-sketch/third-party-notices.html).
See [LICENSE](LICENSE).
