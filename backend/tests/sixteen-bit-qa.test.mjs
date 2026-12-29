import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
    AVATAR_HEIGHT, AVATAR_PARTS, AVATAR_WIDTH, avatarCode, drawAvatar, parseAvatar,
} from '../../frontend/song-stadium-web/src/lib/avatar.ts';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [
    avatarTs,
    avatarSpriteTsx,
    avatarEditorTsx,
    bargeTsx,
    djBoothTsx,
    stageTsx,
    listeningCss,
] = await Promise.all([
    readFile(new URL('../../frontend/song-stadium-web/src/lib/avatar.ts', import.meta.url), 'utf8'),
    readFile(new URL('AvatarSprite.tsx', componentsDir), 'utf8'),
    readFile(new URL('AvatarEditor.tsx', componentsDir), 'utf8'),
    readFile(new URL('Barge.tsx', componentsDir), 'utf8'),
    readFile(new URL('DjBooth.tsx', componentsDir), 'utf8'),
    readFile(new URL('Stage.tsx', componentsDir), 'utf8'),
    readFile(new URL('listening-room.css', componentsDir), 'utf8'),
]);

function relativeLuminance(hex) {
    const channels = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function parseBooth() {
    const constant = name => Number(djBoothTsx.match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
    const rectsOf = name => {
        const block = djBoothTsx.match(new RegExp(`const ${name}: Rect\\[\\] = \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? '';
        const rects = [...block.matchAll(/\[(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*"(#[0-9a-f]{6})"\]/gi)]
            .map(([, x, y, w, h, fill]) => ({ x: Number(x), y: Number(y), w: Number(w), h: Number(h), fill: fill.toLowerCase() }));
        assert.ok(rects.length > 0, `${name} defines literal rects`);
        return rects;
    };
    const width = constant('WIDTH');
    const height = constant('HEIGHT');
    const rightDeckX = constant('RIGHT_DECK_X');
    const table = rectsOf('TABLE');
    const deck = rectsOf('DECK');
    const platter = rectsOf('PLATTER');
    const tonearm = rectsOf('TONEARM');
    const mixer = rectsOf('MIXER');
    const leftDeck = [...deck, ...platter, ...tonearm];
    const grid = Array.from({ length: height }, () => Array(width).fill(null));
    for (const r of [...table, ...leftDeck, ...leftDeck.map(item => ({ ...item, x: item.x + rightDeckX })), ...mixer]) {
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= width && r.y + r.h <= height, `booth rect ${r.x},${r.y} fits viewBox`);
        for (let row = r.y; row < r.y + r.h; row++) grid[row].fill(r.fill, r.x, r.x + r.w);
    }
    return { width, height, rightDeckX, table, deck, platter, tonearm, mixer, grid };
}

function parseBarge() {
    const width = Number(bargeTsx.match(/const WIDTH = (\d+);/)?.[1]);
    const height = Number(bargeTsx.match(/const HEIGHT = (\d+);/)?.[1]);
    const ripple = Number(bargeTsx.match(/const RIPPLE = (\d+);/)?.[1]);
    const repeat = (step, draw) => Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => draw(i * step)).flat();
    const rectsOf = name => {
        const source = bargeTsx.match(new RegExp(`const ${name}: Rect\\[\\] = ([\\s\\S]*?\\n\\]\\)?);`))?.[1];
        assert.ok(source, `${name} rects found`);
        return new Function('WIDTH', 'RIPPLE', 'repeat', `return ${source};`)(width, ripple, repeat);
    };
    const hull = rectsOf('HULL');
    const ripples = rectsOf('RIPPLES');
    const grid = Array.from({ length: height }, () => Array(width).fill(null));
    for (const [x, y, w, h, fill] of [...hull, ...ripples]) {
        assert.ok(x >= 0 && y >= 0 && y + h <= height, `barge rect ${x},${y} stays inside grid height`);
        for (let row = y; row < y + h; row++) grid[row].fill(fill, x, x + w);
    }
    return { width, height, ripple, hull, ripples, grid };
}

function assertValidRuns(runs, label) {
    assert.ok(runs.length > 0, `${label} renders pixels`);
    assert.equal(Math.max(...runs.map(run => run.y)), AVATAR_HEIGHT - 1, `${label} reaches row 63`);
    for (let i = 0; i < runs.length; i++) {
        const run = runs[i];
        assert.ok(run.x >= 0 && run.width > 0 && run.x + run.width <= AVATAR_WIDTH, `${label} horizontal bounds`);
        assert.ok(run.y >= 0 && run.y < AVATAR_HEIGHT, `${label} vertical bounds`);
        if (i > 0) {
            const prev = runs[i - 1];
            assert.ok(
                run.y > prev.y || (run.y === prev.y && run.x >= prev.x + prev.width),
                `${label} runs are strictly ordered and non-overlapping`,
            );
        }
    }
}

test('every colour option has six distinct 6-digit hex tones and AvatarEditor uses the base swatch', () => {
    for (const part of ['skin', 'hairColor', 'topColor']) {
        for (const { name, colors } of AVATAR_PARTS[part]) {
            assert.equal(colors.length, 6, `${part} ${name} has 6 tones`);
            assert.equal(new Set(colors.map(c => c.toLowerCase())).size, 6, `${part} ${name} has 6 distinct tones`);
            for (const hex of colors) assert.match(hex, /^#[0-9a-f]{6}$/i, `${part} ${name} valid hex ${hex}`);
        }
    }
    assert.match(avatarEditorTsx, /option\.colors\[0\]/, 'editor swatch uses the preserved base tone');
});

test('all six tones show across skin x face, hair x hairColor (except Bald), and top x topColor with no gear', () => {
    const base = parseAvatar(undefined);
    const hasAll = (avatar, colors, label) => {
        const fills = new Set(drawAvatar(avatar).map(run => run.fill));
        for (const hex of colors) assert.ok(fills.has(hex), `${label} contains ${hex}`);
    };

    AVATAR_PARTS.skin.forEach(({ name: skinName, colors }, skin) => {
        AVATAR_PARTS.face.forEach(({ name: faceName }, face) => {
            hasAll({ ...base, skin, face, gear: 0 }, colors, `skin=${skinName} face=${faceName}`);
        });
    });

    AVATAR_PARTS.hair.forEach(({ name: hairName }, hair) => {
        if (hairName === 'Bald') return;
        AVATAR_PARTS.hairColor.forEach(({ name: colorName, colors }, hairColor) => {
            hasAll({ ...base, hair, hairColor, gear: 0 }, colors, `hair=${hairName} hairColor=${colorName}`);
        });
    });

    AVATAR_PARTS.top.forEach(({ name: topName }, top) => {
        AVATAR_PARTS.topColor.forEach(({ name: colorName, colors }, topColor) => {
            hasAll({ ...base, top, topColor, gear: 0 }, colors, `top=${topName} topColor=${colorName}`);
        });
    });
});

test('all hair x gear x mood combinations stay inside the 48x64 grid with valid runs and Afro stays clipped for every hair colour', () => {
    const base = parseAvatar(undefined);
    const afro = AVATAR_PARTS.hair.findIndex(opt => opt.name === 'Afro');

    for (let hair = 0; hair < AVATAR_PARTS.hair.length; hair++) {
        for (let gear = 0; gear < AVATAR_PARTS.gear.length; gear++) {
            for (const mood of [undefined, 'happy', 'sad']) {
                const runs = drawAvatar({ ...base, hair, gear }, mood);
                assertValidRuns(runs, `hair=${hair} gear=${gear} mood=${mood ?? 'none'}`);
            }
        }
    }

    for (let hairColor = 0; hairColor < AVATAR_PARTS.hairColor.length; hairColor++) {
        const colors = AVATAR_PARTS.hairColor[hairColor].colors;
        for (const gearName of ['Toque', 'Cap']) {
            const gear = AVATAR_PARTS.gear.findIndex(opt => opt.name === gearName);
            const rows = drawAvatar({ ...base, hair: afro, hairColor, gear })
                .filter(run => colors.includes(run.fill))
                .map(run => run.y);
            assert.ok(rows.length > 0, `Afro + ${gearName} hairColor=${hairColor} shows hair`);
            assert.ok(Math.min(...rows) >= 14, `Afro + ${gearName} hairColor=${hairColor} never above row 14`);
        }
    }
});

test('dark top, hair, and skin options stay well darker than the booth lit top edges', () => {
    const booth = parseBooth();
    const topColorBlock = avatarTs.match(/\btopColor:\s*\[([\s\S]*?)\n\s*\],/)?.[1] ?? '';
    const hairColorBlock = avatarTs.match(/\bhairColor:\s*\[([\s\S]*?)\n\s*\],/)?.[1] ?? '';
    const skinBlock = avatarTs.match(/\bskin:\s*\[([\s\S]*?)\n\s*\],/)?.[1] ?? '';

    const blackTop = topColorBlock.match(/\{ name: "Black", colors: \["(#[0-9a-f]{6})"/i)?.[1];
    const blackHair = hairColorBlock.match(/\{ name: "Black", colors: \["(#[0-9a-f]{6})"/i)?.[1];
    const espressoSkin = skinBlock.match(/\{ name: "Espresso", colors: \["(#[0-9a-f]{6})"/i)?.[1];
    assert.ok(blackTop && blackHair && espressoSkin, 'dark avatar option base hexes found');

    const tableEdge = booth.table.find(r => r.y === Math.min(...booth.table.map(t => t.y)) && r.w === booth.width && r.h === 1)?.fill;
    const deckEdge = booth.deck.find(r => r.y === Math.min(...booth.deck.map(d => d.y)) && r.h === 1)?.fill;
    const mixerEdge = booth.mixer.find(r => r.y === Math.min(...booth.mixer.map(m => m.y)) && r.h === 1)?.fill;
    assert.ok(tableEdge && deckEdge && mixerEdge, 'booth lit top edges found');

    for (const [label, darkHex] of [['top Black', blackTop], ['hair Black', blackHair], ['skin Espresso', espressoSkin]]) {
        const darkLum = relativeLuminance(darkHex);
        for (const [edgeName, edgeHex] of [['table', tableEdge], ['deck', deckEdge], ['mixer', mixerEdge]]) {
            assert.ok(
                relativeLuminance(edgeHex) > darkLum * 3,
                `${edgeName} edge ${edgeHex} separates from ${label} ${darkHex}`,
            );
        }
    }
});

test('Long hair and Braids end above the deck and table front faces, and nothing is drawn below the elbows', () => {
    const booth = parseBooth();
    const lift = Number(listeningCss.match(/\.lr-stage-avatar \{[^}]*margin-bottom: calc\(var\(--lr-avatar-width\) \* (\d+) \/ 48\);/)?.[1]);
    const boothTopAvatarRow = AVATAR_HEIGHT + lift - booth.height;
    const deckTopAvatarRow = boothTopAvatarRow + Math.min(...booth.deck.map(r => r.y));
    const tableTopAvatarRow = boothTopAvatarRow + Math.min(...booth.table.map(r => r.y));
    const base = parseAvatar(undefined);
    const hairColors = AVATAR_PARTS.hairColor[0].colors;

    for (const hairName of ['Long', 'Braids']) {
        const hair = AVATAR_PARTS.hair.findIndex(opt => opt.name === hairName);
        const rows = drawAvatar({ ...base, hair, gear: 0 })
            .filter(run => hairColors.includes(run.fill))
            .map(run => run.y);
        assert.ok(rows.length > 0, `${hairName} draws hair`);
        assert.ok(Math.max(...rows) < deckTopAvatarRow, `${hairName} hair stays above deck front (${deckTopAvatarRow})`);
        assert.ok(Math.max(...rows) < tableTopAvatarRow, `${hairName} hair stays above table front (${tableTopAvatarRow})`);
    }

    // The last row is the torso and both upper arms, cut off flat: no hands, legs or shoes.
    for (let body = 0; body < AVATAR_PARTS.body.length; body++) {
        const skin = AVATAR_PARTS.skin[0].colors;
        const top = AVATAR_PARTS.topColor[0].colors;
        const lastRow = drawAvatar({ ...base, body }).filter(run => run.y === AVATAR_HEIGHT - 1);
        assert.ok(lastRow.every(run => [...skin, ...top].includes(run.fill)), 'only arms and top on the last row');
        assert.ok(skin.includes(lastRow[0].fill) && skin.includes(lastRow.at(-1).fill), 'bare arms on both sides');
    }
    assert.equal(avatarCode(parseAvatar(avatarCode(base))), avatarCode(base));
});

test('Barge keeps row 46 intact after ripples, porthole frames/glints present, and all painted colours clear navy luminance', () => {
    const { width, hull, ripples, grid } = parseBarge();
    assert.ok(grid.slice(0, 46).flat().every(cell => cell === null), 'nothing paints above row 46');
    assert.ok(grid[46].every(cell => cell === '#ffe3b3'), 'row 46 remains solid #ffe3b3 after ripples');
    assert.ok(hull.length + ripples.length <= 800, 'one BargeHalf stays within 800 rects');

    const navyLum = relativeLuminance('#0f2347');
    const paintedColours = new Set([...hull, ...ripples].map(rect => rect[4].toLowerCase()));
    for (const hex of paintedColours) {
        assert.ok(relativeLuminance(hex) > navyLum * 3, `barge colour ${hex} clears 3x navy luminance`);
    }

    for (let x = 0; x < width; x += 16) {
        if (x + 15 >= width) continue;
        assert.equal(grid[51][x + 12], '#b4cfe0', `porthole top frame at ${x}`);
        assert.equal(grid[52][x + 13], '#ffffff', `porthole glint at ${x}`);
        assert.equal(grid[52][x + 12], '#3f6f9c', `porthole glass at ${x}`);
        assert.equal(grid[55][x + 12], '#6f93b0', `porthole bottom frame at ${x}`);
    }
});

test('components contain no <image>, SVG <animate>, or checker suppressions and booth renders even without avatar code', () => {
    for (const [name, source] of [
        ['Barge.tsx', bargeTsx],
        ['DjBooth.tsx', djBoothTsx],
        ['AvatarSprite.tsx', avatarSpriteTsx],
        ['Stage.tsx', stageTsx],
    ]) {
        assert.doesNotMatch(source, /<image\b|<animate(Transform|Motion)?\b/i, `${name} has no image or SVG animate`);
        assert.doesNotMatch(source, /:\s*any\b|@ts-(ignore|expect-error|nocheck)|eslint-disable/i, `${name} has no checker bypasses`);
    }

    const bargeRule = listeningCss.match(/\n\.lr-barge \{([\s\S]*?)\}/)?.[1] ?? '';
    const boothRule = listeningCss.match(/\n\.lr-dj-booth \{([\s\S]*?)\}/)?.[1] ?? '';
    assert.doesNotMatch(bargeRule, /gradient|blur|filter|box-shadow|<image|animation|transition/i);
    assert.doesNotMatch(boothRule, /gradient|blur|filter|box-shadow|<image|animation|transition/i);

    assert.match(stageTsx, /<div className="lr-stage-avatar">\{code && <AvatarSprite [^>]*\/>\}<\/div>\s*<DjBooth \/>/);
});
