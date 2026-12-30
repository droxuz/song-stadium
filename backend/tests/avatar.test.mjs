import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildAtlasModule } from "../../frontend/song-stadium-web/scripts/build-avatar-atlas.mjs";

const web = new URL("../../frontend/song-stadium-web/", import.meta.url);
const load = (name) => import(new URL(`src/lib/avatar/${name}.ts`, web));
const { ASSETS } = await load("assets");
const { SPRITES, SPRITE_SIZE: N, PALETTE_SLOTS } = await load("atlas.data");
const { getSprite } = await load("atlas");
const { compositeLayers, composeAvatar } = await load("compose");
const { AVATAR_FIELDS, AVATAR_OPTIONS, avatarCode, DEFAULT_AVATAR, isAvatarCode, parseAvatar } = await load("config");
const { LAYER_ORDER, resolveLayers } = await load("layers");
const { FACE_PRESETS, shuffledAvatar, withMood } = await load("state");

/** The eight reference portraits, rebuilt from library parts. */
const REFERENCE_AVATARS = [
    { name: "Curls and headband", config: { ...DEFAULT_AVATAR, body: "feminine", faceShape: "round", skin: "umber", eyes: "almond", eyeColor: "dark", brows: "tapered", nose: "soft", mouth: "gentle", hair: "curly", hairColor: "black", clothing: "jacket", clothingColor: "olive", innerColor: "charcoal", earrings: "hoops", headwear: "headband", headwearColor: "gold", freckles: false } },
    { name: "Ginger waves", config: { ...DEFAULT_AVATAR } },
    { name: "Side braid", config: { ...DEFAULT_AVATAR, faceShape: "round", skin: "honey", eyes: "almond", eyeColor: "brown", brows: "full", nose: "soft", mouth: "gentle", freckles: false, hair: "braided", hairColor: "espresso", clothing: "shirt", clothingColor: "teal", glasses: "round" } },
    { name: "Lilac layers", config: { ...DEFAULT_AVATAR, faceShape: "heart", skin: "ivory", eyes: "sharp", eyeColor: "violet", brows: "arched", nose: "pointed", mouth: "smirk", freckles: false, hair: "long", hairColor: "lilac", clothing: "tee", clothingColor: "plum" } },
    { name: "Flannel", config: { ...DEFAULT_AVATAR, body: "masculine", faceShape: "square", skin: "tan", eyes: "relaxed", eyeColor: "brown", brows: "straight", nose: "straight", mouth: "neutral", freckles: false, facialHair: "stubble", hair: "medium", hairColor: "brown", clothing: "flannel", clothingColor: "red" } },
    { name: "Beanie", config: { ...DEFAULT_AVATAR, body: "masculine", faceShape: "square", skin: "espresso", eyes: "deep", eyeColor: "dark", brows: "full", nose: "broad", mouth: "calm", freckles: false, facialHair: "goatee", hair: "coils", hairColor: "jet", clothing: "jacket", clothingColor: "camel", innerColor: "charcoal", headwear: "beanie", headwearColor: "mustard" } },
    { name: "Denim", config: { ...DEFAULT_AVATAR, body: "masculine", faceShape: "square", skin: "rose", eyes: "bright", eyeColor: "blue", brows: "light", nose: "straight", mouth: "grin", freckles: false, hair: "short", hairColor: "blonde", clothing: "hoodedJacket", clothingColor: "denim", innerColor: "grey" } },
    { name: "Vest", config: { ...DEFAULT_AVATAR, body: "masculine", faceShape: "broad", skin: "bronze", eyes: "relaxed", eyeColor: "brown", brows: "thick", nose: "broad", mouth: "neutral", freckles: false, facialHair: "beard", hair: "slick", hairColor: "silver", clothing: "vest", clothingColor: "maroon", innerColor: "cream", glasses: "square" } },
];

const FACE_LAYERS = ["head", "ears", "marks", "facialHair", "brows", "eyes", "nose", "mouth"];
const HAIR_LAYERS = ["hairBack", "hairFront"];
const avatar = (changes) => ({ ...DEFAULT_AVATAR, ...changes });
const draw = (config) => compositeLayers(resolveLayers(config));
const only = (config, names) => resolveLayers(config).filter((layer) => names.includes(layer.name));
const covers = (pixels, spriteId) => getSprite(spriteId).every((index, i) => !index || pixels[i]);

/** Every combination of the listed fields, on top of the default avatar. */
function* combinations(fields, base = {}) {
    const [field, ...rest] = fields;
    if (!field) { yield avatar(base); return; }
    for (const value of AVATAR_OPTIONS[field]) yield* combinations(rest, { ...base, [field]: value });
}

/** Sizes of transparent areas that are fully closed in by the character. */
function enclosedGaps(pixels) {
    const seen = new Uint8Array(N * N), gaps = [];
    for (let start = 0; start < N * N; start++) {
        if (pixels[start] || seen[start]) continue;
        const queue = [start];
        let size = 0, open = false;
        seen[start] = 1;
        while (queue.length) {
            const at = queue.pop(), x = at % N, y = (at / N) | 0;
            size++;
            if (x === 0 || y === 0 || x === N - 1 || y === N - 1) open = true;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const u = x + dx, v = y + dy, to = v * N + u;
                if (u < 0 || v < 0 || u >= N || v >= N || pixels[to] || seen[to]) continue;
                seen[to] = 1;
                queue.push(to);
            }
        }
        if (!open) gaps.push({ size, x: start % N, y: (start / N) | 0 });
    }
    return gaps;
}

test("removing all hair leaves a complete head", () => {
    for (const config of combinations(["body", "faceShape", "clothing"], { hair: "none" })) {
        const pixels = draw(config);
        assert.ok(covers(pixels, `head/${config.faceShape}`) && covers(pixels, "ears/default") && covers(pixels, `neck/${config.body}`), avatarCode(config));
        assert.deepEqual(only(config, HAIR_LAYERS), []);
    }
});

test("removing clothing leaves a complete body", () => {
    for (const config of combinations(["body", "faceShape", "hair"], { clothing: "none" })) {
        const pixels = draw(config);
        assert.ok(covers(pixels, `torso/${config.body}`) && covers(pixels, `neck/${config.body}`), avatarCode(config));
        for (let y = 56; y < N; y++) {
            const row = [...pixels.subarray(y * N, y * N + N)], first = row.findIndex(Boolean), last = row.findLastIndex(Boolean);
            assert.ok(row.slice(first, last).every(Boolean), `gap across the torso on row ${y}`);
        }
    }
});

test("clothing always covers the shoulders beneath it", () => {
    const skin = PALETTE_SLOTS.map((slot) => slot.startsWith("skin."));
    for (const config of combinations(["body", "clothing"], { hair: "none" })) {
        if (config.clothing === "none") continue;
        const pixels = draw(config);
        for (let y = 50; y < N; y++) for (let x = 0; x < N; x++) if (Math.abs(x - 31) > 14) assert.ok(!skin[pixels[y * N + x]], `${config.clothing}/${config.body} shows skin at ${x},${y}`);
    }
});

test("switching hairstyles does not change facial geometry", () => {
    for (const { config } of REFERENCE_AVATARS) {
        const face = compositeLayers(only(config, FACE_LAYERS));
        for (const hair of ASSETS.hair) assert.deepEqual(compositeLayers(only({ ...config, hair }, FACE_LAYERS)), face);
    }
});

test("switching face parts does not change hair geometry or the head outline", () => {
    for (const hair of ASSETS.hair) {
        const before = compositeLayers(only(avatar({ hair }), HAIR_LAYERS));
        for (const preset of Object.values(FACE_PRESETS)) {
            assert.deepEqual(compositeLayers(only(avatar({ hair, ...preset }), HAIR_LAYERS)), before);
        }
    }
    const outline = (config) => draw(config).map((index) => (index ? 1 : 0));
    for (const faceShape of ASSETS.faceShape) {
        const plain = outline(avatar({ faceShape, hair: "none", clothing: "none" }));
        for (const field of ["eyes", "brows", "nose", "mouth"]) {
            for (const value of ASSETS[field]) assert.deepEqual(outline(avatar({ faceShape, hair: "none", clothing: "none", [field]: value })), plain, `${field} ${value} leaves the ${faceShape} face`);
        }
    }
});

test("drawing never edits the sprites underneath", () => {
    const hash = () => createHash("sha256").update(Buffer.concat(Object.keys(SPRITES).map((id) => Buffer.from(getSprite(id))))).digest("hex");
    const before = hash();
    for (let seed = 0; seed < 500; seed++) draw(shuffledAvatar(seed));
    assert.equal(hash(), before);
});

test("hair sits on the head and can fall over clothing", () => {
    for (const hair of ASSETS.hair) {
        if (hair === "none") continue;
        const bare = PALETTE_SLOTS.map((slot) => slot.startsWith("skin."));
        const pixels = draw(avatar({ hair }));
        assert.ok(!pixels.subarray(0, N * 10).some((index) => bare[index]), `${hair} lets the scalp show`);
    }
    for (const hair of ["wavy", "long", "straight", "braided"]) {
        const cloth = getSprite("clothing/tee/feminine");
        assert.ok(getSprite(`hairFront/${hair}`).some((index, i) => index && cloth[i]), hair);
    }
    assert.ok(LAYER_ORDER.indexOf("hairBack") < LAYER_ORDER.indexOf("clothing") && LAYER_ORDER.indexOf("hairFront") > LAYER_ORDER.indexOf("mouth"));
});

test("all layers share one pixel grid", () => {
    const atlas = JSON.parse(readFileSync(new URL("public/avatar/avatar-atlas.json", web), "utf8"));
    assert.equal(atlas.cell, N);
    for (const [x, y] of Object.values(atlas.sprites)) assert.ok(x % N === 0 && y % N === 0);
    for (const id of Object.keys(SPRITES)) assert.equal(getSprite(id).length, N * N);
    for (const config of combinations(["faceShape"])) for (const { offset } of resolveLayers(config)) assert.ok(Number.isInteger(offset.x) && Number.isInteger(offset.y));
});

test("every option in the library has its sprite", () => {
    const named = { faceShape: "head", eyes: "eyes", brows: "brows", nose: "nose", mouth: "mouth", facialHair: "facialHair", hair: "hairFront", glasses: "glasses", earrings: "earrings", headwear: "headwear" };
    for (const [field, folder] of Object.entries(named)) for (const id of ASSETS[field]) if (id !== "none") assert.ok(`${folder}/${id}` in SPRITES, `${folder}/${id}`);
    for (const body of ASSETS.body) for (const id of ASSETS.clothing) if (id !== "none") assert.ok(`clothing/${id}/${body}` in SPRITES);
});

test("the same configuration always produces the same pixels", () => {
    for (let seed = 0; seed < 200; seed++) {
        const config = shuffledAvatar(seed), reordered = Object.fromEntries(Object.entries(config).reverse());
        assert.deepEqual(shuffledAvatar(seed), config);
        assert.equal(avatarCode(reordered), avatarCode(config));
        assert.deepEqual(composeAvatar(reordered), composeAvatar(config));
    }
});

test("every pixel is fully opaque or fully transparent, in a known colour", () => {
    for (let seed = 0; seed < 300; seed++) {
        const rgba = composeAvatar(shuffledAvatar(seed));
        for (let i = 3; i < rgba.length; i += 4) assert.ok(rgba[i] === 0 || rgba[i] === 255);
        assert.ok(!draw(shuffledAvatar(seed)).includes(PALETTE_SLOTS.indexOf("mask")));
    }
});

test("no unintended holes in any outfit", () => {
    let count = 0;
    const bad = new Map();
    for (const config of combinations(["body", "faceShape", "hair", "clothing", "headwear", "glasses"])) {
        count++;
        for (const gap of enclosedGaps(draw(config))) if (gap.size < 14) bad.set(`${config.hair} + ${config.clothing} + ${config.body} + ${config.headwear} at ${gap.x},${gap.y}`, gap.size);
    }
    assert.deepEqual([...bad].slice(0, 12), [], `${bad.size} kinds of hole in ${count} outfits`);
});

test("saved avatar codes round-trip, and anything else becomes a valid avatar", () => {
    for (let seed = 0; seed < 200; seed++) {
        const config = shuffledAvatar(seed), code = avatarCode(config);
        assert.ok(isAvatarCode(code));
        assert.deepEqual(parseAvatar(code), config);
    }
    const count = AVATAR_FIELDS.length;
    for (const input of [undefined, null, 7, {}, "", "length", "2-1-0-0-3-1-4-1-0-2", Array(count).fill("99").join("-"), Array(count).fill("x").join("-")]) {
        assert.deepEqual(parseAvatar(input), DEFAULT_AVATAR);
    }
    const oneBad = avatarCode(DEFAULT_AVATAR).split("-").with(2, "99").join("-");
    assert.deepEqual(parseAvatar(oneBad), DEFAULT_AVATAR, "only the bad part falls back");
});

test("moods change the expression and nothing else", () => {
    for (const { config } of REFERENCE_AVATARS) {
        for (const mood of ["happy", "sad"]) {
            const changed = AVATAR_FIELDS.filter((field) => withMood(config, mood)[field] !== config[field]);
            assert.ok(changed.length && changed.every((field) => ["eyes", "brows", "mouth"].includes(field)), `${mood}: ${changed}`);
        }
    }
});

test("the avatar is cut off flat at the chest, with nothing but clothing and long hair on the last row", () => {
    for (const config of combinations(["body", "clothing", "hair"])) {
        if (config.clothing === "none") continue;
        const row = [...draw(config).subarray(-N)], first = row.findIndex(Boolean), last = row.findLastIndex(Boolean);
        for (const index of row.slice(first, last + 1)) assert.match(PALETTE_SLOTS[index], /^(cloth|inner|hair)\./, avatarCode(config));
    }
});

test("the generated data matches the atlas PNG", () => {
    assert.equal(readFileSync(new URL("src/lib/avatar/atlas.data.ts", web), "utf8").replaceAll("\r\n", "\n"), buildAtlasModule());
});
