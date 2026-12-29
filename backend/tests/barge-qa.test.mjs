import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const componentsDir = new URL('../../frontend/song-stadium-web/src/app/components/', import.meta.url);
const [
    listeningCss,
    skylineCss,
    globalsCss,
    previewCss,
    bargeTsx,
    djBoothTsx,
    stageTsx,
    gameRoomTsx,
    previewConnTs,
] = await Promise.all([
    readFile(new URL('listening-room.css', componentsDir), 'utf8'),
    readFile(new URL('pixel-skyline.css', componentsDir), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/globals.css', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/dev/game/preview.css', import.meta.url), 'utf8'),
    readFile(new URL('Barge.tsx', componentsDir), 'utf8'),
    readFile(new URL('DjBooth.tsx', componentsDir), 'utf8'),
    readFile(new URL('Stage.tsx', componentsDir), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/game/[roomId]/GameRoom.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../frontend/song-stadium-web/src/app/dev/game/preview-connection.ts', import.meta.url), 'utf8'),
]);

function stripComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function cssRules(css) {
    return [...stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
        selector: selector.trim(),
        body: body.trim(),
    }));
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

test('no stylesheet defines lr-bob, .lr-stage::after, or motion on barge, DJ booths, or stage sides', () => {
    const sheets = {
        'listening-room.css': listeningCss,
        'pixel-skyline.css': skylineCss,
        'globals.css': globalsCss,
        'preview.css': previewCss,
    };

    for (const [name, raw] of Object.entries(sheets)) {
        const clean = stripComments(raw);
        assert.doesNotMatch(clean, /\blr-bob\b/, `${name} must not reference lr-bob`);
        assert.doesNotMatch(clean, /\.lr-stage::after\b/, `${name} must not define .lr-stage::after`);

        for (const rule of cssRules(clean)) {
            if (!/\.(lr-barge|lr-stage-side|lr-dj-booth)(?![\w-])/.test(rule.selector)) continue;
            assert.doesNotMatch(rule.body, /\banimation(-[a-z-]+)?\s*:/, `${name}: ${rule.selector} must not animate`);
            assert.doesNotMatch(rule.body, /\btransition(-[a-z-]+)?\s*:/, `${name}: ${rule.selector} must not transition`);
            if (/\btransform\s*:/.test(rule.body)) {
                assert.equal(rule.selector, '.lr-barge > svg:last-child', `${name}: unexpected transform on ${rule.selector}`);
                assert.match(rule.body, /\btransform:\s*scaleX\(-1\)\s*;/, 'right half keeps static horizontal mirror');
            }
        }
    }

    assert.match(
        stripComments(listeningCss),
        /\.lr-barge\s*>\s*svg:last-child\s*\{[^}]*transform:\s*scaleX\(-1\);/,
        'right barge half keeps static scaleX(-1) mirror',
    );
});

test('ripple translates horizontally without moving the hull, and the booth markup has no motion', () => {
    const cleanCss = stripComments(listeningCss);
    const ripple = Number(bargeTsx.match(/const RIPPLE = (\d+);/)?.[1]);
    assert.ok(Number.isInteger(ripple) && ripple > 0, 'RIPPLE constant defined');

    const rippleBody = blockBody(cleanCss, /@keyframes\s+lr-ripple\s*\{/);
    assert.ok(rippleBody, 'lr-ripple keyframes exist');
    const rippleDecls = [...rippleBody.matchAll(/([a-z-]+)\s*:\s*([^;}]+)/gi)].map(([, prop, value]) => [
        prop.toLowerCase(),
        value.trim(),
    ]);
    assert.deepEqual(rippleDecls, [['transform', `translateX(-${ripple}px)`]], 'lr-ripple only shifts horizontally by RIPPLE');

    assert.match(bargeTsx, /<Rects rects=\{HULL\} \/>\s*<g className="lr-ripples"><Rects rects=\{RIPPLES\} \/><\/g>\s*<\/svg>/);
    for (const source of [bargeTsx, djBoothTsx]) {
        assert.doesNotMatch(source, /<animate(Transform|Motion)?\b|\btransform=|\bstyle=/i);
    }
});

test('stacking contexts keep players in front of the barge and the song dropdown above players', () => {
    const rules = cssRules(listeningCss);
    const findRule = selector => rules.find(rule => rule.selector === selector)?.body ?? '';

    const stage = findRule('.lr-stage');
    assert.match(stage, /\bposition:\s*relative\s*;/);
    assert.match(stage, /\bz-index:\s*1\s*;/);

    const barge = findRule('.lr-barge');
    assert.match(barge, /\bposition:\s*absolute\s*;/);
    assert.match(barge, /\bz-index:\s*-1\s*;/);

    const side = findRule('.lr-stage-side');
    assert.ok(side, '.lr-stage-side rule exists');
    assert.doesNotMatch(side, /\b(z-index|transform|opacity|filter|isolation|will-change|animation|contain|backdrop-filter)\s*:/);

    // Positioned, later in the DOM and without a z-index: over the avatar, under the shout and the centre panel.
    const booth = findRule('.lr-dj-booth');
    assert.match(booth, /\bposition:\s*absolute\s*;/);
    assert.match(booth, /\bpointer-events:\s*none\s*;/);
    assert.doesNotMatch(booth, /\bz-index\s*:/);
    assert.doesNotMatch(findRule('.lr-stage-avatar'), /\bz-index\s*:/);
    assert.match(findRule('.lr-shout'), /\bz-index:\s*2\s*;/);
    assert.match(stageTsx, /<div className="lr-stage-avatar">\{code && <AvatarSprite [^>]*\/>\}<\/div>\s*<DjBooth \/>/);

    const centre = findRule('.lr-stage-centre');
    assert.match(centre, /\bposition:\s*relative\s*;/);
    assert.match(centre, /\bz-index:\s*2\s*;/);

    const dropdown = findRule('.lr-song-options');
    assert.match(dropdown, /\bposition:\s*absolute\s*;/);
    const dropdownZ = Number(dropdown.match(/\bz-index:\s*(\d+)\s*;/)?.[1]);
    assert.ok(dropdownZ > 0, '.lr-song-options has positive z-index inside .lr-stage-centre');

    // Only `me` precedes `.lr-stage-centre` in DOM order, so only `me` may carry a z-index: 2 shout.
    assert.match(stageTsx, /<Barge \/>\s*<div className="lr-stage-side">\{me\}<\/div>\s*<div className="lr-stage-centre">\{children\}<\/div>\s*<div className="lr-stage-side">\{opponent\}<\/div>/);
    const opponentProp = gameRoomTsx.match(/opponent=\{<StagePlayer\b[\s\S]*?\/>\}/)?.[0] ?? '';
    assert.ok(opponentProp, 'GameRoom renders opponent StagePlayer');
    assert.doesNotMatch(opponentProp, /\bshout=/, 'opponent does not receive shout (would paint over .lr-stage-centre)');
});

test('reduced motion and narrow viewport keep barge, DJ booths, and players visible without animation', () => {
    const cleanCss = stripComments(listeningCss);

    const reduced = blockBody(cleanCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{/);
    assert.ok(reduced, 'prefers-reduced-motion block exists');
    assert.match(reduced, /\.listening-room \*[\s\S]*animation:\s*none !important;/);
    assert.doesNotMatch(reduced, /\b(display:\s*none|visibility:\s*hidden|opacity:\s*0)\b/);

    const narrow = blockBody(cleanCss, /@media\s*\(max-width:\s*860px\)\s*\{/);
    assert.ok(narrow, 'max-width: 860px block exists');
    const narrowBarge = cssRules(narrow).find(rule => rule.selector === '.lr-barge')?.body ?? '';
    assert.ok(narrowBarge, 'narrow .lr-barge rule exists');
    assert.doesNotMatch(narrowBarge, /\b(display:\s*none|visibility:\s*hidden|opacity:\s*0|animation|transition)\b/);
    const narrowDeckRows = Number(narrowBarge.match(/--lr-deck-rows:\s*(\d+)\s*;/)?.[1]);
    assert.ok(narrowDeckRows > 0, 'narrow deck strip remains visible');
    assert.doesNotMatch(narrow, /\.lr-dj-booth\b/, 'the booth follows the avatar width instead of a narrow override');
});

test('all preview scenes are declared and GameRoom renders Stage for both error and active views', () => {
    const sceneUnion = previewConnTs.match(/export type PreviewScene = ([^;]+);/)?.[1] ?? '';
    for (const scene of ['countdown', 'playing', 'waiting', 'reveal', 'finished', 'opponent-left', 'disconnected', 'error']) {
        assert.match(sceneUnion, new RegExp(`"${scene}"`), `PreviewScene includes ${scene}`);
    }
    assert.match(gameRoomTsx, /\{error && <Stage\b/);
    assert.match(gameRoomTsx, /\{game && <Stage\b/);
});
