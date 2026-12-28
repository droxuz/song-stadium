import { memo } from "react";

type Rect = [x: number, y: number, width: number, height: number, fill: string];

// One half of the barge in art pixels, outer end at x = 0. It is drawn wider than any screen needs and
// clipped at the centre, so the barge changes length without stretching a pixel.
// listening-room.css sizes the barge from HEIGHT and from the 20 rows between the deck's top edge and the bottom.
const WIDTH = 320;
const HEIGHT = 66;
const RIPPLE = 16; // the lr-ripple keyframes move by one of these

// Colours come from the DAY palette in pixel-skyline.ts, plus the two wood tones of the deck.
const SPEAKER: Rect[] = [
    [2, 0, 26, 46, "#e6eff5"],
    [3, 1, 24, 16, "#5a8db5"], [5, 3, 20, 12, "#3f6f9c"],
    [3, 18, 24, 27, "#5a8db5"], [5, 20, 20, 23, "#3f6f9c"],
];
const HULL: Rect[] = [
    // Deck: lit top edge, then planks.
    [0, 46, WIDTH, 1, "#ffe3b3"], [0, 47, WIDTH, 3, "#dba566"],
    ...repeat(14, x => [x + 13, 47, 1, 3, "#ffe3b3"]),
    // White topsides in the deck's shade, over a red hull that narrows toward the water.
    [1, 50, WIDTH, 1, "#c6dfee"], [1, 51, WIDTH, 2, "#ffffff"], [2, 53, WIDTH, 2, "#ffffff"], [3, 55, WIDTH, 1, "#ffffff"],
    [3, 56, WIDTH, 2, "#d8343f"], [4, 58, WIDTH, 2, "#d8343f"], [5, 60, WIDTH, 1, "#d8343f"], [6, 61, WIDTH, 1, "#c8324a"],
    // Portholes.
    ...repeat(16, x => [x + 12, 52, 3, 3, "#3f6f9c"]),
    // Waterline.
    [2, 62, WIDTH, 1, "#b5e2f7"],
];
const RIPPLES: Rect[] = [
    ...repeat(RIPPLE, x => [x, 62, 6, 1, "#ffffff"]),
    ...repeat(RIPPLE, x => [x + 8, 63, 7, 1, "#b5e2f7"]),
    ...repeat(RIPPLE, x => [x + 3, 65, 4, 1, "#b5e2f7"]),
];

/** Repeats a detail along the barge, with one spare past the end for the ripples to move into. */
function repeat(step: number, draw: (x: number) => Rect): Rect[] {
    return Array.from({ length: Math.ceil(WIDTH / step) + 1 }, (_, i) => draw(i * step));
}

function Rects({ rects }: { rects: Rect[] }) {
    return rects.map(([x, y, width, height, fill]) =>
        <rect key={`${x}:${y}`} x={x} y={y} width={width} height={height} fill={fill} />);
}

/** A pixel circle on the speaker's centre line. */
function Disc({ y, r, fill }: { y: number; r: number; fill: string }) {
    return Array.from({ length: r * 2 }, (_, row) => {
        const half = Math.round(Math.sqrt(r * r - (row - r + 0.5) ** 2));
        return <rect key={row} x={15 - half} y={y - r + row} width={half * 2} height="1" fill={fill} />;
    });
}

/** The pulse is a second frame drawn on top, so the cone's pixels never scale. */
function Cone({ y, r, cap }: { y: number; r: number; cap: number }) {
    return <g className="lr-cone">
        <Disc y={y} r={r} fill="#b4d6ec" />
        <Disc y={y} r={r - 1} fill="#5a8db5" />
        <Disc y={y} r={cap} fill="#ffffff" />
        <g className="lr-cone-pulse">
            <Disc y={y} r={cap + 2} fill="#86b4d4" />
            <Disc y={y} r={cap + 1} fill="#ffffff" />
        </g>
    </g>;
}

function BargeHalf() {
    return <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMinYMin slice" shapeRendering="crispEdges">
        <Rects rects={HULL} />
        <g className="lr-ripples"><Rects rects={RIPPLES} /></g>
        <g className="lr-speaker">
            <Rects rects={SPEAKER} />
            <Cone y={9} r={5} cap={1} />
            <Cone y={31} r={9} cap={3} />
        </g>
    </svg>;
}

/** Decorative concert barge under both players. The right half is the left one mirrored. */
export const Barge = memo(function Barge() {
    return <div className="lr-barge" aria-hidden="true">
        <BargeHalf />
        <BargeHalf />
    </div>;
});
