import { memo } from "react";

type Rect = [x: number, y: number, width: number, height: number, fill: string];

// The booth seen straight on at eye level, so only front faces show and each top is a thin lit edge.
// One of these pixels is one avatar pixel. listening-room.css sizes the booth from WIDTH.
// Rects are painted in order, later ones on top.
const WIDTH = 58;
const HEIGHT = 24;
const RIGHT_DECK_X = 34;

// Flight case: the lid's lip over three panels.
const TABLE: Rect[] = [
    [0, 12, 58, 12, "#1b1917"], [0, 12, 58, 1, "#a39e98"], [0, 13, 58, 1, "#3b3835"], [0, 14, 58, 1, "#0a0909"],
    [3, 15, 15, 1, "#35322f"], [3, 16, 15, 3, "#24211f"],
    [21, 15, 16, 1, "#35322f"], [21, 16, 16, 3, "#24211f"],
    [40, 15, 15, 1, "#35322f"], [40, 16, 15, 3, "#24211f"],
    // Seams between the panels, the dark foot of the case and its side rails.
    [18, 15, 3, 9, "#2b2826"], [19, 15, 1, 9, "#0a0909"], [37, 15, 3, 9, "#2b2826"], [38, 15, 1, 9, "#0a0909"],
    [0, 23, 58, 1, "#0a0909"],
    [0, 14, 1, 10, "#8a8580"], [1, 14, 1, 10, "#35322f"], [57, 14, 1, 10, "#8a8580"], [56, 14, 1, 10, "#35322f"],
    // Latches on the seams, then the recessed handle.
    [18, 17, 3, 3, "#6b6661"], [18, 17, 3, 1, "#c4bfb8"], [19, 19, 1, 1, "#0a0909"],
    [37, 17, 3, 3, "#6b6661"], [37, 17, 3, 1, "#c4bfb8"], [38, 19, 1, 1, "#0a0909"],
    [24, 17, 10, 4, "#0a0909"], [25, 18, 8, 1, "#a39e98"], [25, 19, 8, 1, "#4a4643"],
    // Metal corners.
    [0, 21, 4, 3, "#6b6661"], [0, 21, 4, 1, "#c4bfb8"], [0, 23, 4, 1, "#35322f"],
    [54, 21, 4, 3, "#6b6661"], [54, 21, 4, 1, "#c4bfb8"], [54, 23, 4, 1, "#35322f"],
];
// Body of the left deck. The right deck is the same, not mirrored, as on real decks.
const DECK: Rect[] = [
    [1, 6, 22, 6, "#232120"], [1, 6, 22, 1, "#a39e98"], [1, 7, 22, 1, "#3b3835"], [1, 10, 22, 1, "#151312"],
    // Gap under the body, and its feet.
    [1, 11, 22, 1, "#0a0909"], [3, 11, 3, 1, "#2b2826"], [18, 11, 3, 1, "#2b2826"],
    // Play button, track display and power light.
    [3, 8, 2, 1, "#3ddc68"], [3, 9, 2, 1, "#1f8a42"],
    [8, 8, 9, 2, "#0a0909"], [9, 8, 3, 1, "#ffab2e"], [13, 8, 1, 1, "#ffab2e"],
    [20, 9, 1, 1, "#ff3b30"],
];
// Edge on: the record, then the platter's lit rim and its strobe dots.
const PLATTER: Rect[] = [
    [4, 3, 14, 1, "#121110"], [6, 3, 6, 1, "#5c5752"],
    [3, 4, 16, 1, "#c4bfb8"], [3, 5, 16, 1, "#2b2826"],
    [4, 5, 1, 1, "#8a8580"], [7, 5, 1, 1, "#8a8580"], [10, 5, 1, 1, "#8a8580"], [13, 5, 1, 1, "#8a8580"], [16, 5, 1, 1, "#8a8580"],
];
// From the side: arm, cartridge resting on the record, counterweight, post and base.
const TONEARM: Rect[] = [
    [17, 1, 5, 1, "#dfdad3"], [12, 2, 5, 1, "#dfdad3"], [10, 2, 2, 1, "#6b6661"], [22, 1, 1, 2, "#8a8580"],
    [21, 2, 1, 2, "#8a8580"], [20, 4, 3, 2, "#2b2826"], [20, 4, 3, 1, "#8a8580"],
];
const MIXER: Rect[] = [
    [23, 2, 12, 10, "#2b2826"], [23, 2, 12, 1, "#a39e98"], [23, 3, 12, 1, "#3b3835"],
    [23, 3, 1, 9, "#151312"], [34, 3, 1, 9, "#151312"], [23, 11, 12, 1, "#0a0909"],
    // Knob caps standing on the top edge.
    [24, 0, 2, 1, "#dfdad3"], [24, 1, 2, 1, "#6b6661"], [28, 0, 2, 1, "#dfdad3"], [28, 1, 2, 1, "#6b6661"],
    [32, 0, 2, 1, "#dfdad3"], [32, 1, 2, 1, "#6b6661"],
    // Level lights, one column per deck. The right column's red is unlit.
    [25, 4, 8, 6, "#0a0909"],
    [26, 5, 2, 1, "#ff3b30"], [26, 6, 2, 1, "#ffab2e"], [26, 7, 2, 1, "#3ddc68"], [26, 8, 2, 1, "#1f8a42"],
    [30, 5, 2, 1, "#5a2520"], [30, 6, 2, 1, "#ffab2e"], [30, 7, 2, 1, "#3ddc68"], [30, 8, 2, 1, "#1f8a42"],
];

function Rects({ rects, dx = 0 }: { rects: Rect[]; dx?: number }) {
    return rects.map(([x, y, width, height, fill], i) =>
        <rect key={i} x={x + dx} y={y} width={width} height={height} fill={fill} />);
}

/** Decorative decks and mixer that a player stands behind. */
export const DjBooth = memo(function DjBooth() {
    return <svg className="lr-dj-booth" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} shapeRendering="crispEdges" aria-hidden="true">
        <Rects rects={TABLE} />
        <Rects rects={DECK} />
        <Rects rects={PLATTER} />
        <Rects rects={TONEARM} />
        <Rects rects={DECK} dx={RIGHT_DECK_X} />
        <Rects rects={PLATTER} dx={RIGHT_DECK_X} />
        <Rects rects={TONEARM} dx={RIGHT_DECK_X} />
        <Rects rects={MIXER} />
    </svg>;
});
