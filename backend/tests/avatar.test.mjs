import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    AVATAR_HEIGHT, AVATAR_PARTS, AVATAR_WIDTH, avatarCode, drawAvatar, parseAvatar, randomAvatar,
} from '../../frontend/song-stadium-web/src/lib/avatar.ts';

test('avatar codes round-trip, and missing or out-of-range parts fall back to the first option', () => {
    assert.equal(avatarCode(parseAvatar('5-6-7-4-5-3-6')), '5-6-7-4-5-3-6');
    assert.equal(avatarCode(parseAvatar('1-99-2--1-1.5-x-3')), '1-0-2-0-1-0-0');
    for (const invalid of [undefined, null, 7, {}, '', 'length']) {
        assert.equal(avatarCode(parseAvatar(invalid)), '0-0-0-0-0-0-0');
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
