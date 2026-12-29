// Pixel-art avatars. An avatar is one option index per part; it is saved and sent
// to opponents as a short code such as "2-1-0-0-3-1-4".

type Material = "skin" | "hair" | "top";
type Tone = keyof typeof FIXED_TONES | Material | `${Material}${"Shade" | "Light" | "Deep"}`;
type Rect = [x: number, y: number, width: number, height: number, tone: Tone];
/** A one-pixel-tall strip of a single colour. */
export interface AvatarRun { x: number; y: number; width: number; fill: string }
interface ColorOption { name: string; colors: [base: string, shade: string, highlight: string, deepShade: string] }
/** `behind` is drawn before the body, `front` after the head. */
interface ShapeOption { name: string; behind?: Rect[]; front: Rect[] }

export const AVATAR_WIDTH = 48;
export const AVATAR_HEIGHT = 68;

// Light comes from above: Light tones sit on top edges, Shade and Deep tones underneath and in creases.
const FIXED_TONES = {
    ink: "#241a42", white: "#fff6ea", grey: "#c9bfe0", greyShade: "#958ab4",
    pants: "#3a4590", pantsShade: "#2b3470", pantsLight: "#5463b4", pantsDeep: "#1d2450",
    red: "#f0386f", redShade: "#b01f50", redLight: "#ff7d9c", redDeep: "#7a1238",
    blue: "#3f6fe0", blueShade: "#2a4bb0", blueLight: "#7a9df5", blueDeep: "#1c3280",
    amber: "#ffc66e", amberShade: "#d08f3a", tongue: "#ff7a9c", mouth: "#7a1f3d",
    iris: "#6a55a8", lens: "#3d3366", lensLight: "#6f62a8",
};

/** Draws the rects and their mirror image on the other side of the figure. */
function both(rects: Rect[]): Rect[] {
    return rects.flatMap(([x, y, width, height, tone]): Rect[] =>
        [[x, y, width, height, tone], [AVATAR_WIDTH - x - width, y, width, height, tone]]);
}

/** An open eye, four pixels wide. */
function eye(x: number): Rect[] {
    return [
        [x - 1, 23, 6, 1, "skinDeep"], [x, 24, 4, 6, "ink"], [x, 25, 2, 2, "white"], [x + 1, 28, 2, 1, "iris"],
        [x, 29, 1, 1, "skinShade"], [x + 3, 29, 1, 1, "skinShade"],
    ];
}

/** A round lock of hair, lit on top. */
function puff(x: number, y: number, width: number, height: number): Rect[] {
    return [
        [x + 2, y, width - 4, height, "hair"], [x + 1, y + 1, width - 2, height - 2, "hair"], [x, y + 2, width, height - 4, "hair"],
        [x + 2, y + 1, width - 5, 1, "hairLight"], [x + 1, y + 2, 1, 2, "hairLight"],
        [x + 1, y + height - 2, width - 2, 1, "hairShade"], [x + 2, y + height - 1, width - 4, 1, "hairDeep"],
    ];
}

/** Small tight curls, each 4x3 with its top at (x, y). */
function coils(spots: [x: number, y: number][]): Rect[] {
    return spots.flatMap(([x, y]): Rect[] => [
        [x, y, 3, 1, "hairLight"], [x - 1, y + 1, 1, 1, "hairLight"], [x, y + 1, 2, 1, "hairDeep"], [x, y + 2, 3, 1, "hairShade"],
    ]);
}

const SMILE: Rect[] = [
    ...both([[19, 31, 2, 1, "skinDeep"], [20, 32, 2, 2, "ink"]]), [21, 33, 6, 2, "ink"], [22, 35, 4, 1, "skinDeep"],
];
const OPEN_EYES: Rect[] = [...eye(16), ...eye(28)];
// A cap of combed hair, with the line of shade it casts on the forehead.
const HAIRLINE: Rect[] = [
    [13, 12, 22, 8, "hair"], [12, 13, 24, 7, "hair"], [11, 14, 26, 6, "hair"], [10, 16, 28, 4, "hair"],
    [16, 14, 16, 1, "hairLight"], ...both([[13, 15, 4, 1, "hairLight"], [11, 16, 2, 1, "hairLight"]]),
    [11, 18, 26, 1, "hairShade"], [12, 19, 24, 1, "hairDeep"], [12, 20, 24, 1, "skinShade"],
    ...both([[10, 20, 2, 4, "hairShade"], [10, 23, 2, 1, "hairDeep"]]),
];
const CAP_CROWN: [x: number, y: number, width: number][] = [[17, 6, 14], [14, 7, 20], [12, 9, 24], [11, 11, 26], [10, 12, 28]];

/** The dome shared by both hats, down to the given row. */
function crown(tone: Tone, bottom: number): Rect[] {
    return CAP_CROWN.map(([x, y, width]): Rect => [x, y, width, bottom - y, tone]);
}

// [x,y,w,h] []
export const AVATAR_PARTS = {
    skin: [
        { name: "Porcelain", colors: ["#ffdcc2", "#e8b296", "#fff0e0", "#c08468"] },
        { name: "Peach", colors: ["#f5bf96", "#d6956c", "#ffdcbc", "#ab6c48"] },
        { name: "Honey", colors: ["#dc9f68", "#b87a48", "#f2c08c", "#8d5730"] },
        { name: "Bronze", colors: ["#b87547", "#925631", "#d49766", "#6c3c22"] },
        { name: "Umber", colors: ["#8a5234", "#683a24", "#ab7150", "#482616"] },
        { name: "Espresso", colors: ["#6b4031", "#4c2c22", "#8c5a47", "#331c16"] },
    ],
    hair: [
        { name: "Fade", front: [
            [15, 11, 18, 8, "hair"], [13, 12, 22, 7, "hair"], [12, 13, 24, 6, "hair"], [11, 14, 26, 5, "hair"], [10, 16, 28, 3, "hair"],
            [17, 12, 14, 1, "hairLight"], ...both([[14, 13, 3, 1, "hairLight"], [12, 15, 2, 1, "hairLight"], [18, 15, 3, 1, "hairLight"]]),
            ...both([[15, 16, 3, 1, "hairShade"], [21, 16, 2, 1, "hairShade"], [18, 17, 2, 1, "hairDeep"], [12, 17, 2, 1, "hairDeep"]]),
            [10, 18, 28, 1, "hairShade"], [12, 19, 24, 1, "hairDeep"], [12, 20, 24, 1, "skinShade"],
            ...both([[10, 19, 2, 4, "hairShade"], [10, 17, 1, 4, "hairDeep"], [10, 23, 2, 1, "skinShade"]]),
        ] },
        { name: "Afro", behind: [
            [17, 2, 14, 32, "hair"], [14, 3, 20, 31, "hair"], [12, 4, 24, 29, "hair"], [10, 6, 28, 26, "hair"],
            [8, 8, 32, 23, "hair"], [7, 10, 34, 19, "hair"], [6, 13, 36, 14, "hair"],
            [18, 3, 12, 1, "hairLight"], ...both([[14, 4, 3, 1, "hairLight"], [10, 7, 2, 1, "hairLight"], [6, 23, 3, 4, "hairShade"]]),
            [7, 27, 34, 2, "hairShade"], [8, 29, 32, 2, "hairShade"],
            [10, 31, 28, 1, "hairDeep"], [12, 32, 24, 1, "hairDeep"], [14, 33, 20, 1, "hairDeep"],
        ], front: [
            [11, 14, 26, 4, "hair"], [10, 17, 28, 3, "hair"], [10, 19, 28, 1, "hairShade"], [12, 20, 24, 1, "skinShade"],
            ...both([[12, 20, 3, 1, "hairDeep"], [18, 20, 3, 1, "hairDeep"]]),
            ...coils([[16, 5], [24, 4], [30, 6], [11, 9], [19, 9], [27, 10], [34, 10], [8, 14], [14, 14], [22, 14], [30, 15], [37, 15], [7, 20], [38, 20]]),
        ] },
        { name: "Curls", front: [
            [12, 12, 24, 8, "hair"], [12, 20, 24, 2, "skinShade"], ...both(puff(8, 14, 8, 10)), ...both(puff(10, 10, 9, 9)),
            ...puff(16, 7, 9, 9), ...puff(23, 6, 9, 9), ...both(puff(12, 14, 8, 7)), ...puff(19, 13, 10, 8),
        ] },
        { name: "Long", behind: [[8, 18, 32, 28, "hairShade"], [9, 46, 30, 1, "hairShade"], [14, 33, 20, 7, "hairDeep"]], front: [
            ...HAIRLINE, [16, 10, 16, 1, "hair"], [14, 11, 20, 1, "hair"], [18, 11, 12, 1, "hairLight"],
            // Curtains of hair down to the shoulders.
            ...both([
                [9, 17, 3, 2, "hair"], [8, 19, 4, 26, "hair"], [8, 45, 3, 1, "hairShade"], [9, 46, 2, 1, "hairDeep"],
                [9, 20, 1, 9, "hairLight"], [9, 33, 1, 7, "hairLight"], [10, 30, 1, 14, "hairShade"],
                [11, 22, 1, 16, "hairShade"], [11, 38, 1, 7, "hairDeep"], [8, 40, 1, 5, "hairDeep"],
            ]),
            // Side-swept fringe and the parting.
            [12, 19, 12, 2, "hair"], [12, 21, 8, 1, "hair"], [12, 22, 5, 1, "hair"], [12, 23, 3, 1, "hair"],
            [14, 19, 6, 1, "hairLight"], [20, 21, 4, 1, "hairShade"], [17, 22, 3, 1, "hairShade"], [15, 23, 2, 1, "hairDeep"], [12, 24, 3, 1, "hairDeep"],
            [22, 10, 1, 8, "hairShade"], [23, 11, 1, 7, "hairDeep"],
        ] },
        { name: "Bun", front: [
            ...puff(18, 2, 12, 8), [22, 5, 5, 1, "hairShade"], [21, 4, 1, 2, "hairShade"], [23, 6, 3, 1, "hairLight"],
            [16, 10, 16, 1, "hair"], [14, 11, 20, 1, "hair"], ...HAIRLINE,
            // Strands pulled up toward the bun.
            [23, 11, 2, 6, "hairShade"], ...both([[19, 11, 1, 6, "hairShade"], [15, 13, 1, 5, "hairShade"], [21, 11, 1, 2, "hairLight"]]),
        ] },
        { name: "Braids", front: [
            ...HAIRLINE, [16, 10, 16, 1, "hair"], [14, 11, 20, 1, "hair"], ...both([[16, 11, 4, 1, "hairLight"]]), [23, 10, 2, 9, "hairDeep"],
            // The dark backing keeps the ears from showing between the plaits.
            ...both([[8, 20, 4, 2, "hairShade"], [8, 22, 4, 9, "hairDeep"]]),
            ...[22, 26, 30, 34, 38].flatMap(y => both([
                [8, y, 4, 3, "hair"], [8, y, 3, 1, "hairLight"], [10, y + 1, 2, 1, "hairShade"], [8, y + 2, 4, 1, "hairShade"], [9, y + 3, 2, 1, "hairDeep"],
            ])),
            ...both([[8, 42, 4, 1, "amber"], [8, 43, 4, 1, "amberShade"], [8, 44, 4, 2, "hair"], [9, 46, 2, 1, "hairShade"]]),
        ] },
        { name: "Bald", front: [[16, 16, 10, 1, "skinLight"], [14, 17, 14, 2, "skinLight"], [16, 17, 6, 2, "white"], [24, 17, 2, 2, "white"]] },
    ],
    hairColor: [
        { name: "Black", colors: ["#3a3252", "#28213c", "#5c5280", "#17122a"] },
        { name: "Brown", colors: ["#6e4030", "#4d2a22", "#94604a", "#331a16"] },
        { name: "Ginger", colors: ["#d2602c", "#a04420", "#f0884c", "#702c16"] },
        { name: "Blonde", colors: ["#f5cd6e", "#cf9c42", "#ffe8a6", "#9c6e2a"] },
        { name: "Silver", colors: ["#d8d4e8", "#a8a2c4", "#f4f2fc", "#7a7398"] },
        { name: "Pink", colors: ["#ff6a9d", "#cc3f74", "#ff9fc2", "#942852"] },
        { name: "Blue", colors: ["#4fb4ff", "#2c7fd0", "#93d4ff", "#1c5796"] },
        { name: "Green", colors: ["#53cf8e", "#2f9a66", "#8ceab6", "#1d6c46"] },
    ],
    face: [
        { name: "Smile", front: [...OPEN_EYES, ...SMILE] },
        { name: "Grin", front: [
            ...OPEN_EYES, [17, 31, 14, 3, "ink"], [18, 34, 12, 1, "ink"], [20, 35, 8, 1, "ink"],
            [18, 32, 12, 2, "white"], [20, 34, 8, 1, "grey"], ...both([[21, 32, 1, 2, "grey"]]),
        ] },
        { name: "Wink", front: [
            ...eye(16), [26, 25, 2, 2, "ink"], [28, 26, 4, 2, "ink"], [32, 25, 2, 2, "ink"], [28, 28, 4, 1, "skinShade"], ...SMILE,
        ] },
        { name: "Chill", front: [
            ...both([[15, 22, 6, 2, "skinShade"], [14, 24, 8, 2, "ink"], [16, 26, 4, 2, "ink"], [17, 28, 2, 1, "skinDeep"]]),
            [16, 26, 2, 1, "white"], [28, 26, 2, 1, "white"],
            [20, 33, 8, 2, "ink"], [27, 32, 2, 1, "ink"], [22, 35, 4, 1, "skinDeep"],
        ] },
        { name: "Singing", front: [
            ...both([
                [14, 26, 2, 2, "ink"], [16, 24, 4, 2, "ink"], [20, 26, 2, 2, "ink"], [15, 25, 1, 1, "ink"], [20, 25, 1, 1, "ink"],
                [16, 26, 4, 1, "skinDeep"],
            ]),
            [21, 30, 6, 6, "ink"], [20, 31, 8, 4, "ink"], [21, 31, 6, 1, "white"], [21, 32, 6, 2, "mouth"], [22, 33, 4, 2, "tongue"],
        ] },
    ],
    gear: [
        { name: "None", front: [] },
        { name: "Headphones", front: [
            [15, 7, 18, 1, "redLight"], [14, 8, 20, 2, "red"], [14, 10, 20, 1, "redShade"], [15, 11, 18, 1, "redDeep"],
            ...both([
                // Band and slider.
                [11, 9, 4, 3, "red"], [12, 8, 3, 1, "redLight"], [9, 11, 4, 2, "red"], [8, 13, 3, 8, "red"], [11, 12, 2, 2, "redShade"],
                [8, 13, 2, 2, "redLight"], [10, 15, 1, 5, "redShade"], [8, 18, 3, 1, "redDeep"],
                // Ear cup: lit rim, outer plate, cushion against the head.
                [5, 20, 5, 12, "redShade"], [4, 22, 6, 8, "redShade"], [4, 22, 3, 7, "red"], [5, 20, 4, 1, "redLight"],
                [5, 24, 2, 3, "redLight"], [8, 21, 2, 10, "redDeep"], [5, 31, 5, 1, "redDeep"],
            ]),
        ] },
        { name: "Toque", front: [
            ...crown("red", 15), [23, 8, 2, 6, "redShade"],
            ...both([[15, 8, 1, 6, "redShade"], [19, 7, 1, 7, "redShade"], [13, 10, 1, 3, "redLight"], [17, 7, 1, 6, "redLight"], [21, 7, 1, 6, "redLight"]]),
            [10, 13, 28, 1, "redDeep"],
            // Ribbed cuff.
            [9, 14, 30, 6, "white"], [8, 15, 32, 4, "white"], ...both([[11, 14, 2, 6, "grey"], [16, 14, 2, 6, "grey"], [21, 14, 2, 6, "grey"]]),
            [8, 18, 32, 1, "grey"], [9, 19, 30, 1, "greyShade"],
            // Pompom.
            [21, 2, 6, 6, "white"], [20, 3, 8, 4, "white"], ...both([[21, 4, 2, 1, "grey"]]), [20, 6, 8, 1, "grey"], [21, 7, 6, 1, "greyShade"],
        ] },
        { name: "Cap", front: [
            ...crown("blue", 18), [18, 7, 12, 1, "blueLight"], ...both([[14, 9, 2, 1, "blueLight"], [12, 11, 2, 1, "blueLight"], [16, 9, 1, 7, "blueShade"]]),
            [10, 16, 28, 1, "blueShade"], [10, 17, 28, 1, "blueDeep"],
            // Peak, and the shade under it.
            [24, 18, 20, 2, "blue"], [24, 18, 19, 1, "blueLight"], [26, 20, 18, 1, "blueShade"], [26, 21, 17, 1, "blueDeep"], [26, 22, 10, 1, "skinShade"],
            [22, 4, 4, 1, "white"], [22, 5, 4, 1, "grey"],
            [20, 10, 8, 4, "white"], [20, 14, 8, 1, "grey"], [22, 11, 4, 2, "red"], [23, 13, 2, 1, "redShade"],
        ] },
        { name: "Shades", front: [
            [10, 24, 28, 2, "ink"], ...both([[13, 24, 9, 5, "ink"], [14, 29, 7, 1, "ink"], [14, 27, 7, 2, "lens"], [15, 28, 5, 1, "lensLight"]]),
            [12, 24, 24, 1, "lens"], [16, 25, 2, 2, "grey"], [15, 27, 2, 1, "grey"], [29, 25, 2, 2, "grey"], [28, 27, 2, 1, "grey"],
        ] },
        { name: "Glasses", front: [
            ...both([
                [14, 22, 8, 2, "blue"], [14, 22, 8, 1, "blueLight"], [13, 23, 1, 1, "blue"], [22, 23, 1, 1, "blue"],
                [12, 24, 2, 6, "blue"], [22, 24, 1, 6, "blueShade"], [13, 30, 1, 1, "blueShade"],
                [14, 30, 8, 1, "blue"], [14, 31, 8, 1, "blueDeep"], [10, 25, 2, 2, "blueShade"],
            ]),
            [23, 25, 2, 2, "blue"], [20, 24, 2, 2, "white"], [32, 24, 2, 2, "white"],
        ] },
    ],
    top: [
        { name: "Tee", front: [
            // Collar.
            [21, 41, 6, 1, "skinShade"], ...both([[18, 39, 2, 2, "topShade"], [19, 41, 2, 1, "topShade"]]), [21, 42, 6, 1, "topShade"], [22, 43, 4, 1, "topLight"],
            // Short sleeves over bare arms.
            ...both([[10, 47, 4, 1, "topDeep"], [10, 48, 4, 6, "skin"], [10, 48, 4, 1, "skinDeep"], [11, 49, 1, 3, "skinLight"], [13, 49, 1, 5, "skinShade"]]),
        ] },
        { name: "Hoodie", front: [
            // Hood around the neck.
            ...both([[15, 38, 5, 1, "topDeep"], [15, 39, 6, 2, "topShade"], [15, 39, 3, 1, "topLight"]]),
            [21, 40, 6, 1, "skinShade"], [19, 41, 10, 1, "topDeep"], [20, 42, 8, 1, "topShade"],
            ...both([[20, 42, 2, 5, "white"], [20, 47, 2, 1, "grey"]]),
            // Pocket, then ribbed cuffs.
            [18, 49, 12, 1, "topDeep"], [17, 50, 14, 4, "topShade"], [19, 50, 10, 1, "topLight"], ...both([[17, 50, 1, 3, "topDeep"]]),
            ...both([[10, 51, 4, 3, "topShade"], [11, 51, 1, 3, "topDeep"], [13, 51, 1, 3, "topDeep"]]),
        ] },
        { name: "Jersey", front: [
            ...both([[19, 39, 1, 2, "white"]]), [20, 40, 8, 1, "white"], [21, 41, 6, 1, "grey"],
            ...both([[10, 47, 4, 1, "topDeep"], [10, 48, 4, 2, "white"], [10, 50, 4, 1, "grey"]]),
            [14, 54, 20, 1, "white"], [14, 55, 20, 1, "grey"],
            // The number 6.
            [22, 43, 5, 2, "white"], [21, 44, 2, 8, "white"], [22, 46, 4, 2, "white"], [25, 47, 2, 5, "white"], [22, 51, 4, 2, "white"],
            [22, 52, 4, 1, "grey"], [23, 48, 2, 1, "topDeep"],
        ] },
        { name: "Puffer", front: [
            [16, 38, 16, 3, "top"], [17, 38, 14, 1, "topDeep"], ...both([[16, 39, 6, 1, "topLight"]]), [16, 41, 16, 1, "topShade"],
            // Quilted bands that bulge past the sleeves.
            ...both([[9, 43, 1, 2, "top"], [9, 47, 1, 3, "top"], [9, 52, 1, 1, "top"]]),
            ...[45, 50].flatMap((y): Rect[] => [[10, y, 28, 1, "topShade"], [10, y + 1, 28, 1, "topDeep"], [10, y + 2, 28, 1, "topLight"]]),
            [23, 39, 2, 17, "ink"], [23, 42, 2, 3, "grey"],
        ] },
    ],
    topColor: [
        { name: "Red", colors: ["#e23b5a", "#a82245", "#ff7186", "#74142f"] },
        { name: "Amber", colors: ["#ffb648", "#d0822c", "#ffd485", "#98581a"] },
        { name: "Teal", colors: ["#2fbfae", "#1c8a84", "#72e2d2", "#105e5c"] },
        { name: "Blue", colors: ["#3f8bf0", "#2a60ba", "#7db4ff", "#1b4184"] },
        { name: "Violet", colors: ["#9a63e0", "#6e40ae", "#be93f6", "#4a287c"] },
        { name: "Black", colors: ["#453b66", "#2f284a", "#685c92", "#1e1834"] },
        { name: "Cream", colors: ["#f2e4d0", "#cbb49c", "#fffaf0", "#9a826c"] },
    ],
} satisfies Record<string, ColorOption[] | ShapeOption[]>;

const AfroAlt: ShapeOption = {
    name: "AfroAlt", behind: [
        [8, 18, 32, 15, "hair"], [6, 19, 36, 13, "hair"], [5, 21, 38, 10, "hair"], [4, 23, 40, 6, "hair"],
        [5, 28, 38, 2, "hairShade"], [6, 30, 36, 1, "hairShade"], [7, 31, 34, 1, "hairDeep"], [8, 32, 32, 1, "hairDeep"],
    ],
    front: [[10, 18, 28, 1, "hair"], [10, 19, 28, 1, "hairShade"], ...coils([[6, 21], [39, 21], [5, 25], [40, 25]])],
};

export type AvatarPart = keyof typeof AVATAR_PARTS;
export type Avatar = Record<AvatarPart, number>;
/** Overrides the chosen face: how the player just did. */
export type Mood = "happy" | "sad";

const PART_NAMES = Object.keys(AVATAR_PARTS) as AvatarPart[];

const MOOD_FACES: Record<Mood, Rect[]> = {
    happy: AVATAR_PARTS.face[4].front,
    sad: [
        ...both([
            [14, 23, 2, 2, "ink"], [16, 22, 3, 2, "ink"], [16, 26, 4, 4, "ink"], [17, 29, 2, 1, "iris"], [16, 30, 4, 1, "skinDeep"],
            [20, 34, 2, 2, "ink"], [21, 33, 1, 1, "ink"],
        ]),
        [16, 27, 2, 1, "white"], [28, 27, 2, 1, "white"], [22, 32, 4, 2, "ink"], [22, 34, 4, 1, "skinDeep"],
    ],
};

const LEGS_AND_TORSO: Rect[] = [
    // Trousers, then shoes.
    [23, 56, 2, 2, "pantsDeep"],
    ...both([
        [16, 56, 7, 7, "pants"], [16, 56, 7, 1, "pantsDeep"], [21, 57, 2, 6, "pantsShade"], [18, 58, 1, 4, "pantsLight"],
        [17, 60, 3, 1, "pantsShade"], [16, 62, 7, 1, "pantsDeep"],
        [15, 63, 8, 1, "white"], [14, 64, 9, 1, "white"], [14, 65, 9, 1, "grey"], [14, 66, 9, 1, "greyShade"],
        [19, 63, 3, 1, "grey"], [18, 64, 2, 1, "red"],
    ]),
    // Body and sleeves.
    [17, 39, 14, 1, "top"], [14, 40, 20, 16, "top"],
    ...both([
        [12, 41, 2, 1, "top"], [11, 42, 3, 1, "top"], [10, 43, 4, 11, "top"],
        [15, 40, 4, 1, "topLight"], [13, 41, 4, 1, "topLight"], [11, 43, 2, 2, "topLight"],
        [15, 46, 2, 9, "topShade"], [17, 50, 4, 1, "topShade"], [18, 52, 2, 1, "topShade"], [14, 45, 1, 10, "topDeep"],
        [13, 44, 1, 9, "topShade"], [10, 50, 1, 3, "topShade"], [10, 53, 4, 1, "topDeep"],
        [10, 54, 4, 2, "skin"], [11, 56, 2, 1, "skinShade"], [10, 55, 4, 1, "skinShade"],
    ]),
    [15, 54, 18, 1, "topShade"], [14, 55, 20, 1, "topDeep"],
    // Neck, in the shade of the chin.
    [20, 38, 8, 2, "skinDeep"], [20, 40, 8, 1, "skinShade"],
];
const HEAD: Rect[] = [
    ...both([
        [8, 25, 2, 5, "skin"], [9, 24, 1, 1, "skin"], [8, 25, 1, 1, "skinLight"], [9, 26, 1, 2, "skinDeep"], [8, 28, 2, 2, "skinShade"],
    ]),
    [15, 14, 18, 24, "skin"], [13, 15, 22, 21, "skin"], [12, 16, 24, 19, "skin"], [11, 17, 26, 17, "skin"], [10, 19, 28, 13, "skin"],
    // Forehead and nose catch the light.
    [16, 21, 16, 1, "skinLight"], [20, 22, 8, 2, "skinLight"], [23, 27, 2, 2, "skinLight"], [22, 29, 4, 1, "skinShade"],
    // Cheeks and jaw.
    ...both([[12, 30, 4, 1, "skinShade"], [13, 31, 2, 1, "skinShade"], [10, 30, 1, 2, "skinShade"], [11, 32, 1, 2, "skinShade"], [12, 34, 3, 1, "skinShade"]]),
    [13, 35, 22, 1, "skinShade"], [15, 36, 18, 1, "skinShade"], [17, 37, 14, 1, "skinDeep"], ...both([[15, 37, 2, 1, "skinDeep"]]),
];

export function parseAvatar(code: unknown): Avatar {
    const indexes = typeof code === "string" ? code.split("-").map(Number) : [];
    return Object.fromEntries(PART_NAMES.map((part, i) =>
        [part, indexes[i] in AVATAR_PARTS[part] ? indexes[i] : 0])) as Avatar;
}

export function avatarCode(avatar: Avatar): string {
    return PART_NAMES.map(part => avatar[part]).join("-");
}

export function randomAvatar(): Avatar {
    return Object.fromEntries(PART_NAMES.map(part =>
        [part, Math.floor(Math.random() * AVATAR_PARTS[part].length)])) as Avatar;
}

function hairShaping(avatar: Avatar): ShapeOption {
    const hair = AVATAR_PARTS.hair[avatar.hair]
    const clipping = hair.name === "Afro" && ["Toque", "Cap"].includes(AVATAR_PARTS.gear[avatar.gear].name);
    if (clipping){
        return AfroAlt
    }
    else{
        return hair
    }
}

/** Paints the avatar's layers back to front and outlines the result. */
export function drawAvatar(avatar: Avatar, mood?: Mood): AvatarRun[] {
    const [skin, skinShade, skinLight, skinDeep] = AVATAR_PARTS.skin[avatar.skin].colors;
    const [hair, hairShade, hairLight, hairDeep] = AVATAR_PARTS.hairColor[avatar.hairColor].colors;
    const [top, topShade, topLight, topDeep] = AVATAR_PARTS.topColor[avatar.topColor].colors;
    const tones: Record<Tone, string> = {
        ...FIXED_TONES, skin, skinShade, skinLight, skinDeep, hair, hairShade, hairLight, hairDeep, top, topShade, topLight, topDeep,
    };
    const hairShape = hairShaping(avatar);
    const layers: Rect[][] = [
        hairShape.behind ?? [], LEGS_AND_TORSO, AVATAR_PARTS.top[avatar.top].front, HEAD,
        mood ? MOOD_FACES[mood] : AVATAR_PARTS.face[avatar.face].front, hairShape.front, AVATAR_PARTS.gear[avatar.gear].front,
    ];

    const grid = Array.from({ length: AVATAR_HEIGHT }, () => Array<Tone | undefined>(AVATAR_WIDTH).fill(undefined));
    for (const [x, y, width, height, tone] of layers.flat()) {
        for (let row = y; row < y + height; row++) grid[row].fill(tone, x, x + width);
    }

    const runs: AvatarRun[] = [];
    for (let y = 0; y < AVATAR_HEIGHT; y++) {
        for (let x = 0; x < AVATAR_WIDTH; x++) {
            const outlined = grid[y - 1]?.[x] || grid[y + 1]?.[x] || grid[y][x - 1] || grid[y][x + 1];
            const tone = grid[y][x] ?? (outlined ? "ink" : undefined);
            if (!tone) continue;
            const fill = tones[tone];
            const last = runs.at(-1);
            if (last && last.y === y && last.x + last.width === x && last.fill === fill) last.width++;
            else runs.push({ x, y, width: 1, fill });
        }
    }
    return runs;
}
