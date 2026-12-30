import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CLOTHING_PALETTES, HAIR_PALETTES, SKIN_PALETTES } from '../../frontend/song-stadium-web/src/lib/avatar/palettes.ts';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [
    avatarSpriteTsx,
    bargeTsx,
    djBoothTsx,
    stageTsx,
    listeningCss,
] = await Promise.all([
    readFile(new URL('AvatarSprite.tsx', componentsDir), 'utf8'),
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

test('dark top, hair, and skin options stay well darker than the booth lit top edges', () => {
    const booth = parseBooth();
    const tableEdge = booth.table.find(r => r.y === Math.min(...booth.table.map(t => t.y)) && r.w === booth.width && r.h === 1)?.fill;
    const deckEdge = booth.deck.find(r => r.y === Math.min(...booth.deck.map(d => d.y)) && r.h === 1)?.fill;
    const mixerEdge = booth.mixer.find(r => r.y === Math.min(...booth.mixer.map(m => m.y)) && r.h === 1)?.fill;
    assert.ok(tableEdge && deckEdge && mixerEdge, 'booth lit top edges found');

    for (const [label, darkHex] of [['top Olive', CLOTHING_PALETTES.olive[1]], ['hair Jet', HAIR_PALETTES.jet.tones[3]], ['skin Espresso', SKIN_PALETTES.espresso.tones[1]]]) {
        const darkLum = relativeLuminance(darkHex);
        for (const [edgeName, edgeHex] of [['table', tableEdge], ['deck', deckEdge], ['mixer', mixerEdge]]) {
            assert.ok(
                relativeLuminance(edgeHex) > darkLum * 3,
                `${edgeName} edge ${edgeHex} separates from ${label} ${darkHex}`,
            );
        }
    }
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
