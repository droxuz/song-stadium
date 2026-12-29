import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
    AVATAR_HEIGHT, AVATAR_PARTS, AVATAR_WIDTH, avatarCode, drawAvatar, parseAvatar, randomAvatar,
} from '../../frontend/song-stadium-web/src/lib/avatar.ts';

test('avatar codes round-trip, and missing or out-of-range parts fall back to the first option', () => {
    assert.equal(avatarCode(parseAvatar('5-6-7-4-5-3-6-1')), '5-6-7-4-5-3-6-1');
    assert.equal(avatarCode(parseAvatar('5-6-7-4-5-3-6')), '5-6-7-4-5-3-6-0', 'codes from before body types are type A');
    assert.equal(avatarCode(parseAvatar('1-99-2--1-1.5-x-3-2')), '1-0-2-0-1-0-0-0');
    for (const invalid of [undefined, null, 7, {}, '', 'length']) {
        assert.equal(avatarCode(parseAvatar(invalid)), '0-0-0-0-0-0-0-0');
    }
    for (let i = 0; i < 50; i++) {
        const code = avatarCode(randomAvatar());
        assert.equal(avatarCode(parseAvatar(code)), code);
    }
});

test('every avatar option draws inside the sprite and looks different from its siblings', () => {
    const base = parseAvatar(undefined);
    for (const [part, options] of Object.entries(AVATAR_PARTS)) {
        const drawings = options.map((_, index) => drawAvatar({ ...base, [part]: index }));
        for (const run of drawings.flat()) {
            assert.ok(run.x >= 0 && run.x + run.width <= AVATAR_WIDTH && run.y >= 0 && run.y < AVATAR_HEIGHT);
        }
        assert.equal(new Set(drawings.map(drawing => JSON.stringify(drawing))).size, options.length, part);
    }
});

test('an afro never shows above the brim of a toque or cap', () => {
    const indexOf = (part, name) => AVATAR_PARTS[part].findIndex(option => option.name === name);
    const hairColors = AVATAR_PARTS.hairColor[0].colors;
    const hairRows = gear => drawAvatar({ ...parseAvatar(undefined), hair: indexOf('hair', 'Afro'), gear: indexOf('gear', gear) })
        .filter(run => hairColors.includes(run.fill)).map(run => run.y);

    for (const hat of ['Toque', 'Cap']) {
        assert.ok(hairRows(hat).length > 0, `${hat} hides the hair completely`);
        assert.ok(Math.min(...hairRows(hat)) >= 14, `hair clips through the ${hat}`);
    }
    for (const gear of ['None', 'Headphones', 'Shades', 'Glasses']) assert.equal(Math.min(...hairRows(gear)), 0, gear);
});

function relativeLuminance(hex) {
    const channels = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Every option of every part on both body types, plus both moods. */
function everyDrawing() {
    return AVATAR_PARTS.body.flatMap((_, body) => {
        const base = { ...parseAvatar(undefined), body };
        return [
            ...Object.entries(AVATAR_PARTS).flatMap(([part, options]) =>
                options.map(({ name }, index) => ({ label: `${part} ${name}`, runs: drawAvatar({ ...base, [part]: index }) }))),
            ...['happy', 'sad'].map(mood => ({ label: mood, runs: drawAvatar(base, mood) })),
        ];
    });
}

test('the avatar grid is 48x64, ends at the elbows, and the sprite crops match it', async () => {
    assert.deepEqual([AVATAR_WIDTH, AVATAR_HEIGHT], [48, 64]);
    const sprite = await readFile(new URL('../../frontend/song-stadium-web/src/app/components/AvatarSprite.tsx', import.meta.url), 'utf8');
    assert.match(sprite, /full: `0 0 \$\{AVATAR_WIDTH\} \$\{AVATAR_HEIGHT\}`/);
    assert.match(sprite, /head: "2 0 44 39"/);
    assert.match(sprite, /top: "0 34 48 30"/);
    for (const { label, runs } of everyDrawing()) {
        assert.ok(runs.every(run => run.x >= 0 && run.x + run.width <= 48 && run.y >= 0), `${label} stays inside the grid`);
        assert.equal(Math.max(...runs.map(run => run.y)), 63, `${label} reaches the last row`);
    }
});

test('option names and order are unchanged, so saved codes keep their meaning', () => {
    const names = Object.fromEntries(Object.entries(AVATAR_PARTS).map(([part, options]) => [part, options.map(({ name }) => name)]));
    assert.deepEqual(Object.entries(names), [
        ['skin', ['Porcelain', 'Peach', 'Honey', 'Bronze', 'Umber', 'Espresso']],
        ['hair', ['Fade', 'Afro', 'Curls', 'Long', 'Bun', 'Braids', 'Bald']],
        ['hairColor', ['Black', 'Brown', 'Ginger', 'Blonde', 'Silver', 'Pink', 'Blue', 'Green']],
        ['face', ['Smile', 'Grin', 'Wink', 'Chill', 'Singing']],
        ['gear', ['None', 'Headphones', 'Toque', 'Cap', 'Shades', 'Glasses']],
        ['top', ['Tee', 'Hoodie', 'Jersey', 'Puffer']],
        ['topColor', ['Red', 'Amber', 'Teal', 'Blue', 'Violet', 'Black', 'Cream']],
        ['body', ['Type A', 'Type B']],
    ]);
});

test('every colour option has six tones in order, and keeps its original base and shade', () => {
    const originals = {
        skin: ['#ffdcc2 #e8b296', '#f5bf96 #d6956c', '#dc9f68 #b87a48', '#b87547 #925631', '#8a5234 #683a24', '#6b4031 #4c2c22'],
        hairColor: ['#3a3252 #28213c', '#6e4030 #4d2a22', '#d2602c #a04420', '#f5cd6e #cf9c42', '#d8d4e8 #a8a2c4', '#ff6a9d #cc3f74', '#4fb4ff #2c7fd0', '#53cf8e #2f9a66'],
        topColor: ['#e23b5a #a82245', '#ffb648 #d0822c', '#2fbfae #1c8a84', '#3f8bf0 #2a60ba', '#9a63e0 #6e40ae', '#453b66 #2f284a', '#f2e4d0 #cbb49c'],
    };
    for (const [part, pairs] of Object.entries(originals)) {
        assert.deepEqual(AVATAR_PARTS[part].map(({ colors }) => colors.slice(0, 2).join(' ')), pairs, part);
        for (const { name, colors } of AVATAR_PARTS[part]) {
            assert.equal(colors.length, 6, `${part} ${name}`);
            const [base, shade, light, deep, outline, shine] = colors.map(relativeLuminance);
            assert.ok(shine > light && light > base && base > shade && shade > deep && deep > outline, `${part} ${name} runs from shine to outline`);
        }
    }
});

test('skin, hair and tops each show all of their tones', () => {
    const base = parseAvatar(undefined);
    const assertShows = (avatar, colors, label) => {
        const fills = new Set(drawAvatar(avatar).map(run => run.fill));
        for (const colour of colors) assert.ok(fills.has(colour), `${label} shows ${colour}`);
    };
    AVATAR_PARTS.skin.forEach(({ name, colors }, skin) => assertShows({ ...base, skin }, colors, name));
    AVATAR_PARTS.hair.forEach(({ name }, hair) => {
        if (name !== 'Bald') assertShows({ ...base, hair }, AVATAR_PARTS.hairColor[0].colors, name);
    });
    AVATAR_PARTS.top.forEach(({ name }, top) => assertShows({ ...base, top }, AVATAR_PARTS.topColor[0].colors, name));
});

test('the head is narrower than the shoulders, and type B is slimmer than type A in every top', () => {
    const widthAt = (avatar, row) => {
        const runs = drawAvatar(avatar).filter(run => run.y === row);
        return Math.max(...runs.map(run => run.x + run.width)) - Math.min(...runs.map(run => run.x));
    };
    const base = parseAvatar(undefined);
    AVATAR_PARTS.top.forEach(({ name }, top) => {
        const [typeA, typeB] = [0, 1].map(body => widthAt({ ...base, top, body }, 44));
        assert.ok(widthAt(base, 27) < typeB && typeB < typeA, `${name}: head < type B < type A`);
    });
});

test('the art has detail finer than the old grid', () => {
    for (const { label, runs } of everyDrawing()) {
        const blocks = new Map();
        for (const { x, y, width, fill } of runs) {
            for (let column = x; column < x + width; column++) {
                const key = `${column >> 1}:${y >> 1}`;
                blocks.set(key, (blocks.get(key) ?? new Set()).add(fill));
            }
        }
        const mixed = [...blocks.values()].filter(fills => fills.size > 1).length;
        assert.ok(mixed / blocks.size >= 0.15, `${label}: ${mixed} of ${blocks.size} 2x2 blocks have more than one colour`);
    }
});
