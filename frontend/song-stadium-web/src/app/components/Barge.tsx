import { memo } from "react";

type Rect = [x: number, y: number, width: number, height: number, fill: string];

// One half of the barge in art pixels, outer end at x = 0. It is drawn wider than any screen needs and
// clipped at the centre, so the barge changes length without stretching a pixel.
// listening-room.css sizes the barge from HEIGHT and from the 20 rows between the deck's top edge and the bottom.
const WIDTH = 320;
const HEIGHT = 66;
const RIPPLE = 16; // the lr-ripple keyframes move by one of these

// Every material runs from light at the top to dark at the bottom. Nothing is lit from the side,
// because the right half is mirrored. The main colours match the DAY palette in pixel-skyline.ts.
const HULL: Rect[] = [
    // Deck: lit top edge, then planks. The detail covers two planks, so neighbours differ.
    [0, 46, WIDTH, 1, "#ffe3b3"], [0, 47, WIDTH, 3, "#dba566"], [0, 49, WIDTH, 1, "#c48a4c"],
    ...repeat(28, x => [
        [x + 1, 47, 4, 1, "#eebd80"], [x + 7, 47, 5, 1, "#eebd80"], [x + 3, 48, 6, 1, "#c48a4c"], [x + 5, 49, 4, 1, "#b0763c"],
        [x + 15, 47, 8, 1, "#eebd80"], [x + 17, 48, 3, 1, "#c48a4c"], [x + 22, 48, 4, 1, "#c48a4c"], [x + 19, 49, 6, 1, "#b0763c"],
        [x + 13, 47, 1, 3, "#8f5a2c"], [x + 27, 47, 1, 3, "#8f5a2c"],
    ]),
    // White topsides in the deck's shade, over a red hull that narrows toward the water.
    [1, 50, WIDTH, 1, "#8fb3cc"], [1, 51, WIDTH, 1, "#dbe9f3"], [1, 52, WIDTH, 1, "#ffffff"],
    [2, 53, WIDTH, 1, "#ffffff"], [2, 54, WIDTH, 1, "#e6f0f7"], [3, 55, WIDTH, 1, "#c6dfee"],
    [3, 56, WIDTH, 1, "#ee5a5f"], [3, 57, WIDTH, 1, "#d8343f"], [4, 58, WIDTH, 1, "#c62d3c"],
    [4, 59, WIDTH, 1, "#b32636"], [5, 60, WIDTH, 1, "#9e2031"], [6, 61, WIDTH, 1, "#8c1c2c"],
    ...repeat(16, x => [
        // Plate seam with a rivet on each side.
        [x + 5, 51, 1, 4, "#c6dfee"], [x + 3, 52, 1, 1, "#c6dfee"], [x + 7, 52, 1, 1, "#c6dfee"], [x + 5, 57, 1, 4, "#9e2031"],
        // Broken edges between the reds.
        [x + 8, 58, 5, 1, "#d8343f"], [x + 10, 59, 4, 1, "#c62d3c"], [x + 7, 60, 5, 1, "#b32636"], [x + 9, 61, 6, 1, "#9e2031"],
        // Porthole: steel frame, glass and a glint.
        [x + 12, 51, 3, 1, "#b4cfe0"], [x + 11, 52, 5, 3, "#8fb3cc"], [x + 12, 55, 3, 1, "#6f93b0"],
        [x + 12, 52, 3, 3, "#3f6f9c"], [x + 12, 54, 3, 1, "#6fa3c8"], [x + 13, 52, 1, 1, "#ffffff"],
    ]),
    // Waterline: foam, then the hull's reflection.
    [2, 62, WIDTH, 1, "#b5e2f7"], [4, 63, WIDTH, 1, "#2f7cb3"], [7, 64, WIDTH, 1, "#3a8ac0"],
];
const RIPPLES: Rect[] = repeat(RIPPLE, x => [
    [x, 62, 6, 1, "#ffffff"], [x + 9, 62, 3, 1, "#dff3fc"],
    [x + 8, 63, 7, 1, "#b5e2f7"], [x + 10, 63, 3, 1, "#ffffff"], [x + 2, 63, 4, 1, "#7fc4e8"],
    [x + 5, 64, 6, 1, "#7fc4e8"],
    [x + 3, 65, 4, 1, "#b5e2f7"], [x + 11, 65, 3, 1, "#7fc4e8"],
]);

/** Repeats a detail along the barge, with one spare past the end for the ripples to move into. */
function repeat(step: number, draw: (x: number) => Rect[]): Rect[] {
    return Array.from({ length: Math.ceil(WIDTH / step) + 1 }, (_, i) => draw(i * step)).flat();
}

function Rects({ rects }: { rects: Rect[] }) {
    return rects.map(([x, y, width, height, fill], i) =>
        <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />);
}

function BargeHalf() {
    return <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMinYMin slice" shapeRendering="crispEdges">
        <Rects rects={HULL} />
        <g className="lr-ripples"><Rects rects={RIPPLES} /></g>
    </svg>;
}

/** Decorative concert barge under both players. The right half is the left one mirrored. */
export const Barge = memo(function Barge() {
    return <div className="lr-barge" aria-hidden="true">
        <BargeHalf />
        <BargeHalf />
    </div>;
});
