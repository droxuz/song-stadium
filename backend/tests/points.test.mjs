import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUES as SERVER_CLUES, TOTAL_ROUNDS as SERVER_ROUNDS, createGameState, submitGuess } from '../src/game.ts';
import { CLUES, MAX_MATCH_POINTS, pointsNow, TOTAL_ROUNDS } from '../../frontend/song-stadium-web/src/lib/points.ts';

test('the points shown on the Guess button are what the server pays', t => {
    assert.deepEqual(CLUES, SERVER_CLUES);
    assert.equal(TOTAL_ROUNDS, SERVER_ROUNDS);
    t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
    for (let clue = 0; clue < CLUES.length; clue++) {
        for (const elapsed of [0, 1, 15_000, 59_999]) {
            const game = createGameState('room', ['you', 'rival'], 'song', 60_000);
            game.players.you.clueIndex = clue;
            t.mock.timers.setTime(game.roundStartedAt + elapsed);
            const { score } = submitGuess(game, 'you', 'song', 1);
            assert.equal(pointsNow(clue, game.roundStartedAt, game.roundEndsAt, Date.now()), score, `clue ${clue + 1} after ${elapsed}ms`);
        }
    }
    assert.equal(MAX_MATCH_POINTS, pointsNow(0, 0, 60_000, 0) * SERVER_ROUNDS, 'a perfect match fills the score bar');
});
