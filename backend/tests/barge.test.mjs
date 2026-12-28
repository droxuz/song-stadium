import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [bargeTsx, stageTsx, matchTsx, css, skylineTs, gameRoomTsx, homeTsx] = await Promise.all([
    readFile(new URL('Barge.tsx', componentsDir), 'utf8'),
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
    const narrowAvatarWidth = Number(css.match(/@media \(max-width: 860px\) \{[\s\S]*?\.lr-stage-avatar \{ width: (\d+)px; \}/)?.[1]);

    const pulseRule = css.match(/\.lr-cone-pulse \{ opacity: 0; animation: lr-pulse ([\d.]+)s steps\((\d+)\) infinite; \}/);
    const rippleRule = css.match(/\.lr-ripples \{ animation: lr-ripple ([\d.]+)s steps\((\d+)\) infinite; \}/);
    const rippleShift = Number(css.match(/@keyframes lr-ripple \{ to \{ transform: translateX\(-(\d+)px\); \} \}/)?.[1]);

    return {
        bargeRule, narrowBargeRule,
        desktopArtPx, shortArtPx, largeArtPx,
        desktopDeckRows, narrowDeckRows,
        maxBargeWidth, bargeViewportMargin,
        heightExpr, rowsBelowDeck, narrowAvatarWidth,
        pulseRule, rippleRule, rippleShift,
    };
}

test('old dock rule and dock comments are replaced with the barge', () => {
    assert.doesNotMatch(css, /\.lr-stage::after\b/);
    assert.doesNotMatch(stageTsx, /\bdock\b/i);
    assert.doesNotMatch(matchTsx, /\bdock\b/i);
    assert.doesNotMatch(css, /\bdock\b/i);
});

test('Barge uses only flat DAY palette and dock wood colours brighter than the navy panels', () => {
    const dayBlock = skylineTs.match(/const DAY: Palette = \{([\s\S]*?)\n\};/)?.[1];
    assert.ok(dayBlock, 'DAY palette found');
    const allowed = new Set([
        ...(dayBlock.match(/#[0-9a-f]{6}/gi) ?? []).map(c => c.toLowerCase()),
        '#ffe3b3',
        '#dba566',
    ]);
    const used = [...new Set((bargeTsx.match(/#[0-9a-f]{6}/gi) ?? []).map(c => c.toLowerCase()))];
    assert.ok(used.length >= 6, 'barge uses multiple colours');
    const navyLum = relativeLuminance('#0f2347');
    for (const colour of used) {
        assert.ok(allowed.has(colour), `colour ${colour} is from DAY palette or deck wood tones`);
        assert.ok(relativeLuminance(colour) > navyLum * 3, `colour ${colour} is much lighter than #0f2347`);
    }
    assert.doesNotMatch(bargeTsx, /linearGradient|radialGradient|filter|feGaussianBlur|drop-shadow|box-shadow/i);
    const { bargeRule } = parseCssConfig();
    assert.doesNotMatch(bargeRule, /gradient|blur|filter|box-shadow/i);
});

test('Barge markup defines one aria-hidden barge with two crispEdges SVG halves, two speakers and four cones', () => {
    const { width, height, ripple } = parseBargeConstants();
    const cfg = parseCssConfig();

    assert.equal(cfg.heightExpr, height, 'CSS barge height matches Barge.tsx HEIGHT');
    assert.equal(cfg.rowsBelowDeck, height - 46, 'CSS rows below deck matches HEIGHT - deck top edge (46)');
    assert.equal(cfg.rippleShift, ripple, 'lr-ripple shifts by one RIPPLE period');

    assert.match(bargeTsx, /<div className="lr-barge" aria-hidden="true">\s*<BargeHalf \/>\s*<BargeHalf \/>\s*<\/div>/);
    assert.match(bargeTsx, /<svg viewBox=\{`0 0 \$\{WIDTH\} \$\{HEIGHT\}`\} preserveAspectRatio="xMinYMin slice" shapeRendering="crispEdges">/);
    assert.match(bargeTsx, /\[0,\s*46,\s*WIDTH,\s*1,\s*"#ffe3b3"\]/);
    assert.match(bargeTsx, /Array\.from\(\{ length: Math\.ceil\(WIDTH \/ step\) \+ 1 \}/);
    assert.match(bargeTsx, /\[2,\s*0,\s*26,\s*46,\s*"#e6eff5"\]/);

    const cones = [...bargeTsx.matchAll(/<Cone y=\{(\d+)\} r=\{(\d+)\} cap=\{(\d+)\} \/>/g)]
        .map(([, y, r, cap]) => ({ y: Number(y), r: Number(r), cap: Number(cap) }));
    assert.equal(cones.length, 2, 'two cones per speaker half (four total)');

    const recesses = [...bargeTsx.matchAll(/\[5,\s*(\d+),\s*20,\s*(\d+),\s*"#3f6f9c"\]/g)]
        .map(([, y, h]) => ({ x: 5, y: Number(y), w: 20, h: Number(h) }));
    assert.equal(recesses.length, 2);

    for (let i = 0; i < cones.length; i++) {
        const cone = cones[i];
        const box = recesses[i];
        assert.ok(15 - cone.r >= box.x && 15 + cone.r <= box.x + box.w, `cone ${i} fits horizontally`);
        assert.ok(cone.y - cone.r >= box.y && cone.y + cone.r <= box.y + box.h, `cone ${i} fits vertically`);
        assert.ok(cone.cap + 2 <= cone.r - 1, `cone ${i} pulse fits inside cone body`);
        assert.ok(cone.r >= 2, `cone ${i} Disc has valid inner radius`);
    }

    // Confirm Stage renders Barge once before the sides and centre; MatchScreen and GameRoom use Stage; Home does not.
    assert.equal((stageTsx.match(/<Barge \/>/g) ?? []).length, 1);
    assert.match(stageTsx, /<div className="lr-stage">\s*<Barge \/>\s*<div className="lr-stage-side">\{me\}<\/div>\s*<div className="lr-stage-centre">\{children\}<\/div>\s*<div className="lr-stage-side">\{opponent\}<\/div>\s*<\/div>/);
    assert.match(matchTsx, /<Stage\b/);
    assert.equal((gameRoomTsx.match(/<Stage\b/g) ?? []).length, 2, 'both error and game views render Stage');
    assert.doesNotMatch(homeTsx, /<Barge\b|<Stage\b/);
    assert.match(homeTsx, /queue\.status === 'queued' \|\| queue\.status === 'matched'[\s\S]*?<MatchScreen/);
});

test('CSS animates only the cone pulse and ripples, keeps barge, speakers, players and centre still, and honours reduced motion', () => {
    const cfg = parseCssConfig();
    assert.ok(cfg.pulseRule, 'lr-pulse uses steps() and infinite');
    assert.ok(cfg.rippleRule, 'lr-ripple uses steps() and infinite');
    assert.match(css, /@keyframes lr-pulse \{ 50% \{ opacity: 1; \} \}/);

    assert.doesNotMatch(css, /lr-bob/);
    const animated = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, , body]) => /\banimation(-name)?:/.test(body))
        .map(([, selector]) => selector.replace(/\/\*[\s\S]*?\*\//g, '').trim());
    for (const still of ['lr-barge', 'lr-stage-side', 'lr-speaker', 'lr-cone']) {
        assert.ok(!animated.some(selector => new RegExp(`\\.${still}(?![\\w-])`).test(selector)), `.${still} has no animation`);
    }
    const looping = animated.filter(selector => /\.lr-(barge|stage-side|speaker|cone|ripples)/.test(selector));
    assert.deepEqual(looping, ['.lr-cone-pulse', '.lr-ripples'], 'exactly two looping barge animations');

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

test('responsive barge geometry keeps square pixels, deck alignment, speaker clearance, and short-screen notice room', () => {
    const { width } = parseBargeConstants();
    const cfg = parseCssConfig();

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
        const speakerLeft = bargeLeft + 2 * artPx;
        const speakerRight = bargeLeft + 28 * artPx;
        const gap = compact ? 12 : 24;
        const centreW = narrow ? stageW : (compact ? 480 : 560);
        const sideW = narrow ? (stageW - gap) / 2 : (stageW - centreW - gap * 2) / 2;
        const avatarW = narrow ? cfg.narrowAvatarWidth : Math.min(176, Math.max(120, 0.13 * vw));
        const leftAvatarCenter = stageLeft + sideW / 2;
        const leftAvatarLeft = leftAvatarCenter - avatarW / 2;
        const rightAvatarRight = vw - leftAvatarLeft;
        const centreLeft = narrow ? stageLeft : stageLeft + sideW + gap;
        return {
            artPx, deckRows, bargeW, bargeLeft, bargeRight, halfSvgW,
            speakerLeft, speakerRight, speakerW: speakerRight - speakerLeft,
            leftAvatarCenter, leftAvatarLeft, rightAvatarRight, centreLeft,
        };
    };

    for (const [vw, vh] of [[1280, 800], [1920, 1080]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: art pixels never stretch horizontally`);
        assert.ok(l.deckRows * l.artPx <= 6, `${vw}x${vh}: feet within 6px of deck top edge`);
        assert.ok(l.bargeLeft >= 0 && l.bargeRight <= vw, `${vw}x${vh}: both barge ends inside viewport`);
        assert.ok(l.bargeLeft < l.leftAvatarLeft && l.bargeRight > l.rightAvatarRight, `${vw}x${vh}: barge extends past avatars`);
        assert.ok(l.speakerRight < l.leftAvatarCenter, `${vw}x${vh}: left speaker is left of player centre`);
        const uncovered = Math.min(l.speakerRight, l.leftAvatarLeft) - l.speakerLeft;
        assert.ok(uncovered >= l.speakerW / 2, `${vw}x${vh}: at least half of speaker is uncovered`);
        assert.ok(Math.abs(l.artPx - vh / 325) <= 0.7, `${vw}x${vh}: art pixel size matches skyline scale`);
    }

    const wide = layoutAt(2560, 1440);
    assert.equal(wide.bargeW, cfg.maxBargeWidth);
    assert.equal(wide.bargeLeft, (2560 - cfg.maxBargeWidth) / 2);
    assert.ok(wide.halfSvgW <= width * wide.artPx);

    for (const [vw, vh] of [[1050, 800], [861, 800], [861, 600]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: square pixels`);
        assert.ok(l.speakerRight <= l.centreLeft, `${vw}x${vh}: speaker does not go under centre panel`);
    }

    for (const [vw, vh] of [[768, 1024], [375, 667]]) {
        const l = layoutAt(vw, vh);
        assert.ok(l.halfSvgW <= width * l.artPx, `${vw}x${vh}: square pixels`);
        assert.ok(l.bargeLeft >= 0 && l.bargeRight <= vw, `${vw}x${vh}: no horizontal overflow`);
        assert.ok(l.deckRows * l.artPx > 0, `${vw}x${vh}: deck stays visible above console`);
        const uncovered = Math.min(l.speakerRight, l.leftAvatarLeft) - l.speakerLeft;
        assert.ok(uncovered >= l.speakerW / 2, `${vw}x${vh}: speaker visible beside avatar`);
    }

    // Short viewport (1280x600): hull bottom stays above .lr-notice (bottom: 10vh, ~37px tall).
    const short = layoutAt(1280, 600);
    const hullBelowStage = (cfg.rowsBelowDeck - short.deckRows) * short.artPx;
    const bargeBottomFromViewportBottom = 0.24 * 600 - hullBelowStage;
    const noticeTopFromViewportBottom = 0.10 * 600 + 37;
    assert.ok(bargeBottomFromViewportBottom >= noticeTopFromViewportBottom, '1280x600: hull clears .lr-notice');
});
