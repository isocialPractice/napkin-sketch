# API cheatsheet

[API hub](API.md) · [Quickstart](API-QUICKSTART.md) · **Cheatsheet**

The whole API on one page: every verb, the command line, the imports, the render options and the exit codes.

## Every verb

<!-- verb-lines:start -->
| Category | Verb | Written | Does |
| --- | --- | --- | --- |
| Document | `napkin` | `napkin <version>` | The language version the script was written for. The first line of a script; without it version 1 is assumed, with a warning. |
| Document | `page` | `page <paper> [portrait\|landscape]`<br>`page <width> <height> [portrait\|landscape]` | The page size: a named size (a3, a4, a5, letter, legal, tabloid, square, slide, napkin) or a width and a height, turned portrait or landscape. |
| Document | `background` | `background <color>`<br>`background none` | The page color, or none for a transparent page. |
| Document | `name` | `name "<name>"` | The page's name, and the file stem it is written under. |
| Document | `units` | `units px\|in\|mm\|pt` | The unit bare numbers are read in from here on: px, in, mm or pt. Pixels until changed. |
| Document | `seed` | `seed <n>` | The seed for the hand-drawn pass. One script and one seed draw the same bytes every run. |
| Document | `newpage` | `newpage ["<name>"]` | Starts another page the same size, carrying the paint state across. |
| Layers | `layer` | `layer "<name>" [opacity <0-1>] [hidden] [locked]` | A drawing layer. Marks after it go on it until the next layer. |
| Layers | `group` | `group "<name>" [opacity <0-1>] [hidden] [locked] { ... }` | A group layer. The layer and group lines in its block become its children. |
| Layers | `clip` | `clip ["<name>"] { ... }` | A clip group: everything its block draws shows only inside the block's last closed shape, in paint order, which paints nothing while it clips - the app's Make Clipping Mask. Without a closed shape in it, the block is a plain group. |
| Paint | `tool` | `tool pen\|marker\|copic\|pencil\|eraser\|brush` | The kind of mark: pen (the app's Brush; brush is taken for it), marker (translucent, so overlapping passes build up like ink), copic (a broad, angled nib), pencil (a lead through the paper's grain; pencil picks one) or eraser (cuts its line's swath out of the marks drawn before it on its layer, as the app's Eraser does, and draws nothing of its own). |
| Paint | `color` | `color <color>` | The ink color of every mark after it. |
| Paint | `width` | `width <length>` | The stroke width of every mark after it. |
| Paint | `opacity` | `opacity <0-1>` | The opacity of every mark after it, from 0 to 1. |
| Paint | `fill` | `fill <color>`<br>`fill none` | The fill color of closed shapes after it, or none. |
| Paint | `gradient` | `gradient linear <angle> (<color> <offset>, ...)`<br>`gradient radial (<color> <offset>, ...)`<br>`gradient none` | A gradient fill for closed shapes after it: linear at an angle, or radial from the centre out, or none. |
| Paint | `stroke` | `stroke on\|off` | Turns the outline on or off. With it off, a closed shape is its fill alone. |
| Paint | `style` | `style solid\|dashed\|dotted` | The outline's dash: solid, dashed or dotted. |
| Paint | `profile` | `profile uniform\|rounded\|tapered\|wave` | How the width runs along a brush or marker stroke: uniform, rounded, tapered or wave. |
| Paint | `nib` | `nib <degrees>` | The angle of the copic nib, in degrees. |
| Paint | `pencil` | `pencil <grade> [<color>]` | Takes up the Pencil at a grade: graphite alone, 9H to 9B, or charcoal (HB to 6B), compressed (2B to 6B) or vine (hard, medium, soft) and its grade. Every mark after it is drawn with that lead through the paper's grain, in its tone - or in the color given, a colored pencil. The width is the line's own; the app's softer leads draw broader at one tool width. |
| Paint | `rough` | `rough <0-1> [passes 1\|2] [overshoot <length>]`<br>`rough off` | The hand-drawn pass for every mark after it: 0 is exact, 1 is clearly drawn by hand, and off is 0. Seeded, so it draws the same way every run. |
| Paint | `font` | `font "<family>" [<size>]`<br>`font <size>` | The font family and size of text after it. |
| Paint | `character` | `character [face "<face>"] [tracking <n>] [kern <n>] [kerning auto\|none] [leading <length>] [spacing <n>%] [caps normal\|all\|small] [hscale <n>%] [vscale <n>%] [shift <length>] [rotate <degrees>] [highlight <color>] [super\|sub] [underline] [strike]`<br>`character reset` | The character attributes of text after it: its face, tracking, kerning, leading, word spacing, capitals, scales, baseline shift, turn and highlight, and whether it is a superscript or a subscript, underlined or struck through. reset puts every one back. |
| Paint | `paragraph` | `paragraph [align left\|center\|right\|justify] [indent <left> [<right>]] [first <length>] [before <length>] [after <length>] [hyphenate\|nohyphenate] [list bullet\|number\|none] [level <n>]`<br>`paragraph reset` | The paragraph attributes of text after it: its alignment, its indents, the space before and after it, whether it hyphenates, and a bulleted or numbered list at a level. reset puts every one back. |
| Paint | `textconfig` | `textconfig "<name>" [face "<face>"] [tracking <n>] [kerning auto\|none] [leading <length>] [spacing <n>%] [caps normal\|all\|small] [hscale <n>%] [vscale <n>%] [shift <length>] [rotate <degrees>] [highlight <color>] [super\|sub] [underline] [strike] [size <size>] [family "<family>"] [color <color>]` | Defines a Text Configuration, a vector editor's Character Style: a named set of character attributes the book keeps, which text follows with config and its runs with config in their clauses. What a text has of its own overrides it. Defined again under its name, it changes for every text that follows it. |
| Paint | `accent` | `accent <language>` | A Clean Language Accent for the next text: its paragraphs are colored as a language reads them - keywords, strings, numbers, comments, names - live as the app edits them. A language by its id or a name highlight.js knows it by (a name no word spells in quotes, "c++"), auto for the one the code reads most like, or none. It waits for the next text; one nothing takes is reported. |
| Shapes | `rect` | `rect <x> <y> <width> <height> [r <radius>]` | A rectangle, with rounded corners when r is given. |
| Shapes | `circle` | `circle <cx> <cy> <r>` | A circle, drawn as four cubic curves rather than a polygon. |
| Shapes | `ellipse` | `ellipse <cx> <cy> <rx> <ry>` | An ellipse, from its centre and two radii. |
| Shapes | `line` | `line <x1> <y1> <x2> <y2>` | A straight line between two points. |
| Shapes | `polygon` | `polygon <x> <y>, <x> <y>, ... [r <radius>]` | A closed shape through a list of points, with rounded corners when r is given. |
| Shapes | `polyline` | `polyline <x> <y>, <x> <y>, ...` | An open line through a list of points. |
| Shapes | `star` | `star <cx> <cy> <outer> <inner> <count>` | A star with the given number of points, between an outer and an inner radius. |
| Shapes | `arc` | `arc <cx> <cy> <r> <from> <to>` | An open arc of a circle between two angles, in degrees clockwise from three o'clock. |
| Shapes | `spiral` | `spiral <cx> <cy> <r> <turns>` | A spiral winding out from its centre to the radius over the given number of turns. |
| Shapes | `shape` | `shape "<name>" at <x> <y> size <width> [<height>]` | A named shape from the built-in library, drawn in a box from x, y. With one size its longer side is that long and it keeps its proportions; with a width and a height it is stretched to fill them. |
| Shapes | `wipe` | `wipe in\|out-front\|out-back\|mid\|outer\|clean { ... }` | Combines the marks its block draws, as the app's Wipe Stacks do, and draws what is left in their place: in (Wipe In, their union), out-front (Subtract Top from Below: the bottom one less the rest), out-back (Subtract Below from Top: the top one less the rest), mid (Mid Wipe: where all of them overlap), outer (Outer Wipes: where an odd number overlap) or clean (Clean Wipe: every piece of their overlaps, a mark each). What is left is painted as the topmost mark, or as the bottom one for out-front; text, pictures and eraser marks in the block are passed over. The block keeps its paint and transforms to itself, as a group does, and effects written just before it go on what it leaves. |
| Shapes | `stack` | `stack merge\|remove <points> { ... }` | Stacks the marks its block draws as the app's Shape Stacker does, at the pieces under its points - the places where the marks overlap and where they do not: merge makes those pieces one shape, painted as the topmost mark over the first point, and each mark keeps what was not merged; remove takes them away from every mark. Text, pictures and eraser marks in the block are passed over. The block keeps its paint and transforms to itself, as a group does, and the points are where the stack line is. |
| Paths | `path` | `path "<svg path data>"`<br>`path { ... }` | One mark, from SVG path data or from a block of path steps. Each subpath of a compound path is one piece of the same mark. |
| Paths | `move` | `move <x> <y>` | Starts a new subpath at a point. |
| Paths | `to` | `to <x> <y>` | A straight segment to a point. |
| Paths | `by` | `by <dx> <dy>` | A straight segment by an offset from the current point. |
| Paths | `curve` | `curve <c1x> <c1y> <c2x> <c2y> <x> <y>` | A cubic curve to a point, steered by two handles. |
| Paths | `smooth` | `smooth <c2x> <c2y> <x> <y>` | A cubic curve whose first handle mirrors the last one, so the join stays smooth. |
| Paths | `through` | `through <x> <y>, <x> <y>, ...` | A smooth curve through a list of points. Inside a path block it continues the subpath; outside one it is an open mark of its own. |
| Paths | `close` | `close` | Closes the current subpath back to its start. |
| Paths | `split` | `split <x> <y>` | Cuts the topmost mark drawn so far whose path passes within 4 px of a point, where the point lands on it, as the app's Split does: an open path becomes two, a closed one opens there, and a compound shape gives up the ring that was cut, as an open mark of its own. Nothing moves, and the pieces take the mark's place on its layer. In a wipe or a stack block it cuts among the marks the block has drawn. |
| Paths | `smear` | `smear <width> <strength> <x> <y>, <x> <y>, ...` | A pass of the Smear, a blending stump, along a list of points: it spreads the graphite of every pencil mark drawn so far that it reaches, along the drag, as the app's Smear does. The width is the stump's, scaled by the transform as a width is, and the strength from 0 to 1. In a wipe or a stack block it smears among the marks the block has drawn. |
| Paths | `warp` | `warp <x> <y> <radius> <dx> <dy>` | Liquify's Warp, as the app's Liquify does it: a brush pushed from the point by dx and dy, carrying what is under its centre the whole way, like clay. The brush reaches the marks drawn so far whose outline passes within its radius of the point, under the transform as a mark drawn there would be, and its effect falls off smoothly to nothing at the rim; the radius scales with the transform. Pencil marks are the Smear's, and text, pictures and eraser marks have no outline to bend: all are left as they are. Each mark it bends is fitted again after, so its anchors stay few. In a wipe or a stack block it bends among the marks the block has drawn. |
| Paths | `twirl` | `twirl <x> <y> <radius> <degrees>` | Liquify's Twirl: turns what is under a brush at the point about its centre, by the angle in degrees there - clockwise on the screen, as rotate turns - and less toward the rim, so distances from the centre are kept. The brush reaches the marks drawn so far whose outline passes within its radius of the point, under the transform as a mark drawn there would be, and its effect falls off smoothly to nothing at the rim; the radius scales with the transform. Pencil marks are the Smear's, and text, pictures and eraser marks have no outline to bend: all are left as they are. Each mark it bends is fitted again after, so its anchors stay few. In a wipe or a stack block it bends among the marks the block has drawn. |
| Paths | `pucker` | `pucker <x> <y> <radius> <amount>` | Liquify's Pucker: draws what is under a brush at the point in toward its centre, a point near the centre by the amount, 0 to 1, of its distance. The brush reaches the marks drawn so far whose outline passes within its radius of the point, under the transform as a mark drawn there would be, and its effect falls off smoothly to nothing at the rim; the radius scales with the transform. Pencil marks are the Smear's, and text, pictures and eraser marks have no outline to bend: all are left as they are. Each mark it bends is fitted again after, so its anchors stay few. In a wipe or a stack block it bends among the marks the block has drawn. |
| Paths | `bloat` | `bloat <x> <y> <radius> <amount>` | Liquify's Bloat: pushes what is under a brush at the point out from its centre, a point near the centre by the amount, 0 to 1, of its distance. The brush reaches the marks drawn so far whose outline passes within its radius of the point, under the transform as a mark drawn there would be, and its effect falls off smoothly to nothing at the rim; the radius scales with the transform. Pencil marks are the Smear's, and text, pictures and eraser marks have no outline to bend: all are left as they are. Each mark it bends is fitted again after, so its anchors stay few. In a wipe or a stack block it bends among the marks the block has drawn. |
| Transforms | `push` | `push` | Saves the transform, the paint state and the units, for the next pop to restore. |
| Transforms | `pop` | `pop` | Restores the transform, the paint state and the units the last push saved. |
| Transforms | `translate` | `translate <dx> <dy>` | Moves everything drawn after it. |
| Transforms | `rotate` | `rotate <degrees> [at <x> <y>]` | Turns everything drawn after it, clockwise in degrees, about the origin or a point given with at. |
| Transforms | `scale` | `scale <s> [<sy>] [at <x> <y>]` | Scales everything drawn after it, about the origin or a point given with at. One factor scales both ways. |
| Transforms | `mirror` | `mirror x\|y [at <position>]` | Reflects everything drawn after it: x swaps left and right across a vertical line, y swaps top and bottom across a horizontal one, at 0 unless given. |
| Control | `let` | `let <name> <value>` | Names a number for the expressions after it, in the current units. |
| Control | `define` | `define "<name>" { ... }` | Records a block of drawing under a name without drawing it, for place to draw. |
| Control | `place` | `place "<name>" [at <x> <y>] [scale <s>] [rotate <degrees>]` | Draws a definition, moved, scaled or turned. |
| Control | `repeat` | `repeat <count> [as <name>] { ... }` | Runs a block a number of times, counting from 0 in the name given with as. |
| Text and media | `text` | `text "<text>" at <x> <y> [size <size>] [box <width>] [inside "<path data>"] [along "<path data>"] [start <length>] [flip] [effect rainbow\|skew\|ribbon\|stair\|gravity] [align left\|center\|right\|justify] [vertical] [config "<name>"] [runs (<start> <end> [config "<name>"] <character clauses>, ...)] [markdown] [as marks]` | A text item, set and aligned, and editable in the app: Sideless Typing from its anchor, Sheet Typing in a box or inside a shape, or Path Typing along a path, set in its runs' styles, the whole of it following a Text Configuration with config. With markdown its text is Markdown, shown as it renders: Markdown Flow. With as marks the letters are drawn as brush strokes instead. |
| Text and media | `image` | `image "<asset or data URL>" at <x> <y> [size <width> [<height>]]` | Places an image: an asset the host supplied, by name, or a data URL. Nothing is read from disk. |
| Text and media | `link` | `link "<path>" at <x> <y> [size <width> [<height>]] [name "<layer name>"]` | Places a linked file: one selectable element that references the file instead of drawing its contents into the page. |
| Text and media | `use` | `use "<document>" [at <x> <y>] [scale <s>] [layer "<name>"]` | Copies in a document the host supplied, as a group, with its layers and anchors. |
| Effects | `effect` | `effect blur <radius>`<br>`effect brightness <amount>`<br>`effect contrast <amount>`<br>`effect saturate <amount>`<br>`effect grayscale [<0-1>]`<br>`effect sepia [<0-1>]`<br>`effect invert [<0-1>]`<br>`effect hue-rotate <degrees>`<br>`effect opacity <0-1>`<br>`effect drop-shadow <dx> <dy> <blur> <color> [spread <0-100>] [blend <mode>] [opacity <0-1>]`<br>`effect feather <radius>`<br>`effect bevel [inner\|outer] [size <n>] [depth <percent>] [angle <degrees>] [altitude <degrees>] [soften <n>] [up\|down] [light <color> [<0-1>]] [shade <color> [<0-1>]] [light-blend <mode>] [shade-blend <mode>]`<br>`effect emboss [emboss\|pillow] [size <n>] [depth <percent>] [angle <degrees>] [altitude <degrees>] [soften <n>] [up\|down] [light <color> [<0-1>]] [shade <color> [<0-1>]] [light-blend <mode>] [shade-blend <mode>]`<br>`effect inner-shadow <dx> <dy> <blur> <color> [choke <0-100>] [blend <mode>] [opacity <0-1>]`<br>`effect outer-glow [<blur>] [<color>] [spread <0-100>] [blend <mode>] [opacity <0-1>]`<br>`effect inner-glow [<blur>] [<color>] [choke <0-100>] [edge\|center] [blend <mode>] [opacity <0-1>]`<br>`effect splatter [preset <name>] [angle <degrees>] [overlap <n> [<variation>]] [width <n>] [curviness <percent> [<variation>]] [spacing <n> [<variation>]] [seed <n>]`<br>`effect warp <style> [bend <percent>] [horizontal\|vertical] [distort <percent> [<percent>]] [part whole\|lower\|upper]`<br>`effect extrude [<depth>] [rotate <x> <y> <z>] [perspective <degrees>] [shading plastic\|diffuse\|none\|wireframe] [hollow] [light <azimuth> <elevation> [<intensity> [<ambient>]]] [position <x> <y> <z>] [scale <x> <y> <z>]`<br>`effect revolve [angle <degrees>] [offset <n>] [axis left\|right] [segments <n>] [rotate <x> <y> <z>] [perspective <degrees>] [shading plastic\|diffuse\|none\|wireframe] [hollow] [light <azimuth> <elevation> [<intensity> [<ambient>]]] [position <x> <y> <z>] [scale <x> <y> <z>]`<br>`effect none` | An effect for the next layer, group or mark the script makes: a CSS filter function - blur, brightness, contrast, saturate, grayscale, sepia, invert, hue-rotate, opacity or drop-shadow, which is Outer Shadow - an appearance effect - feather, bevel, emboss, inner-shadow, outer-glow or inner-glow - or splatter, a vector editor's Scribble, which draws a mark's fill as a loose hatch (on a layer or a group it draws nothing) - or warp, a vector editor's Warp, which bends what takes it by a style, a layer's or a group's marks as one - or extrude and revolve, a vector editor's Classic 3D, which build a mark in depth and draw it as shaded faces (on a layer or a group they draw nothing). Any of them also takes `on fill` or `on stroke`, to work on that part of a mark alone, and `hidden`, to be kept without being drawn. Several stack in order, and none clears what is waiting. |
| Effects | `blend` | `blend <mode>` | How the next layer or group the script makes mixes with what is drawn under it, the page's background included: a Napkin Blend by its name or by Illustrator's - stack or multiply, sheer or screen, cover or luminosity. A blend is a layer's, so it waits for the next layer or group; normal sets one back. |
| Output | `crop` | `crop auto [pad <length>]`<br>`crop none`<br>`crop <x> <y> <width> <height>` | The box every output is cut to: auto fits the ink with room to spare, none keeps the page, or a box given outright. |
| Output | `registration` | `registration <x> <y> <width> <height>` | One box every page is written in, so frames drawn by one script line up when they are played in sequence. |
<!-- verb-lines:end -->

## The command line

<!-- commands:start -->
| Command | Does |
| --- | --- |
| `napkin-sketch draw <script \| ->` | Draw a napkin script or a Markdown file to svg, png, pdf, skbk or jsx files. |
| `napkin-sketch check <script \| ->` | Read and run a script or a Markdown file, report what is wrong, write nothing. |
| `napkin-sketch render <book.skbk>` | Write a sketch book as svg, png, pdf, skbk or jsx files, or its figure as animation frames. |
| `napkin-sketch verbs` | List napkin script's verbs and the shape library. |
| `napkin-sketch vendor <part...> --out <dir>` | Copy parts of the package into a project, pinned by version and hash, with a check that needs nothing installed. |
| `napkin-sketch prune [--keep <marks>] [--apply]` | Remove from this project's install what the parts it keeps do not need; without --apply, say what would go. |
<!-- commands:end -->

- `napkin-sketch draw card.napkin --to svg,png,pdf,skbk --out out --json`
- `napkin-sketch draw - --json < card.napkin` reads standard input; `napkin-sketch check card.napkin --strict` fails on warnings too

## The imports

| Import | For |
| --- | --- |
| `import { evaluate, drawSvg, renderSketch, renderBook, parseScript, createComposition } from '@isocialpractice/napkin-sketch'` | Scripts, compositions and the [drawing engines](docs/api/engines/CHEATSHEET.md), anywhere |
| `import { drawFile, drawToFiles, writeBook, loadAssets, resolveLinkFromDir } from '@isocialpractice/napkin-sketch/node'` | Files, in Node |
| `import { createComposition } from '@isocialpractice/napkin-sketch/graphic-design'`, and `/sharpen` and `/engines` alike | One part alone, without the editor: [the entries](docs/api/node/README.md#the-entries); `napkin-sketch vendor` copies one into a project |

## Render options

| Option | Default | Meaning |
| --- | --- | --- |
| `format` | `'svg'` | `svg`, `png`, `pdf` or `skbk` |
| `crop` | the whole page | `'auto'`, `{ mode: 'auto', pad: 12 }`, `'none'`, or `{ x, y, width, height }` |
| `registration` | none | One box for every page; wins over `crop` |
| `transparent` | `false` | No paper in the SVG or the PNG |
| `scale` | `1` | PNG pixels a page pixel |
| `resolveLink` | none | Reads linked files for the PNG |
| `decodeImage` | none | Decodes images the PNG cannot |
| `onWarning` | none | Told what a format left out |

## Exit codes

<!-- exit-codes:start -->
| Code | Meaning |
| --- | --- |
| `0` | It drew, the script checked clean, the book was written, the parts were vendored or checked clean, or a prune was planned or done. |
| `1` | The arguments were wrong: an unknown option, a bad value, no script. Nothing is written. |
| `2` | The script had errors, render was given a file that is not a book, or --animate found no figure on its page; with --strict, anything reported at all. What could be drawn is written, unless --strict. |
| `3` | A file could not be read or written. A linked file that could not be read is drawn as its placeholder and the files are written; for anything else, nothing is. |
| `4` | draw --prompt got no script back: the AI helper is not installed, is not signed in, or failed. Nothing is written. |
| `5` | vendor --check found a vendored folder that does not match its VENDOR.json: a file that differs, is missing, or was added. |
<!-- exit-codes:end -->

## Every category

<!-- categories:start -->
| Category | What it covers | Pages |
| --- | --- | --- |
| [The napkin script language](docs/api/language/README.md) | The syntax, values and expressions, the object form, every verb, and every diagnostic code. | [reference](docs/api/language/README.md), [quickstart](docs/api/language/QUICKSTART.md), [cheatsheet](docs/api/language/CHEATSHEET.md) |
| [Drawing with napkin script](docs/api/drawing/README.md) | What each instruction draws: pages, layers, paint, shapes, paths, the shape library, the hand-drawn pass, text, images, links and effects. | [reference](docs/api/drawing/README.md), [quickstart](docs/api/drawing/QUICKSTART.md), [cheatsheet](docs/api/drawing/CHEATSHEET.md) |
| [The graphic design API](docs/api/compose/README.md) | Compositions built in code - shapes, text, media, masks, gradients, effects - rendered to SVG or PNG. | [reference](docs/api/compose/README.md), [quickstart](docs/api/compose/QUICKSTART.md), [cheatsheet](docs/api/compose/CHEATSHEET.md) |
| [Writing a drawing out](docs/api/output/README.md) | SVG, PNG, PDF, .skbk and an Illustrator script from one call, the box every format is cut to, and what each format keeps. | [reference](docs/api/output/README.md), [quickstart](docs/api/output/QUICKSTART.md), [cheatsheet](docs/api/output/CHEATSHEET.md) |
| [The napkin-sketch command line](docs/api/cli/README.md) | draw, check, render and verbs from a shell or any language, with --json and exit codes. | [reference](docs/api/cli/README.md), [quickstart](docs/api/cli/QUICKSTART.md), [cheatsheet](docs/api/cli/CHEATSHEET.md) |
| [Using napkin-sketch from code](docs/api/node/README.md) | The package's entries, ES modules and CommonJS, types, the result object, and what throws. | [reference](docs/api/node/README.md), [quickstart](docs/api/node/QUICKSTART.md), [cheatsheet](docs/api/node/CHEATSHEET.md) |
| [Markdown Flow and Clean Language Accents](docs/api/markdown/README.md) | @isocialpractice/napkin-sketch/markdown: marked's lexer and highlight.js for napkin-sketch, Markdown read as a text shows it, a whole Markdown file drawn with its front matter as the page, code colored by its language, and a language installed beyond the common 36. | [reference](docs/api/markdown/README.md), [quickstart](docs/api/markdown/QUICKSTART.md), [cheatsheet](docs/api/markdown/CHEATSHEET.md) |
| [The drawing engines](docs/api/engines/README.md) | The functions the app's tools stand on: regions combined and cut, the Eraser, the Wipe Stacks and the Shape Stacker, Split, clipping masks, the Pencil's grades and grain, the Smear and Liquify; blends, effects, Splatter, Warp and 3D; type, its layout, hyphenation and fonts; Text Configurations and Composition Styles. | [reference](docs/api/engines/README.md), [quickstart](docs/api/engines/QUICKSTART.md), [cheatsheet](docs/api/engines/CHEATSHEET.md) |
| [Working with other programs](docs/api/interop/README.md) | Illustrator and Inkscape through SVG, an Illustrator script that rebuilds a drawing, files linked from elsewhere, and what survives a round trip. | [reference](docs/api/interop/README.md), [quickstart](docs/api/interop/QUICKSTART.md), [cheatsheet](docs/api/interop/CHEATSHEET.md) |
| [The AI helpers](docs/api/ai/README.md) | Experimental. The graphic-designer and scripting helpers: design languages, brand resources, scripts drawn from a request, and how an agent reads these pages. | [reference](docs/api/ai/README.md), [quickstart](docs/api/ai/QUICKSTART.md), [cheatsheet](docs/api/ai/CHEATSHEET.md) |
<!-- categories:end -->
