import { memo } from "react";

type Rect = [x: number, y: number, width: number, height: number, fill: string];

// Two of these pixels span one avatar pixel, so the booth is 29 avatar pixels wide and 11 tall.
// listening-room.css sizes it from WIDTH. Rects are painted in order, later ones on top.
const WIDTH = 58;
const HEIGHT = 22;
const RIGHT_DECK_X = 34;

const TABLE: Rect[] = [
    [0, 14, 58, 8, "#141414"], [0, 14, 58, 1, "#8a8a8a"],
    // Flight-case front: side rails, panel seams and metal corners.
    [0, 15, 1, 7, "#5c5c5c"], [57, 15, 1, 7, "#5c5c5c"],
    [19, 16, 1, 5, "#303030"], [38, 16, 1, 5, "#303030"],
    [0, 20, 2, 2, "#8a8a8a"], [56, 20, 2, 2, "#8a8a8a"],
];
// The left deck. The right one is the same, not mirrored, as on real decks.
const DECK: Rect[] = [
    [1, 1, 22, 13, "#1c1c1c"], [1, 1, 22, 1, "#8a8a8a"],
    // Platter ring, record, grooves, label and spindle.
    [5, 2, 5, 11, "#9a9a9a"], [4, 3, 7, 9, "#9a9a9a"], [3, 4, 9, 7, "#9a9a9a"], [2, 5, 11, 5, "#9a9a9a"],
    [5, 3, 5, 9, "#0b0b0b"], [4, 4, 7, 7, "#0b0b0b"], [3, 5, 9, 5, "#0b0b0b"],
    [6, 5, 3, 5, "#303030"], [5, 6, 5, 3, "#303030"],
    [6, 6, 3, 3, "#c4c4c4"], [7, 7, 1, 1, "#0b0b0b"],
    // Tonearm, from its base down to the record.
    [15, 2, 3, 3, "#3c3c3c"], [16, 4, 1, 3, "#c4c4c4"], [15, 7, 1, 1, "#c4c4c4"], [14, 8, 1, 1, "#c4c4c4"], [11, 9, 3, 1, "#c4c4c4"],
    // Pitch fader, then the play and power lights.
    [20, 4, 1, 8, "#3c3c3c"], [19, 7, 3, 2, "#c4c4c4"],
    [14, 12, 2, 1, "#3ddc68"], [17, 12, 1, 1, "#ff3b30"],
];
const MIXER: Rect[] = [
    [23, 0, 12, 14, "#2a2a2a"], [23, 1, 1, 13, "#5c5c5c"], [34, 1, 1, 13, "#5c5c5c"], [23, 0, 12, 1, "#a8a8a8"],
    // Knobs.
    [25, 2, 2, 2, "#c4c4c4"], [28, 2, 2, 2, "#c4c4c4"], [31, 2, 2, 2, "#c4c4c4"],
    [25, 5, 2, 2, "#c4c4c4"], [28, 5, 2, 2, "#c4c4c4"], [31, 5, 2, 2, "#c4c4c4"],
    // Channel faders on either side of the level meter, crossfader below.
    [25, 8, 1, 3, "#0b0b0b"], [24, 9, 3, 1, "#e0e0e0"], [32, 8, 1, 3, "#0b0b0b"], [31, 8, 3, 1, "#e0e0e0"],
    [28, 8, 2, 1, "#ff3b30"], [28, 9, 2, 1, "#ffab2e"], [28, 10, 2, 1, "#3ddc68"],
    [26, 12, 6, 1, "#0b0b0b"], [28, 12, 2, 1, "#e0e0e0"],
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
        <Rects rects={DECK} dx={RIGHT_DECK_X} />
        <Rects rects={MIXER} />
    </svg>;
});
