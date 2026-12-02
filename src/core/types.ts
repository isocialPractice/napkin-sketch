/**
 * Shared data model for napkin-sketch.
 *
 * A SketchBook (`.skbk` file) is a JSON document holding one or more Sketches.
 * Each Sketch has a stack of Layers and a list of Strokes; each Stroke is a
 * list of sampled Points and belongs to one layer (via its `layer` id).
 */

import type { BlendModeId } from './blend.js';
import type { Effect } from './effects.js';
import type { PencilChoice } from './pencil.js';
import type { TextConfig, TypeSpec } from './type/model.js';

/** A single sampled point along a stroke. */
export interface Point {
  /** X position in canvas pixels. */
  x: number;
  /** Y position in canvas pixels. */
  y: number;
  /** Normalized pen pressure (0–1). Defaults to 0.5 for mouse input. */
  pressure?: number;
  /** Timestamp (ms, relative to stroke start) used for velocity-aware sharpening. */
  t?: number;
  /**
   * Starts a new subpath. A compound shape (an outline with a hole, a ring,
   * an island) is one stroke whose points run through several closed
   * contours; the painter lifts the pen before a `move` point and the fill
   * rule punches the inner contours out of the outer one.
   */
  move?: true;
}

/**
 * Tool used to lay down a stroke or interact with the canvas.
 *
 * The Sketch Support tools (`rect`, `ellipse`, `curve`, `vector`, `bucket`,
 * `fill`, `eyedrop`), the Direct Select tool (`point`), Mesh Warp (`warp`),
 * Liquify,
 * the Shape Eraser, the Shape Stacker, Split and the Smear are UI-only:
 * they never
 * persist on a stroke. Shape tools and the Vector Path commit their
 * outlines as `pen` strokes, the bucket commits a filled `pen` shape, Fill
 * Color recolors existing strokes, Direct Select edits anchor points, and
 * the eyedropper commits nothing.
 */
export type Tool =
  | 'pen'
  | 'marker'
  | 'copic'
  | 'pencil'
  | 'eraser'
  | 'select'
  | 'point'
  | 'text'
  | 'image'
  | 'rect'
  | 'ellipse'
  | 'curve'
  | 'vector'
  | 'bucket'
  | 'fill'
  | 'eyedrop'
  | 'warp'
  | 'shape-eraser'
  | 'shape-stacker'
  | 'split'
  | 'smear'
  | 'liquify';

/**
 * Other names a tool is known by, taken wherever a tool is named on the way
 * in - a script's `tool`, the embedded editor's `setTool`. The app calls the
 * `pen` the Brush; files, the scripts the app writes, settings and saved
 * shortcuts keep the id, so nothing saved before the rename changes.
 */
export const TOOL_ALIASES = { brush: 'pen' } as const satisfies Record<string, Tool>;

/** Another name for a tool (see {@link TOOL_ALIASES}). */
export type ToolAlias = keyof typeof TOOL_ALIASES;

/** The tool a name means: an id as it is, another name as the tool it names. */
export function toolId<T extends Tool>(name: T | ToolAlias): T | (typeof TOOL_ALIASES)[ToolAlias] {
  return Object.prototype.hasOwnProperty.call(TOOL_ALIASES, name) ? TOOL_ALIASES[name as ToolAlias] : (name as T);
}

/**
 * A single layer in a sketch's layer stack. Layers paint in array order
 * (index 0 is the bottom); each stroke references its layer by id.
 */
export interface Layer {
  /** Stable id within the sketch. */
  id: string;
  /** Display name shown in the layers panel. */
  name: string;
  /** Layer opacity (0-1) applied to the layer's composited content. */
  opacity: number;
  /** Hidden layers are skipped when rendering and exporting. */
  visible: boolean;
  /** Locked layers reject drawing, selection, and erasing. */
  locked: boolean;
  /**
   * True for group rows. A group holds no strokes of its own; child layers
   * reference it via `parent`, and its visibility/opacity/lock apply to every
   * descendant. Groups may nest (a group's `parent` can be another group).
   */
  group?: boolean;
  /** Id of the parent group layer. Absent = top level. */
  parent?: string;
  /**
   * CSS filter effects drawn over the layer's finished picture - a group's,
   * everything it holds - before its opacity: see `core/effects.ts`. Lengths
   * are in page pixels.
   */
  effects?: Effect[];
  /**
   * A group's clipping mask: the id of a closed mark inside it, whose
   * interior is all the group shows; the mark paints nothing while it clips
   * (see `core/clip.ts`).
   */
  clip?: string;
  /**
   * How the layer's finished picture mixes with what is painted under it -
   * the page's paper included - by a Napkin Blend (`core/blend.ts`): Stack
   * Blend multiplies, Sheer Blend screens, and so on. Absent is Normal. A
   * group with a blend paints what it holds as one picture and blends that.
   */
  blend?: BlendModeId;
  /**
   * A group's Isolate Blending, as Illustrator's Transparency panel has it:
   * the blends of what it holds mix only with each other, not with what is
   * under the group.
   */
  isolate?: boolean;
}

/**
 * A Vector Path anchor point with optional Bézier direction handles, stored
 * as absolute positions. The segment leaving an anchor is a cubic Bézier
 * B(t) = (1-t)³P0 + 3(1-t)²tP1 + 3(1-t)t²P2 + t³P3 where P0/P3 are the two
 * anchors, P1 is this anchor's `hOut`, and P2 is the next anchor's `hIn`; a
 * missing handle collapses onto its anchor, so two plain corners join with a
 * straight segment.
 */
export interface VectorAnchor {
  /** Anchor position (a path endpoint). */
  p: { x: number; y: number };
  /** Incoming direction handle (control point of the arriving segment). */
  hIn?: { x: number; y: number };
  /** Outgoing direction handle (control point of the leaving segment). */
  hOut?: { x: number; y: number };
  /**
   * Starts a new subpath (see {@link Point.move}). A closed compound path
   * closes every subpath; the segment back to each subpath's own first
   * anchor is implied, never stored.
   */
  move?: true;
  /**
   * The pen's pressure at this anchor (0-1), on a stroke fitted from freehand
   * samples: the points sampled back from the anchors run it evenly from one
   * anchor to the next. A Vector Path's anchors have none.
   */
  pressure?: number;
}

/** One color stop along a gradient fill. */
export interface GradientStop {
  /** Position along the gradient axis, 0 (start) to 1 (end). */
  offset: number;
  /** CSS color string. */
  color: string;
}

/**
 * A gradient painted inside a closed stroke outline, in place of a flat fill.
 * A linear gradient runs across the shape's bounding box at `angle` degrees
 * (0 = left to right, increasing clockwise); a radial gradient runs from the
 * box's centre out to the corner.
 */
export interface Gradient {
  /** Gradient geometry. */
  type: 'linear' | 'radial';
  /** Linear only: direction in degrees. Absent = 0 (left to right). */
  angle?: number;
  /** Two or more stops, ordered by offset. */
  stops: GradientStop[];
}

/** Dash pattern painted along a stroke's outline. */
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

/** Every stroke style, in the order the properties panel lists them. */
export const STROKE_STYLES: StrokeStyle[] = ['solid', 'dashed', 'dotted'];

/**
 * How a stroke's width runs along its length. `'uniform'` is the constant
 * line every stroke had before profiles, and the absent state on a stroke;
 * the rest are defined, and measured, in `stroke-profile.ts`.
 */
export type StrokeProfile = 'uniform' | 'rounded' | 'tapered' | 'wave';

/** Every stroke profile, in the order the Stroke Profile list shows them. */
export const STROKE_PROFILES: StrokeProfile[] = ['uniform', 'rounded', 'tapered', 'wave'];

/**
 * One pass of the Smear, a blending stump, over a Pencil mark
 * (`core/smudge.ts`): the drag's fitted anchors in page units - from where it
 * first reached the mark to as far as it carried graphite past it - with the
 * pen's pressure at each, the stump's width, and its strength, 0 to 1.
 */
export interface Smudge {
  path: VectorAnchor[];
  width: number;
  strength: number;
}

/**
 * A continuous drawing stroke, a text item when `tool === 'text'`, or a
 * placed raster image when `tool === 'image'`.
 */
export interface Stroke {
  /** Unique id within the sketch. */
  id: string;
  /** Tool used to create the stroke. */
  tool: Tool;
  /** CSS color string. */
  color: string;
  /** Nominal stroke width in pixels. */
  width: number;
  /** Raw sampled input points. For text items, `points[0]` is the anchor. */
  points: Point[];
  /**
   * Explicit stroke opacity (0-1). When absent, the tool default is used
   * (1 for pen/text, 0.38 for marker). Set via the Quick Opacity feature.
   */
  opacity?: number;
  /** Whether this stroke has already been auto-sharpened. */
  sharpened?: boolean;
  /**
   * Fill color (CSS) painted inside the stroke's closed outline before the
   * outline itself is drawn. Set by the paint bucket and Fill Shape features.
   */
  fill?: string;
  /**
   * Gradient fill painted inside the closed outline. Takes precedence over
   * `fill`, which is kept so removing the gradient restores the flat color.
   */
  gradient?: Gradient;
  /**
   * Dash pattern for the outline. Absent = `'solid'`. A dashed or dotted
   * stroke paints at a uniform width: the per-segment pressure taper would
   * restart the dash rhythm at every sample.
   */
  strokeStyle?: StrokeStyle;
  /**
   * How the outline's width runs along the stroke. Absent = `'uniform'`, the
   * constant line. Pen and marker strokes only: a Copic stroke's nib is its
   * width, and text, images and erasers have no outline to shape.
   */
  profile?: Exclude<StrokeProfile, 'uniform'>;
  /**
   * True when the profile's two sides are swapped: the stroke is the mirror
   * image of one drawn with it. Only an asymmetric profile - Wave - looks any
   * different; Mirror sets it so that a mirrored Wave leans the mirrored way.
   */
  profileMirrored?: boolean;
  /**
   * True when the outline is switched off, leaving a fill-only shape.
   * `color` and `width` are kept so the outline can be restored. Shapes
   * only: a text item's ink is its `color`, with no separate outline.
   */
  noStroke?: boolean;
  /**
   * Broad-nib rotation in degrees for Copic marker strokes (0 = horizontal,
   * increasing clockwise on screen). Only present when `tool === 'copic'`.
   */
  nibAngle?: number;
  /**
   * The pencil a Pencil mark was drawn with - graphite HB, vine charcoal soft -
   * which sets its grain, density and pressure response (`core/pencil.ts`).
   * Its tone is the mark's `color`. Only present when `tool === 'pencil'`.
   */
  pencil?: PencilChoice;
  /**
   * The Smear's passes over a Pencil mark, in the order made
   * (`core/smudge.ts`): each spreads its graphite along the drag. Only
   * present on a Pencil mark.
   */
  smudges?: Smudge[];
  /** Text content (only present when `tool === 'text'`). */
  text?: string;
  /** Font size in pixels (text items). */
  fontSize?: number;
  /** Font family (text items). */
  fontFamily?: string;
  /**
   * Fixed width for a text box drawn by dragging (text items only).
   * When 0 or absent the text box auto-sizes to its content. A text item set
   * as Sheet Typing in a rectangle that grows to fit writes its width here
   * too, for a build from before `typeset` to wrap it.
   */
  textBoxWidth?: number;
  /**
   * Everything a text item is beyond one style (text items only): its runs
   * of character attributes, its paragraphs' attributes, and whether it is
   * point, area or path type, with its frame or path. See
   * `core/type/model.ts`. `text`, `fontSize`, `fontFamily` and `color` stay
   * the base, kept in step with the first character, so a build that does
   * not know this field still sets the text in the style it starts in.
   */
  typeset?: TypeSpec;
  /**
   * Id of the layer this stroke belongs to. When absent the stroke paints on
   * the sketch's first (bottom) layer.
   */
  layer?: string;
  /**
   * Editable vector structure for strokes whose `points` were sampled from
   * Bézier anchors (Vector Path, Curve, and quick-curve commits). The Vector
   * Path tool edits these anchors and resamples `points` from them; strokes
   * without this field are plain freehand polylines.
   */
  vector?: {
    anchors: VectorAnchor[];
    closed?: boolean;
    /**
     * The anchors were fitted to a Pen, Marker or Copic stroke's samples
     * (`core/fit-curve.ts`) rather than placed with the Vector Path tool.
     * Direct Select and the writers treat both alike; Sharpen sharpens a
     * fitted stroke and fits its result again.
     */
    fitted?: true;
  };
  /** Image data URL (only present when `tool === 'image'`). */
  image?: string;
  /** Rendered image width in pixels (image items). `points[0]` is the top-left anchor. */
  imageWidth?: number;
  /** Rendered image height in pixels (image items). */
  imageHeight?: number;
  /**
   * A linked file: the item stands for the file at `href` rather than holding
   * its contents. On an image item, `image` then holds a placeholder, a dashed
   * box with the file's name, which is what the canvas draws and what a build
   * that does not know this field shows; an output that can read the file
   * draws the file. On a Markdown Flow text, it is a Markdown file, kind
   * `markdown`, whose body the text holds as its last copy: a build that does
   * not know this field shows that copy as a Markdown text of its own. See
   * `core/link.ts`.
   */
  link?: StrokeLink;
  /**
   * CSS filter effects - a blur, a shadow, a color shift - drawn over the
   * mark's finished picture, in order: see `core/effects.ts`. Lengths are in
   * page pixels. A build that does not know this field draws the mark plain.
   */
  effects?: Effect[];
}

/** The kinds of file a link names, read from its extension. */
export type LinkKind = 'svg' | 'png' | 'jpeg' | 'gif' | 'pdf' | 'markdown' | 'unknown';

/** A linked file: where it is, and what kind of file it is. */
export interface StrokeLink {
  /** The file's path or address as written, relative to wherever the host resolves links. */
  href: string;
  kind: LinkKind;
}

/** A single drawing surface (one "napkin"). */
export interface Sketch {
  /** Stable id within the book. */
  id: string;
  /** Display name / file-stem. */
  name: string;
  /** Surface width in pixels. */
  width: number;
  /** Surface height in pixels. */
  height: number;
  /**
   * How the page is sized. 'endless' (the default when absent) tracks the
   * window, so the drawing surface always fills the stage; 'sized' pins
   * width/height to the exact values chosen in Page Settings.
   */
  sizeMode?: 'endless' | 'sized';
  /** Background CSS color. */
  background: string;
  /** Layer stack, bottom first. Always holds at least one layer. */
  layers: Layer[];
  /** Ordered strokes (paint order = array order within each layer). */
  strokes: Stroke[];
  /** ISO creation timestamp. */
  createdAt: string;
  /** ISO last-modified timestamp. */
  updatedAt: string;
}

/** Top-level `.skbk` document. */
export interface SketchBook {
  /** File-format magic, always "napkin-sketch". */
  format: 'napkin-sketch';
  /** Schema version. */
  version: number;
  /** Book display name. */
  name: string;
  /** Pages in the book. */
  sketches: Sketch[];
  /**
   * The book's Text Configurations, a vector editor's Character Styles, in
   * the order the Type panel lists them: named sets of character attributes
   * that runs of text on any page follow (core/type/configs.ts).
   */
  textConfigs?: TextConfig[];
  /** ISO creation timestamp. */
  createdAt: string;
  /** ISO last-modified timestamp. */
  updatedAt: string;
}

/**
 * Current on-disk schema version. Version 2 introduced the layer stack;
 * version 3 added layer groups (`group`/`parent`) and stroke fills (`fill`);
 * version 4 adds a text item's `typeset` and the book's `textConfigs`. A build
 * that reads a version above its own still opens the file - reading what it
 * knows and dropping the rest - and says the file is newer than it is.
 */
export const SKETCHBOOK_VERSION = 4;

/** Canonical sketch-book file extension (without the dot). */
export const SKETCHBOOK_EXTENSION = 'skbk';

/** Default surface dimensions for a fresh sketch. */
export const DEFAULT_SURFACE = { width: 1280, height: 800 } as const;

/** Default paper-like background color (warm off-white "napkin"). */
export const DEFAULT_BACKGROUND = '#fcfaf5';

/** Default font family used by text items. */
export const DEFAULT_FONT_FAMILY =
  '"Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';

/** Default Copic broad-nib rotation in degrees. */
export const DEFAULT_NIB_ANGLE = 45;

/**
 * Default rendering opacity for strokes that carry no explicit opacity.
 * Markers are translucent so overlapping passes layer like real ink; the
 * Copic marker mimics alcohol ink, which builds a little more per pass.
 */
export function defaultOpacityFor(tool: Tool): number {
  if (tool === 'marker') return 0.38;
  if (tool === 'copic') return 0.5;
  return 1;
}

/**
 * The share of its width a line has at `pressure` (a mouse's 0.5 when it
 * carries none). The Brush and the Copic swell from 0.4 of it to all of it;
 * a Pencil's lead barely spreads, from 0.8, since pressure darkens a pencil
 * line rather than widening it (`core/pencil.ts`). A marker, an eraser and a
 * dashed line are even, which their painters decide.
 */
export function widthAtPressure(tool: Tool, pressure: number | undefined): number {
  const floor = tool === 'pencil' ? 0.8 : 0.4;
  return floor + (1 - floor) * (pressure ?? 0.5);
}

/**
 * Dash pattern (in canvas units) for a stroke style at a given width, ready
 * for `setLineDash` or an SVG `stroke-dasharray`. Dashes scale with the
 * stroke so a thick line does not read as a solid one. Dotted uses a
 * zero-length dash, which a round line cap renders as a circle.
 */
export function dashPatternFor(style: StrokeStyle | undefined, width: number): number[] {
  const unit = Math.max(1, width);
  if (style === 'dashed') return [unit * 3, unit * 2];
  if (style === 'dotted') return [0, unit * 2];
  return [];
}

/** True when a stroke paints an outline (a `noStroke` shape paints only its fill). */
export function hasOutline(stroke: Stroke): boolean {
  return stroke.noStroke !== true;
}

/**
 * Normalizes a gradient for painting: stops sorted by offset, clamped to
 * 0-1. Returns null when there is nothing paintable (fewer than two stops).
 */
export function normalizedStops(gradient: Gradient): GradientStop[] | null {
  const stops = gradient.stops
    .filter((s) => typeof s.color === 'string' && Number.isFinite(s.offset))
    .map((s) => ({ offset: Math.min(1, Math.max(0, s.offset)), color: s.color }))
    .sort((a, b) => a.offset - b.offset);
  return stops.length >= 2 ? stops : null;
}

/** Creates the two-stop linear gradient the properties panel starts from. */
export function createGradient(color = '#1f2328'): Gradient {
  return { type: 'linear', angle: 0, stops: [
    { offset: 0, color },
    { offset: 1, color: '#ffffff' },
  ] };
}

/**
 * True when a drawing stroke's outline forms a closed (or nearly closed)
 * shape: at least a triangle, with the endpoint gap small relative to the
 * perimeter. Used by the paint bucket, Fill Shape, and fill rendering.
 */
export function isClosedStroke(stroke: Stroke): boolean {
  if (stroke.tool === 'eraser' || isTextStroke(stroke) || isImageStroke(stroke)) return false;
  const pts = stroke.points;
  if (pts.length < 3) return false;
  let perimeter = 0;
  for (let i = 1; i < pts.length; i++) {
    perimeter += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const gap = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y);
  return perimeter > 0 && gap <= Math.max(20, perimeter * 0.15);
}

/** Returns true if a stroke is a text item. */
export function isTextStroke(stroke: Stroke): boolean {
  return stroke.tool === 'text' && typeof stroke.text === 'string';
}

/** Returns true if a stroke is a placed raster image item. */
export function isImageStroke(stroke: Stroke): boolean {
  return stroke.tool === 'image' && typeof stroke.image === 'string';
}

/** Creates a new layer with sensible defaults. */
export function createLayer(name = 'Layer 1'): Layer {
  return { id: createId('ly'), name, opacity: 1, visible: true, locked: false };
}

/** Creates a new (empty) layer group. */
export function createGroupLayer(name = 'Group 1'): Layer {
  return { ...createLayer(name), id: createId('gp'), group: true };
}

/**
 * Resolves a layer's effective visibility, opacity, and lock state by
 * combining it with every ancestor group (nested groups multiply opacity;
 * any hidden ancestor hides, any locked ancestor locks). Cycle-safe.
 */
export function effectiveLayer(
  sketch: Sketch,
  layer: Layer,
): { visible: boolean; opacity: number; locked: boolean } {
  let visible = layer.visible;
  let opacity = layer.opacity;
  let locked = layer.locked;
  const seen = new Set<string>([layer.id]);
  let parent = layer.parent;
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    const p = sketch.layers.find((l) => l.id === parent);
    if (!p) break;
    visible = visible && p.visible;
    opacity *= p.opacity;
    locked = locked || p.locked;
    parent = p.parent;
  }
  return { visible, opacity, locked };
}

/** A layer's visibility, opacity, and lock once its ancestors are folded in. */
export interface EffectiveLayerState {
  visible: boolean;
  opacity: number;
  locked: boolean;
}

/**
 * Every layer's effective state, resolved in one pass over the stack.
 *
 * {@link effectiveLayer} answers for one layer and walks its ancestors with a
 * linear search per level, so resolving the whole stack costs the square of
 * its height - and a page that gives every element its own layer (which is how
 * the editor commits marks) makes that the square of the drawing's size.
 * Anything that needs more than one layer's state - painting a frame, writing
 * an export, deciding what a click may pick - resolves the stack once here.
 *
 * Each layer is walked up only as far as the first ancestor already resolved,
 * then folded back down, so every layer is visited once in total however deep
 * the nesting goes. The answers match {@link effectiveLayer} exactly for any
 * well-formed stack.
 *
 * Cycle-safe, like its single-layer counterpart: a parent chain that loops
 * stops at the repeat rather than spinning. Cycles are not reachable through
 * the editor - `sanitizeLayerParents` breaks them on load and the reorder
 * paths refuse to create them - so this is a guard, not a code path, and
 * which link a loop is cut at is not meaningful either here or there.
 */
export function effectiveLayers(sketch: Sketch): Map<string, EffectiveLayerState> {
  const byId = new Map(sketch.layers.map((l) => [l.id, l]));
  const resolved = new Map<string, EffectiveLayerState>();

  for (const layer of sketch.layers) {
    if (resolved.has(layer.id)) continue;
    // Up to the first ancestor whose answer is known (or the top, or a
    // repeat), recording the chain on the way.
    const chain: Layer[] = [];
    const seen = new Set<string>();
    let state: EffectiveLayerState = { visible: true, opacity: 1, locked: false };
    let cursor: Layer | undefined = layer;
    while (cursor && !seen.has(cursor.id)) {
      const known = resolved.get(cursor.id);
      if (known) {
        state = known;
        break;
      }
      seen.add(cursor.id);
      chain.push(cursor);
      cursor = cursor.parent ? byId.get(cursor.parent) : undefined;
    }
    // Back down, outermost first, folding each layer into its parent's answer.
    for (let i = chain.length - 1; i >= 0; i--) {
      const l = chain[i];
      state = {
        visible: l.visible && state.visible,
        opacity: l.opacity * state.opacity,
        locked: l.locked || state.locked,
      };
      resolved.set(l.id, state);
    }
  }
  return resolved;
}

/** Ids of a group's descendants (children, grandchildren, …), cycle-safe. */
export function descendantLayerIds(sketch: Sketch, groupId: string): Set<string> {
  const ids = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const layer of sketch.layers) {
      if (ids.has(layer.id) || !layer.parent) continue;
      if (layer.parent === groupId || ids.has(layer.parent)) {
        ids.add(layer.id);
        grew = true;
      }
    }
  }
  return ids;
}

/**
 * Resolves the layer a stroke paints on. Strokes without a valid layer id
 * fall back to the sketch's first (bottom) non-group layer.
 */
export function layerOf(sketch: Sketch, stroke: Stroke): Layer {
  return (
    sketch.layers.find((l) => l.id === stroke.layer && !l.group) ??
    sketch.layers.find((l) => !l.group) ??
    sketch.layers[0]
  );
}

/** Returns the strokes belonging to one layer, in paint order. */
export function strokesOnLayer(sketch: Sketch, layerId: string): Stroke[] {
  return strokesByLayer(sketch).get(layerId) ?? [];
}

/**
 * Every stroke grouped by the layer it paints on, in paint order, resolved in
 * one pass.
 *
 * {@link strokesOnLayer} answers for one layer and rescans the whole page to
 * do it, so a caller walking the stack pays for the page once per layer -
 * and a page that gives every element its own layer (which is how the editor
 * commits marks) makes that quadratic in the number of marks. Anything that
 * needs more than one layer's strokes - rendering a frame, writing an export -
 * builds this map once instead.
 *
 * Layers with no strokes are absent, so callers read a missing entry as the
 * empty list.
 */
export function strokesByLayer(sketch: Sketch): Map<string, Stroke[]> {
  const drawable = new Map<string, Layer>();
  let fallback: Layer | undefined;
  for (const layer of sketch.layers) {
    if (layer.group) continue;
    drawable.set(layer.id, layer);
    fallback ??= layer;
  }
  fallback ??= sketch.layers[0];
  const byLayer = new Map<string, Stroke[]>();
  for (const stroke of sketch.strokes) {
    const layer = (stroke.layer ? drawable.get(stroke.layer) : undefined) ?? fallback;
    if (!layer) continue;
    const bucket = byLayer.get(layer.id);
    if (bucket) bucket.push(stroke);
    else byLayer.set(layer.id, [stroke]);
  }
  return byLayer;
}

/** Generates a short, collision-resistant id. */
export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}${rand}`;
}

/** Creates an empty sketch (with a single default layer) with sensible defaults. */
export function createSketch(name = 'unnamed'): Sketch {
  const now = new Date().toISOString();
  return {
    id: createId('sk'),
    name,
    width: DEFAULT_SURFACE.width,
    height: DEFAULT_SURFACE.height,
    background: DEFAULT_BACKGROUND,
    layers: [createLayer()],
    strokes: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Creates an empty sketch book containing a single blank sketch. */
export function createSketchBook(name = 'untitled', firstSketchName = 'unnamed'): SketchBook {
  const now = new Date().toISOString();
  return {
    format: 'napkin-sketch',
    version: SKETCHBOOK_VERSION,
    name,
    sketches: [createSketch(firstSketchName)],
    createdAt: now,
    updatedAt: now,
  };
}
