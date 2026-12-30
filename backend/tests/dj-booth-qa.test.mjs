import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CLOTHING_PALETTES } from '../../frontend/song-stadium-web/src/lib/avatar/palettes.ts';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [
    bargeTsx,
    djBoothTsx,
    stageTsx,
    matchTsx,
    gameRoomTsx,
    listeningCss,
    skylineCss,
    globalsCss,
    previewCss,
    skylineTs,
] = await Promise.all([
    readFile(new URL('Barge.tsx', componentsDir), 'utf8'),
    readFile(new URL('DjBooth.tsx', componentsDir), 'utf8'),
    readFile(new URL('Stage.tsx', componentsDir), 'utf8'),
    readFile(new URL('MatchScreen.tsx', componentsDir), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/game/[roomId]/GameRoom.tsx', import.meta.url), 'utf8'),
    readFile(new URL('listening-room.css', componentsDir), 'utf8'),
    readFile(new URL('pixel-skyline.css', componentsDir), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/globals.css', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/dev/game/preview.css', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/lib/pixel-skyline.ts', import.meta.url), 'utf8'),
]);

function stripComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function blockBody(css, headerRegex) {
    const match = headerRegex.exec(css);
    if (!match) return null;
    const open = match.index + match[0].length - 1;
    let depth = 0;
    for (let i = open; i < css.length; i++) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') {
            depth--;
            if (depth === 0) return css.slice(open + 1, i);
        }
    }
    return null;
}

function parseRules(css) {
    const clean = stripComments(css);
    const rules = [];
    let i = 0;
    while (i < clean.length) {
        const open = clean.indexOf('{', i);
        if (open === -1) break;
        const selector = clean.slice(i, open).trim();
        let depth = 1;
        let j = open + 1;
        while (j < clean.length && depth > 0) {
            if (clean[j] === '{') depth++;
            else if (clean[j] === '}') depth--;
            j++;
        }
        if (selector && !selector.startsWith('@')) {
            rules.push({ selector, body: clean.slice(open + 1, j - 1).trim() });
        }
        i = j;
    }
    return rules;
}

function findRule(css, selector) {
    return parseRules(css).find(rule => rule.selector === selector)?.body ?? '';
}

function relativeLuminance(hex) {
    const channels = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a, b) {
    const [low, high] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
}

function parseBooth() {
    const constant = name => Number(djBoothTsx.match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
    const rectsOf = name => {
        const block = djBoothTsx.match(new RegExp(`const ${name}: Rect\\[\\] = \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? '';
        const rects = [...block.matchAll(/\[(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*"(#[0-9a-f]{6})"\]/gi)]
            .map(([, x, y, w, h, fill]) => ({ x: Number(x), y: Number(y), w: Number(w), h: Number(h), fill: fill.toLowerCase() }));
        assert.ok(rects.length > 0, `${name} defines rects`);
        return rects;
    };
    const width = constant('WIDTH');
    const height = constant('HEIGHT');
    const rightDeckX = constant('RIGHT_DECK_X');
    const table = rectsOf('TABLE');
    const deck = rectsOf('DECK');
    const onDeck = [...rectsOf('PLATTER'), ...rectsOf('TONEARM')];
    const mixer = rectsOf('MIXER');
    const toRight = r => ({ ...r, x: r.x + rightDeckX });
    const rightDeck = deck.map(toRight);

    const grid = Array.from({ length: height }, () => Array(width).fill(null));
    for (const r of [...table, ...deck, ...onDeck, ...rightDeck, ...onDeck.map(toRight), ...mixer]) {
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= width && r.y + r.h <= height, `rect ${r.x},${r.y} fits viewBox`);
        for (let row = r.y; row < r.y + r.h; row++) grid[row].fill(r.fill, r.x, r.x + r.w);
    }
    return { width, height, rightDeckX, table, deck, rightDeck, mixer, grid };
}

test('no speaker/cone/pulse remnants exist and barge hull coordinates stay unchanged', () => {
    for (const [name, source] of [['Barge.tsx', bargeTsx], ['listening-room.css', listeningCss]]) {
        assert.doesNotMatch(source, /speaker|lr-cone|lr-pulse|<Cone|<Disc/i, `${name} has no speaker/cone/pulse references`);
    }

    assert.match(bargeTsx, /const WIDTH = 320;/);
    assert.match(bargeTsx, /const HEIGHT = 66;/);
    assert.match(bargeTsx, /const RIPPLE = 16;/);
    assert.match(bargeTsx, /<BargeHalf \/>\s*<BargeHalf \/>/);

    for (const literal of [
        '[0, 46, WIDTH, 1, "#ffe3b3"]',
        '[0, 47, WIDTH, 3, "#dba566"]',
        '[x + 12, 52, 3, 3, "#3f6f9c"]',
        '[2, 62, WIDTH, 1, "#b5e2f7"]',
        '[x, 62, 6, 1, "#ffffff"]',
        '[x + 8, 63, 7, 1, "#b5e2f7"]',
        '[x + 3, 65, 4, 1, "#b5e2f7"]',
    ]) {
        assert.ok(bargeTsx.includes(literal), `Barge.tsx keeps ${literal}`);
    }
    // The outer end of the hull steps in toward the water, one full-width rect per row.
    const steps = [[50, 1], [51, 1], [52, 1], [53, 2], [54, 2], [55, 3], [56, 3], [57, 3], [58, 4], [59, 4], [60, 5], [61, 6]];
    for (const [row, x] of steps) {
        assert.match(bargeTsx, new RegExp(`\\[${x}, ${row}, WIDTH, 1, "#[0-9a-f]{6}"\\]`), `hull row ${row} starts at ${x}`);
    }
});

test('DjBooth SVG is memoized, flat rect-only, without fixed dimensions or lr-avatar class', () => {
    assert.match(djBoothTsx, /export const DjBooth = memo\(/);
    const svgOpen = djBoothTsx.match(/<svg\b[^>]*>/)?.[0] ?? '';
    assert.ok(svgOpen, 'DjBooth renders an svg element');
    assert.match(svgOpen, /\bclassName="lr-dj-booth"/);
    assert.match(svgOpen, /\baria-hidden="true"/);
    assert.match(svgOpen, /\bshapeRendering="crispEdges"/);
    assert.match(svgOpen, /viewBox=\{`0 0 \$\{WIDTH\} \$\{HEIGHT\}`\}/);
    assert.doesNotMatch(svgOpen, /\b(width|height)=/, 'svg leaves width/height unset so viewBox preserves square pixels');
    assert.doesNotMatch(globalsCss, /\bsvg\s*\{[^}]*\bheight\s*:/i, 'globals.css does not force a fixed svg height');

    assert.equal((djBoothTsx.match(/<svg\b/g) ?? []).length, 1);
    const jsxTags = [...djBoothTsx.matchAll(/<([A-Za-z][A-Za-z0-9]*)\b/g)].map(([, tag]) => tag);
    for (const tag of jsxTags) {
        assert.ok(['svg', 'Rects', 'rect'].includes(tag), `unexpected tag <${tag}> in DjBooth.tsx`);
    }
    assert.doesNotMatch(djBoothTsx, /\blr-avatar\b/, 'silhouette selectors must not apply to DjBooth');
    assert.doesNotMatch(djBoothTsx, /gradient|blur|filter|box-shadow|drop-shadow|animation|transition|<animate|transform=|style=/i);
});

test('DjBooth layout has two non-overlapping decks, a mixer with knob caps and level lights, and warm/green accents', () => {
    const { width, height, table, deck, rightDeck, mixer, grid } = parseBooth();
    const minX = rects => Math.min(...rects.map(r => r.x));
    const maxX = rects => Math.max(...rects.map(r => r.x + r.w));
    const maxY = rects => Math.max(...rects.map(r => r.y + r.h));

    assert.ok(maxX(deck) <= minX(mixer), 'left deck does not overlap mixer');
    assert.ok(maxX(mixer) <= minX(rightDeck), 'mixer does not overlap right deck');
    assert.equal(minX(deck), width - maxX(rightDeck), 'decks are horizontally symmetric');

    const tableTop = Math.min(...table.map(r => r.y));
    assert.equal(maxY(table), height, 'table reaches bottom row');
    assert.equal(maxY(deck), tableTop, 'left deck rests on table');
    assert.equal(maxY(rightDeck), tableTop, 'right deck rests on table');
    assert.equal(maxY(mixer), tableTop, 'mixer rests on table');
    assert.ok(grid.slice(tableTop).flat().every(Boolean), 'table front is completely solid');

    // From the front, knob caps stand on the mixer's top edge and the level lights are on its face.
    const body = mixer[0];
    const knobs = mixer.filter(r => r.y === 0);
    assert.ok(knobs.length >= 3, `mixer has visible knobs (${knobs.length})`);
    for (const knob of knobs) {
        assert.ok(knob.w < body.w / 2, 'knob is a small cap');
        for (let row = 0; row < body.y; row++) assert.ok(grid[row][knob.x], 'knob reaches the mixer');
    }
    const lights = mixer.filter(r => {
        const [red, green, blue] = [1, 3, 5].map(i => parseInt(r.fill.slice(i, i + 2), 16));
        return Math.max(red, green, blue) - Math.min(red, green, blue) > 16;
    });
    assert.ok(lights.length >= 6, 'mixer has two columns of level lights');
    assert.ok(lights.every(r => r.y > body.y && r.y + r.h < body.y + body.h), 'level lights are on the front face');

    // Colours are neutral or non-blue accents, with at least one visible warm/green LED.
    const hexes = [...new Set((djBoothTsx.match(/#[0-9a-f]{3,8}\b/gi) ?? []).map(c => c.toLowerCase()))];
    let accentCount = 0;
    for (const hex of hexes) {
        assert.match(hex, /^#[0-9a-f]{6}$/);
        const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const neutral = max - min <= 16;
        if (!neutral) {
            assert.ok(b < Math.max(r, g), `accent ${hex} must not have blue as its largest channel`);
            accentCount++;
        }
    }
    assert.ok(accentCount >= 1, 'booth includes at least one warm or green LED accent');

    // 16-bit shading: many near-blacks, plus several greys for metal.
    const isNeutral = hex => {
        const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
        return Math.max(...channels) - Math.min(...channels) <= 16;
    };
    const darkTones = hexes.filter(hex => relativeLuminance(hex) <= 0.05);
    const metalTones = hexes.filter(hex => isNeutral(hex) && relativeLuminance(hex) > 0.05);
    assert.ok(darkTones.length >= 5, `${darkTones.length} dark tones`);
    assert.ok(metalTones.length >= 3, `${metalTones.length} metal tones`);
});

test('DjBooth dark area, backdrop contrast, and edge contrast against dark avatar tops', () => {
    const { table, deck, mixer, grid } = parseBooth();
    const painted = grid.flat().filter(Boolean);
    const dark = painted.filter(fill => relativeLuminance(fill) <= 0.05);
    assert.ok(dark.length / painted.length >= 0.7, `dark ratio ${dark.length}/${painted.length} >= 0.7`);

    const dayBlock = skylineTs.match(/const DAY: Palette = \{([\s\S]*?)\n\};/)?.[1] ?? '';
    const waterHex = dayBlock.match(/waterBase:\s*"(#[0-9a-f]{6})"/i)?.[1];
    assert.equal(waterHex?.toLowerCase(), '#3f95cc', 'DAY waterBase colour');
    const woodHex = bargeTsx.match(/\[0,\s*47,\s*WIDTH,\s*3,\s*"(#[0-9a-f]{6})"\]/i)?.[1];
    assert.equal(woodHex?.toLowerCase(), '#dba566', 'barge deck wood colour');

    for (const body of [table[0].fill, deck[0].fill, mixer[0].fill]) {
        assert.ok(contrastRatio(body, waterHex) >= 3, `${body} vs water ${waterHex}`);
        assert.ok(contrastRatio(body, woodHex) >= 3, `${body} vs wood ${woodHex}`);
    }

    // Light grey top edges stay visually distinct from dark avatar tops and dark equipment bodies.
    const darkTopHex = CLOTHING_PALETTES.olive[1];
    const tableEdge = table.find(r => r.y === Math.min(...table.map(t => t.y)) && r.w === 58 && r.h === 1)?.fill;
    const deckEdge = deck.find(r => r.y === Math.min(...deck.map(d => d.y)) && r.h === 1)?.fill;
    const mixerEdge = mixer.find(r => r.y === Math.min(...mixer.map(m => m.y)) && r.h === 1)?.fill;
    for (const [edge, body] of [[tableEdge, table[0].fill], [deckEdge, deck[0].fill], [mixerEdge, mixer[0].fill]]) {
        assert.ok(edge, 'top edge rect present');
        assert.ok(relativeLuminance(edge) > relativeLuminance(darkTopHex) * 3, `${edge} reads brighter than dark top ${darkTopHex}`);
        assert.ok(contrastRatio(edge, body) >= 3, `${edge} separates from body ${body}`);
    }
});

test('every StagePlayer gets a booth, Stage is unchanged, and error screen has no right booth', () => {
    assert.match(
        stageTsx,
        /export function Stage\([^)]*\) \{\s*return <div className="lr-stage">\s*<Barge \/>\s*<div className="lr-stage-side">\{me\}<\/div>\s*<div className="lr-stage-centre">\{children\}<\/div>\s*<div className="lr-stage-side">\{opponent\}<\/div>\s*<\/div>;\s*\}/,
    );
    assert.equal((stageTsx.match(/<DjBooth \/>/g) ?? []).length, 1);
    assert.match(
        stageTsx,
        /<div className="lr-stage-avatar">\{code && <AvatarSprite code=\{code\} mood=\{mood\} silhouette=\{unknown\} \/>\}<\/div>\s*<DjBooth \/>\s*<\/section>/,
    );

    // MatchScreen renders you, searching ??? silhouette, and found rival through StagePlayer.
    assert.match(matchTsx, /me=\{<StagePlayer name="You" code=\{code\} \/>\}/);
    assert.match(matchTsx, /<StagePlayer name="\?\?\?" code=\{silhouette\} unknown \/>/);
    assert.match(matchTsx, /<StagePlayer key="found" name="Rival" code=\{opponentCode\} \/>/);

    // GameRoom error screen omits opponent so only your booth renders; active/finished render both.
    const errorStage = gameRoomTsx.match(/\{error && <Stage\b([^>]*)>/)?.[1] ?? '';
    assert.match(errorStage, /\bme=\{<StagePlayer\b/);
    assert.doesNotMatch(errorStage, /\bopponent=/);
    assert.match(gameRoomTsx, /\{game && <Stage\s+me=\{<StagePlayer\b[\s\S]*?opponent=\{<StagePlayer\b/);
});

test('CSS stacking, static booth rules, and responsive placement hold across all breakpoints and moods', () => {
    const booth = parseBooth();
    const cleanCss = stripComments(listeningCss);

    const playerRule = findRule(listeningCss, '.lr-stage-player');
    const avatarRule = findRule(listeningCss, '.lr-stage-avatar');
    const boothRule = findRule(listeningCss, '.lr-dj-booth');
    const shoutRule = findRule(listeningCss, '.lr-shout');
    const centreRule = findRule(listeningCss, '.lr-stage-centre');
    const optionsRule = findRule(listeningCss, '.lr-song-options');

    assert.match(boothRule, /\bposition:\s*absolute\s*;/);
    assert.match(boothRule, /\bbottom:\s*0\s*;/);
    assert.match(boothRule, /\bpointer-events:\s*none\s*;/);
    assert.doesNotMatch(boothRule, /\b(z-index|height|aspect-ratio|transform|animation|transition|filter|box-shadow|gradient|blur)\b/i);

    // .lr-stage-player must not trap .lr-shout in a lower stacking context than .lr-stage-centre.
    assert.doesNotMatch(playerRule, /\b(z-index|transform|opacity|filter|isolation|will-change|contain|backdrop-filter)\s*:/);
    assert.doesNotMatch(avatarRule, /\bz-index\s*:/);
    assert.match(shoutRule, /\bz-index:\s*2\s*;/);
    assert.match(centreRule, /\bz-index:\s*2\s*;/);
    assert.ok(Number(optionsRule.match(/\bz-index:\s*(\d+)\s*;/)?.[1]) > 0);

    // No stylesheet animates or filters .lr-dj-booth.
    for (const [name, raw] of [
        ['listening-room.css', listeningCss],
        ['pixel-skyline.css', skylineCss],
        ['globals.css', globalsCss],
        ['preview.css', previewCss],
    ]) {
        for (const rule of parseRules(raw)) {
            if (!/\.lr-dj-booth(?![\w-])/.test(rule.selector)) continue;
            assert.doesNotMatch(rule.body, /\b(animation|transition|filter|box-shadow|gradient|blur)\b/i, `${name}: ${rule.selector}`);
        }
    }

    // Parse layout values directly from CSS.
    const avatarClamp = playerRule.match(/--lr-avatar-width:\s*round\(down,\s*clamp\((\d+)px,\s*(\d+)vw,\s*(\d+)px\),\s*64px\);/)?.slice(1).map(Number);
    assert.ok(avatarClamp, 'desktop avatar clamp defined on .lr-stage-player');
    assert.match(avatarRule, /\bwidth:\s*var\(--lr-avatar-width\)\s*;/);
    assert.match(avatarRule, /\baspect-ratio:\s*1\s*;/);
    const avatarLift = Number(avatarRule.match(/\bmargin-bottom:\s*calc\(var\(--lr-avatar-width\) \* (\d+) \/ 64\);/)?.[1]);
    assert.ok(avatarLift > 0, 'avatar lift parsed from CSS');

    const boothScale = boothRule.match(/\bwidth:\s*calc\(var\(--lr-avatar-width\) \* (\d+) \/ (\d+)\);/)?.slice(1).map(Number);
    const boothOffset = boothRule.match(/\bleft:\s*calc\(50% - var\(--lr-avatar-width\) \* (\d+) \/ (\d+)\);/)?.slice(1).map(Number);
    assert.ok(boothScale && boothOffset);
    assert.equal(boothScale[0], booth.width);
    assert.equal(boothOffset[0] / boothOffset[1], boothScale[0] / boothScale[1] / 2);

    const narrow = blockBody(cleanCss, /@media\s*\(max-width:\s*860px\)\s*\{/);
    assert.ok(narrow, 'narrow media query exists');
    const narrowAvatarW = Number(narrow.match(/\.lr-stage-player\s*\{\s*--lr-avatar-width:\s*(\d+)px;\s*\}/)?.[1]);
    assert.equal(narrowAvatarW % 64, 0, 'narrow avatar width keeps whole-number pixels');
    assert.doesNotMatch(narrow, /\.lr-dj-booth\b/);

    const hopPx = Number(blockBody(cleanCss, /@keyframes\s+lr-hop\s*\{/)?.match(/translateY\(-(\d+)px\)/)?.[1]);
    const shakePx = Number(blockBody(cleanCss, /@keyframes\s+lr-shake\s*\{/)?.match(/translateX\((\d+)px\)/)?.[1]);
    assert.ok(hopPx > 0 && shakePx > 0, 'hop and shake distances parsed from CSS');

    const boothMinRowAtCol = col => {
        for (let row = 0; row < booth.height; row++) {
            if (booth.grid[row][col]) return row;
        }
        return booth.height;
    };
    // The avatar's 64 columns span this many booth pixels, centred.
    const avatarBoothPx = boothScale[1];
    const boothCol = avatarCol => (booth.width - avatarBoothPx) / 2 + avatarCol * avatarBoothPx / 64;

    for (const [vw, vh] of [[1920, 1080], [1280, 800], [1050, 800], [861, 800], [768, 1024], [375, 667]]) {
        const narrowScreen = vw <= 860;
        const compact = vw <= 1050;
        const pad = narrowScreen ? 20 : 28;
        const stageW = Math.min(1160, vw - pad * 2);
        const stageLeft = (vw - stageW) / 2;
        const gap = compact ? 12 : 24;
        const centreW = narrowScreen ? stageW : (compact ? 480 : 560);
        const sideW = narrowScreen ? (stageW - gap) / 2 : (stageW - centreW - gap * 2) / 2;
        const [minA, vwA, maxA] = avatarClamp;
        const avatarW = narrowScreen ? narrowAvatarW : Math.floor(Math.min(maxA, Math.max(minA, (vwA / 100) * vw)) / 64) * 64;
        const avatarPx = avatarW / 64;
        const boothPx = avatarW / avatarBoothPx;
        const boothW = avatarW * boothScale[0] / boothScale[1];
        const boothH = boothW * booth.height / booth.width;

        const ratio = boothW / avatarW;
        assert.ok(ratio >= 1.1 && ratio <= 1.25, `${vw}x${vh}: width ratio ${ratio}`);

        // Check both left and right columns stay within column and viewport bounds.
        const leftCenter = stageLeft + sideW / 2;
        const rightCenter = stageLeft + stageW - sideW / 2;
        assert.ok(leftCenter - boothW / 2 >= stageLeft && leftCenter + boothW / 2 <= stageLeft + sideW, `${vw}x${vh}: left booth fits column`);
        assert.ok(rightCenter - boothW / 2 >= stageLeft + stageW - sideW && rightCenter + boothW / 2 <= stageLeft + stageW, `${vw}x${vh}: right booth fits column`);
        assert.ok(leftCenter - boothW / 2 >= 0 && rightCenter + boothW / 2 <= vw, `${vw}x${vh}: booths fit viewport`);

        const topRow = 64 + avatarLift - boothH / avatarPx;
        assert.ok(topRow >= 48 && topRow <= 54, `${vw}x${vh}: top row ${topRow}`);

        // The avatar is cut off below row 63. During a happy hop that edge (cols 1..62) stays behind the booth.
        for (let avatarCol = 1; avatarCol <= 62; avatarCol++) {
            const coverRow = topRow + boothMinRowAtCol(Math.floor(boothCol(avatarCol))) * boothPx / avatarPx;
            assert.ok(64 - hopPx / avatarPx >= coverRow, `${vw}x${vh}: hopped edge stays hidden at col ${avatarCol}`);
        }

        // During a sad shake, both arms stay inside the booth horizontally.
        const shakeBoothPx = shakePx / boothPx;
        assert.ok(boothCol(1) - shakeBoothPx >= 0, `${vw}x${vh}: shaken left arm stays behind booth`);
        assert.ok(boothCol(63) + shakeBoothPx <= booth.width, `${vw}x${vh}: shaken right arm stays behind booth`);
    }
});
