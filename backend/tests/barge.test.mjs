import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [bargeTsx, djBoothTsx, stageTsx, matchTsx, css, skylineTs, gameRoomTsx, homeTsx] = await Promise.all([
    readFile(new URL('Barge.tsx', componentsDir), 'utf8'),
    readFile(new URL('DjBooth.tsx', componentsDir), 'utf8'),
    readFile(new URL('Stage.tsx', componentsDir), 'utf8'),
    readFile(new URL('MatchScreen.tsx', componentsDir), 'utf8'),
    readFile(new URL('listening-room.css', componentsDir), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/lib/pixel-skyline.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/game/[roomId]/GameRoom.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/page.tsx', import.meta.url), 'utf8'),
]);

function relativeLuminance(hex) {
    const channels = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function parseBargeConstants() {
    const width = Number(bargeTsx.match(/const WIDTH = (\d+);/)?.[1]);
    const height = Number(bargeTsx.match(/const HEIGHT = (\d+);/)?.[1]);
    const ripple = Number(bargeTsx.match(/const RIPPLE = (\d+);/)?.[1]);
    assert.ok(Number.isInteger(width) && width > 0, 'WIDTH constant');
    assert.ok(Number.isInteger(height) && height > 0, 'HEIGHT constant');
    assert.ok(Number.isInteger(ripple) && ripple > 0, 'RIPPLE constant');
    return { width, height, ripple };
}

function parseCssConfig() {
    const bargeRule = css.match(/\n\.lr-barge \{([\s\S]*?)\}/)?.[1];
    assert.ok(bargeRule, '.lr-barge rule exists');
    const desktopArtPx = Number(bargeRule.match(/--lr-art-px:\s*(\d+)px;/)?.[1]);
    const desktopDeckRows = Number(bargeRule.match(/--lr-deck-rows:\s*(\d+);/)?.[1]);
    const widthMatch = bargeRule.match(/--lr-barge-width:\s*min\((\d+)px,\s*100vw - (\d+)px\);/);
    assert.ok(widthMatch, '--lr-barge-width min() rule');
    const maxBargeWidth = Number(widthMatch[1]);
    const bargeViewportMargin = Number(widthMatch[2]);
    const heightExpr = Number(bargeRule.match(/height:\s*calc\((\d+) \* var\(--lr-art-px\)\);/)?.[1]);
    const rowsBelowDeck = Number(bargeRule.match(/bottom:\s*calc\(\(var\(--lr-deck-rows\) - (\d+)\) \* var\(--lr-art-px\)\);/)?.[1]);

    const shortArtPx = Number(css.match(/@media \(max-height: 760px\) \{[\s\S]*?--lr-art-px:\s*(\d+)px;/)?.[1]);
    const largeArtPx = Number(css.match(/@media \(min-width: 1400px\) and \(min-height: 1200px\) \{[\s\S]*?--lr-art-px:\s*(\d+)px;/)?.[1]);
    const narrowBargeRule = css.match(/@media \(max-width: 860px\) \{[\s\S]*?\.lr-barge \{([^}]*)\}/)?.[1];
    assert.ok(narrowBargeRule, 'narrow .lr-barge rule');
    const narrowDeckRows = Number(narrowBargeRule.match(/--lr-deck-rows:\s*(\d+);/)?.[1]);
    const narrowAvatarWidth = Number(css.match(/@media \(max-width: 860px\) \{[\s\S]*?\.lr-stage-player \{ --lr-avatar-width: (\d+)px; \}/)?.[1]);
    const avatarClamp = css.match(/\n\.lr-stage-player \{ --lr-avatar-width: round\(down, clamp\((\d+)px, (\d+)vw, (\d+)px\), 64px\);/)?.slice(1).map(Number);
    assert.ok(avatarClamp, 'desktop avatar width clamp');
    const avatarLift = Number(css.match(/\n\.lr-stage-avatar \{ width: var\(--lr-avatar-width\); aspect-ratio: 1; margin-bottom: calc\(var\(--lr-avatar-width\) \* (\d+) \/ 64\); \}/)?.[1]);
    assert.ok(avatarLift > 0, 'avatar stands above the deck, behind its booth');

    const rippleRule = css.match(/\.lr-ripples \{ animation: lr-ripple ([\d.]+)s steps\((\d+)\) infinite; \}/);
    const rippleShift = Number(css.match(/@keyframes lr-ripple \{ to \{ transform: translateX\(-(\d+)px\); \} \}/)?.[1]);

    return {
        bargeRule, narrowBargeRule,
        desktopArtPx, shortArtPx, largeArtPx,
        desktopDeckRows, narrowDeckRows,
        maxBargeWidth, bargeViewportMargin,
        heightExpr, rowsBelowDeck, narrowAvatarWidth, avatarClamp, avatarLift,
        rippleRule, rippleShift,
    };
}

function parseBooth() {
    const constant = name => Number(djBoothTsx.match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
    const rectsOf = name => {
        const block = djBoothTsx.match(new RegExp(`const ${name}: Rect\\[\\] = \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? '';
        const rects = [...block.matchAll(/\[(\d+), (\d+), (\d+), (\d+), "(#[0-9a-f]{6})"\]/g)]
            .map(([, x, y, w, h, fill]) => ({ x: Number(x), y: Number(y), w: Number(w), h: Number(h), fill }));
        assert.ok(rects.length > 0, `${name} has rects`);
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

    // Same paint order as the markup, which the booth markup test pins.
    const leftDeck = [...deck, ...platter, ...tonearm];
    const grid = Array.from({ length: height }, () => Array(width).fill(null));
    for (const { x, y, w, h, fill } of [...table, ...leftDeck, ...leftDeck.map(rect => ({ ...rect, x: rect.x + rightDeckX })), ...mixer]) {
        assert.ok(x + w <= width && y + h <= height, `rect ${x},${y} stays inside the viewBox`);
        for (let row = y; row < y + h; row++) grid[row].fill(fill, x, x + w);
    }
    return { width, height, rightDeckX, table, deck, platter, tonearm, mixer, grid };
}

/** Evaluates the hull and ripple rects, which are plain JavaScript apart from their type annotation. */
function parseBarge() {
    const { width, height, ripple } = parseBargeConstants();
    const repeat = (step, draw) => Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => draw(i * step)).flat();
    const rectsOf = name => {
        const source = bargeTsx.match(new RegExp(`const ${name}: Rect\\[\\] = ([\\s\\S]*?\\n\\]\\)?);`))?.[1];
        assert.ok(source, `${name} rects found`);
        return new Function('WIDTH', 'RIPPLE', 'repeat', `return ${source};`)(width, ripple, repeat);
    };
    const paint = (rects, columns = width) => {
        const grid = Array.from({ length: height }, () => Array(columns).fill(null));
        for (const [x, y, w, h, fill] of rects) {
            assert.ok(x >= 0 && y >= 0 && y + h <= height, `barge rect ${x},${y} stays inside its rows`);
            for (let row = y; row < y + h; row++) grid[row].fill(fill, x, x + w);
        }
        return grid;
    };
    return { width, ripple, hull: rectsOf('HULL'), ripples: rectsOf('RIPPLES'), paint };
}

test('old dock rule and dock comments are replaced with the barge', () => {
    assert.doesNotMatch(css, /\.lr-stage::after\b/);
    assert.doesNotMatch(stageTsx, /\bdock\b/i);
    assert.doesNotMatch(matchTsx, /\bdock\b/i);
    assert.doesNotMatch(css, /\bdock\b/i);
});

test('Barge keeps its main DAY palette and wood colours, all flat and brighter than the navy panels', () => {
    const dayBlock = skylineTs.match(/const DAY: Palette = \{([\s\S]*?)\n\};/)?.[1];
    assert.ok(dayBlock, 'DAY palette found');
    const day = new Set((dayBlock.match(/#[0-9a-f]{6}/gi) ?? []).map(c => c.toLowerCase()));
    const used = new Set((bargeTsx.match(/#[0-9a-f]{6}/gi) ?? []).map(c => c.toLowerCase()));
    for (const colour of ['#ffffff', '#d8343f', '#3f6f9c', '#c6dfee', '#b5e2f7']) {
        assert.ok(day.has(colour) && used.has(colour), `${colour} is shared with the DAY palette`);
    }
    for (const wood of ['#ffe3b3', '#dba566']) assert.ok(used.has(wood), `deck keeps ${wood}`);
    const navyLum = relativeLuminance('#0f2347');
    for (const colour of used) {
        assert.ok(relativeLuminance(colour) > navyLum * 3, `colour ${colour} is much lighter than #0f2347`);
    }
    assert.doesNotMatch(bargeTsx, /linearGradient|radialGradient|filter|feGaussianBlur|drop-shadow|box-shadow/i);
    const { bargeRule } = parseCssConfig();
    assert.doesNotMatch(bargeRule, /gradient|blur|filter|box-shadow/i);
});

test('barge materials are shaded in several tones, darkening toward the water', () => {
    const { width, hull, ripples, paint } = parseBarge();
    const grid = paint(hull);
    const tonesIn = (rects, first, last) => new Set(paint(rects).slice(first, last + 1).flat().filter(Boolean));
    // Portholes sit in a five-column box in every sixteen columns.
    const plain = grid.slice(50, 56).map(row => row.filter((_, x) => x % 16 < 11));

    assert.ok(grid[46].every(fill => fill === '#ffe3b3'), 'deck keeps its lit top edge');
    assert.ok(tonesIn(hull, 46, 49).size >= 4, 'deck wood tones');
    assert.ok(new Set(plain.flat().filter(Boolean)).size >= 4, 'topside tones');
    assert.ok(tonesIn(hull, 56, 61).size >= 4, 'hull red tones');
    assert.ok(tonesIn([...hull, ...ripples], 62, 65).size >= 4, 'water tones');

    const red = [56, 57, 58, 59, 60, 61].map(row => relativeLuminance(hull.find(([, y, w]) => y === row && w === width)[4]));
    assert.ok(red.every((value, i) => i === 0 || value < red[i - 1]), 'the red darkens row by row');
    assert.ok(hull.length + ripples.length <= 800, `${hull.length + ripples.length} rects per half`);
});

test('ripples repeat every RIPPLE pixels, so the loop does not jump', () => {
    const { width, ripple, ripples, paint } = parseBarge();
    const grid = paint(ripples, width + ripple);
    for (const row of grid) {
        for (let x = 0; x < width; x++) assert.equal(row[x], row[x + ripple]);
    }
});

test('Barge markup defines one aria-hidden barge with two crispEdges SVG halves and no speakers', () => {
    const { width, height, ripple } = parseBargeConstants();
    const cfg = parseCssConfig();

    assert.equal(cfg.heightExpr, height, 'CSS barge height matches Barge.tsx HEIGHT');
    assert.equal(cfg.rowsBelowDeck, height - 46, 'CSS rows below deck matches HEIGHT - deck top edge (46)');
    assert.equal(cfg.rippleShift, ripple, 'lr-ripple shifts by one RIPPLE period');

    assert.match(bargeTsx, /<div className="lr-barge" aria-hidden="true">\s*<BargeHalf \/>\s*<BargeHalf \/>\s*<\/div>/);
    assert.match(bargeTsx, /<svg viewBox=\{`0 0 \$\{WIDTH\} \$\{HEIGHT\}`\} preserveAspectRatio="xMinYMin slice" shapeRendering="crispEdges">/);
    assert.match(bargeTsx, /\[0,\s*46,\s*WIDTH,\s*1,\s*"#ffe3b3"\]/);
    assert.match(bargeTsx, /Array\.from\(\{ length: Math\.ceil\(WIDTH \/ step\) \+ 1 \}/);
    assert.deepEqual([width, height, ripple], [320, 66, 16], 'barge size is unchanged');
    for (const source of [bargeTsx, css]) assert.doesNotMatch(source, /speaker|lr-cone|lr-pulse|<Cone|<Disc/i);

    // Confirm Stage renders Barge once before the sides and centre; MatchScreen and GameRoom use Stage; Home does not.
    assert.equal((stageTsx.match(/<Barge \/>/g) ?? []).length, 1);
    assert.match(stageTsx, /<div className="lr-stage">\s*<Barge \/>\s*<div className="lr-stage-side">\{me\}<\/div>\s*<div className="lr-stage-centre">\{children\}<\/div>\s*<div className="lr-stage-side">\{opponent\}<\/div>\s*<\/div>/);
    assert.match(matchTsx, /<Stage\b/);
    assert.equal((gameRoomTsx.match(/<Stage\b/g) ?? []).length, 2, 'both error and game views render Stage');
    assert.doesNotMatch(homeTsx, /<Barge\b|<Stage\b/);
    assert.match(homeTsx, /queue\.status === 'queued' \|\| queue\.status === 'matched'[\s\S]*?<MatchScreen/);
});

test('every StagePlayer has one decorative DJ booth beside the avatar box, not inside it', () => {
    assert.match(djBoothTsx, /export const DjBooth = memo\(/);
    assert.match(djBoothTsx, /<svg className="lr-dj-booth" viewBox=\{`0 0 \$\{WIDTH\} \$\{HEIGHT\}`\} shapeRendering="crispEdges" aria-hidden="true">\s*<Rects rects=\{TABLE\} \/>\s*<Rects rects=\{DECK\} \/>\s*<Rects rects=\{PLATTER\} \/>\s*<Rects rects=\{TONEARM\} \/>\s*<Rects rects=\{DECK\} dx=\{RIGHT_DECK_X\} \/>\s*<Rects rects=\{PLATTER\} dx=\{RIGHT_DECK_X\} \/>\s*<Rects rects=\{TONEARM\} dx=\{RIGHT_DECK_X\} \/>\s*<Rects rects=\{MIXER\} \/>\s*<\/svg>/);
    assert.equal((djBoothTsx.match(/<svg\b/g) ?? []).length, 1);
    assert.doesNotMatch(djBoothTsx, /lr-avatar/, 'the silhouette styles must not reach the booth');

    assert.equal((stageTsx.match(/<DjBooth \/>/g) ?? []).length, 1);
    assert.match(stageTsx, /<div className="lr-stage-avatar">\{code && <AvatarSprite code=\{code\} mood=\{mood\} silhouette=\{unknown\} \/>\}<\/div>\s*<DjBooth \/>\s*<\/section>/);
});

test('booth shows two edge-on platters with a mixer between them on a table that reaches the deck', () => {
    const { width, height, rightDeckX, table, deck, platter, tonearm, mixer, grid } = parseBooth();
    const left = rects => Math.min(...rects.map(rect => rect.x));
    const right = rects => Math.max(...rects.map(rect => rect.x + rect.w));
    const top = rects => Math.min(...rects.map(rect => rect.y));
    const bottom = rects => Math.max(...rects.map(rect => rect.y + rect.h));

    assert.ok(right(deck) <= left(mixer), 'left deck ends before the mixer');
    assert.ok(right(mixer) <= left(deck) + rightDeckX, 'right deck starts after the mixer');
    assert.equal(left(deck), width - (right(deck) + rightDeckX), 'decks sit evenly on the table');

    const platterHeight = bottom(platter) - top(platter);
    assert.ok(platterHeight <= 3, 'platter is a thin slab');
    assert.ok(right(platter) - left(platter) >= platterHeight * 5, 'platter is seen edge on');
    assert.equal(bottom(platter), top(deck), 'platter sits on the deck body');
    assert.ok(left(platter) >= left(deck) && right(platter) <= right(deck), 'platter fits on the deck');
    assert.ok(top(tonearm) < top(platter), 'tonearm rises above the record');
    assert.ok(bottom(tonearm) <= top(deck) && right(tonearm) <= right(deck), 'tonearm stands on the deck');

    const tableTop = top(table);
    assert.ok(grid.slice(tableTop).flat().every(Boolean), 'table front is solid down to the last row');
    assert.ok(height - tableTop >= height / 2, 'table front is at least half of the booth');
    assert.equal(bottom(deck), tableTop, 'decks stand on the table');
    assert.equal(bottom(mixer), tableTop, 'mixer stands on the table');
    assert.ok(bottom(deck) - top(deck) >= 4, 'deck shows its front face');
    assert.ok(mixer[0].y < top(deck), 'mixer body is taller than the decks');
    assert.equal(grid.length, height);
});

test('booth is flat, dark, free of blue, and stands out from the water and the deck', () => {
    const { deck, table, mixer, grid } = parseBooth();
    const colours = [...new Set((djBoothTsx.match(/#[0-9a-f]{3,8}\b/gi) ?? []))];
    for (const colour of colours) {
        assert.match(colour, /^#[0-9a-f]{6}$/i);
        const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16));
        const neutral = Math.max(r, g, b) - Math.min(r, g, b) <= 16;
        assert.ok(neutral || b < Math.max(r, g), `${colour} is neutral, warm or green`);
    }

    const painted = grid.flat().filter(Boolean);
    const dark = painted.filter(colour => relativeLuminance(colour) <= 0.05);
    assert.ok(dark.length / painted.length >= 0.7, `${dark.length} of ${painted.length} booth pixels are dark`);

    const contrast = (a, b) => {
        const [low, high] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
    };
    for (const body of [deck[0].fill, table[0].fill, mixer[0].fill]) {
        for (const backdrop of ['#3f95cc', '#dba566']) assert.ok(contrast(body, backdrop) >= 3, `${body} on ${backdrop}`);
    }

    const boothRule = css.match(/\n\.lr-dj-booth \{([^}]*)\}/)?.[1];
    assert.ok(boothRule, '.lr-dj-booth rule exists');
    for (const source of [djBoothTsx, boothRule]) {
        assert.doesNotMatch(source, /gradient|blur|filter|shadow|animation|transition|<animate/i);
    }
});

test('CSS animates only the ripples, keeps barge, booths, players and centre still, and honours reduced motion', () => {
    const cfg = parseCssConfig();
    assert.ok(cfg.rippleRule, 'lr-ripple uses steps() and infinite');

    assert.doesNotMatch(css, /lr-bob/);
    const animated = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, , body]) => /\banimation(-name)?:/.test(body))
        .map(([, selector]) => selector.replace(/\/\*[\s\S]*?\*\//g, '').trim());
    for (const still of ['lr-barge', 'lr-stage-side', 'lr-dj-booth']) {
        assert.ok(!animated.some(selector => new RegExp(`\\.${still}(?![\\w-])`).test(selector)), `.${still} has no animation`);
    }
    const looping = animated.filter(selector => /\.lr-(barge|stage-side|dj-booth|ripples)/.test(selector));
    assert.deepEqual(looping, ['.lr-ripples'], 'the ripples are the only looping barge animation');

    assert.match(cfg.bargeRule, /pointer-events:\s*none;/);
    assert.match(cfg.bargeRule, /z-index:\s*-1;/);
    assert.match(cfg.bargeRule, /grid-row:\s*1 \/ 2;/);
    assert.match(cfg.narrowBargeRule, /--lr-barge-width:\s*100%;/);

    const centreRule = css.match(/\n\.lr-stage-centre \{([^}]*)\}/)?.[1] ?? '';
    assert.doesNotMatch(centreRule, /animation/);
    assert.match(centreRule, /z-index:\s*2;/);

    const avatarRule = css.match(/\n\.lr-stage-avatar \{([^}]*)\}/)?.[1] ?? '';
    assert.doesNotMatch(avatarRule, /animation/);
    assert.match(css, /\.lr-stage-player\[data-mood="happy"\] \.lr-stage-avatar \{ animation: lr-hop \.5s ease-out 3; \}/);
    assert.match(css, /\.lr-stage-player\[data-mood="sad"\] \.lr-stage-avatar \{ animation: lr-shake \.35s linear; \}/);

    const reducedMotion = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)?.[0] ?? '';
    assert.match(reducedMotion, /\.listening-room \*[\s\S]*animation:\s*none !important;/);
});

test('responsive barge geometry keeps square pixels, deck alignment, booth placement, and short-screen notice room', () => {
    const { width } = parseBargeConstants();
    const cfg = parseCssConfig();
    const booth = parseBooth();
    const boothRule = css.match(/\n\.lr-dj-booth \{([^}]*)\}/)?.[1] ?? '';
    const boothScale = boothRule.match(/\bwidth: calc\(var\(--lr-avatar-width\) \* (\d+) \/ (\d+)\);/)?.slice(1).map(Number);
    const boothOffset = boothRule.match(/\bleft: calc\(50% - var\(--lr-avatar-width\) \* (\d+) \/ (\d+)\);/)?.slice(1).map(Number);
    assert.ok(boothScale && boothOffset, 'booth is sized and placed from the avatar width');
    assert.equal(boothScale[0], booth.width, 'CSS booth width matches DjBooth.tsx WIDTH');
    assert.equal(boothOffset[0] / boothOffset[1], boothScale[0] / boothScale[1] / 2, 'booth is centred on the avatar');
    assert.match(boothRule, /\bbottom: 0;/);
    assert.doesNotMatch(boothRule, /\b(height|aspect-ratio|margin|padding|transform)\b/, 'height follows the viewBox, so pixels stay square');

    const artPxFor = (vw, vh) => {
        if (vh <= 760) return cfg.shortArtPx;
        if (vw >= 1400 && vh >= 1200) return cfg.largeArtPx;
        return cfg.desktopArtPx;
    };
    const layoutAt = (vw, vh) => {
        const narrow = vw <= 860;
        const compact = vw <= 1050;
        const artPx = artPxFor(vw, vh);
        const deckRows = narrow ? cfg.narrowDeckRows : cfg.desktopDeckRows;
        const pad = narrow ? 20 : 28;
        const stageW = Math.min(1160, vw - pad * 2);
        const stageLeft = (vw - stageW) / 2;
        const bargeW = narrow ? stageW : Math.min(cfg.maxBargeWidth, vw - cfg.bargeViewportMargin);
        const bargeLeft = stageLeft + (stageW - bargeW) / 2;
        const bargeRight = bargeLeft + bargeW;
        const halfSvgW = bargeW / 2 + 1;
        const gap = compact ? 12 : 24;
        const centreW = narrow ? stageW : (compact ? 480 : 560);
        const sideW = narrow ? (stageW - gap) / 2 : (stageW - centreW - gap * 2) / 2;
        const [minAvatar, avatarVw, maxAvatar] = cfg.avatarClamp;
        const avatarW = narrow ? cfg.narrowAvatarWidth : Math.floor(Math.min(maxAvatar, Math.max(minAvatar, avatarVw / 100 * vw)) / 64) * 64;
        const leftAvatarCenter = stageLeft + sideW / 2;
        const leftAvatarLeft = leftAvatarCenter - avatarW / 2;
        const rightAvatarRight = vw - leftAvatarLeft;
        const boothW = avatarW * boothScale[0] / boothScale[1];
        return {
            artPx, deckRows, bargeW, bargeLeft, bargeRight, halfSvgW,
            leftAvatarLeft, rightAvatarRight, avatarW, stageLeft, sideW,
            boothW, boothH: boothW * booth.height / booth.width, boothLeft: leftAvatarCenter - boothW / 2,
        };
    };

    for (const [vw, vh] of [[1920, 1080], [1280, 800], [1050, 800], [861, 800], [768, 1024], [375, 667]]) {
        const l = layoutAt(vw, vh);
        const ratio = l.boothW / l.avatarW;
        assert.ok(ratio >= 1.1 && ratio <= 1.25, `${vw}x${vh}: booth is ${ratio} avatar widths`);
        assert.ok(l.boothLeft >= l.stageLeft && l.boothLeft + l.boothW <= l.stageLeft + l.sideW, `${vw}x${vh}: booth stays in its side column`);
        const topRow = 64 + cfg.avatarLift - l.boothH / (l.avatarW / 64);
        assert.ok(topRow >= 48 && topRow <= 54, `${vw}x${vh}: booth starts at avatar row ${topRow}`);
        // A 12px hop must not lift the cut-off edge (below row 63) over the deck bodies, the lowest solid edge in front of them.
        const deckRow = topRow + booth.deck[0].y * (l.boothW / booth.width) / (l.avatarW / 64);
        assert.ok(64 - 12 / (l.avatarW / 64) >= deckRow, `${vw}x${vh}: the cut-off edge stays hidden while hopping`);
    }

    for (const [vw, vh] of [[1280, 800], [1920, 1080]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: art pixels never stretch horizontally`);
        assert.ok(l.deckRows * l.artPx <= 6, `${vw}x${vh}: feet within 6px of deck top edge`);
        assert.ok(l.bargeLeft >= 0 && l.bargeRight <= vw, `${vw}x${vh}: both barge ends inside viewport`);
        assert.ok(l.bargeLeft < l.leftAvatarLeft && l.bargeRight > l.rightAvatarRight, `${vw}x${vh}: barge extends past avatars`);
        assert.ok(Math.abs(l.artPx - vh / 325) <= 0.7, `${vw}x${vh}: art pixel size matches skyline scale`);
    }

    const wide = layoutAt(2560, 1440);
    assert.equal(wide.bargeW, cfg.maxBargeWidth);
    assert.equal(wide.bargeLeft, (2560 - cfg.maxBargeWidth) / 2);
    assert.ok(wide.halfSvgW <= width * wide.artPx);

    for (const [vw, vh] of [[1050, 800], [861, 800], [861, 600]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: square pixels`);
    }

    for (const [vw, vh] of [[768, 1024], [375, 667]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: square pixels`);
        assert.ok(l.bargeLeft >= 0 && l.bargeRight <= vw, `${vw}x${vh}: no horizontal overflow`);
        assert.ok(l.deckRows * l.artPx > 0, `${vw}x${vh}: deck stays visible above console`);
    }

    // Short viewport (1280x600): hull bottom stays above .lr-notice (bottom: 10vh, ~37px tall).
    const short = layoutAt(1280, 600);
    const hullBelowStage = (cfg.rowsBelowDeck - short.deckRows) * short.artPx;
    const bargeBottomFromViewportBottom = 0.24 * 600 - hullBelowStage;
    const noticeTopFromViewportBottom = 0.10 * 600 + 37;
    assert.ok(bargeBottomFromViewportBottom >= noticeTopFromViewportBottom, '1280x600: hull clears .lr-notice');
});
