import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { songSuggestions } from '../src/song-catalog.ts';
import { searchSongs } from '../../frontend/song-stadium-web/src/lib/song-search.ts';

test('public catalog includes every playable title with its actual scoring ID, without audio paths', async () => {
    const playable = JSON.parse(await readFile(new URL('../music/music-stub.json', import.meta.url), 'utf8'));
    assert.ok(songSuggestions.length >= 300);
    assert.equal(new Set(songSuggestions.map(song => song.id)).size, songSuggestions.length);
    for (const song of playable) {
        const suggestion = songSuggestions.find(item => item.title === song['song-name']);
        assert.equal(suggestion?.id, String(song['song-id']));
    }
    for (const song of songSuggestions) assert.deepEqual(Object.keys(song).sort(), ['artist', 'id', 'title']);
});

test('lexical search finds titles with case, punctuation, spaces, and artist tokens', () => {
    assert.equal(searchSongs(songSuggestions, 'PASSION')[0].id, '1');
    assert.equal(searchSongs(songSuggestions, 'plot twist')[0].id, '2');
    assert.equal(searchSongs(songSuggestions, 'gods plan')[0].title, "God's Plan");
    assert.ok(searchSongs(songSuggestions, 'drake passion').some(song => song.id === '1'));
    assert.ok(searchSongs(songSuggestions, '100 catch').some(song => song.title.includes('Catch Up')));
    assert.deepEqual(searchSongs(songSuggestions, '  '), []);
    assert.deepEqual(searchSongs(songSuggestions, 'no such song xyz'), []);
    assert.equal(searchSongs(songSuggestions, 'passionfruit')[0].title, 'Passionfruit');
});

test('search reaches every song in drake-songs.json and never cuts matches short', async () => {
    const { songs } = JSON.parse(await readFile(new URL('../music/drake-songs.json', import.meta.url), 'utf8'));
    const same = title => title.toLowerCase().replace(/['’‘]/g, '');
    const missing = songs.filter(({ title }) =>
        !searchSongs(songSuggestions, title).some(found => same(found.title) === same(title)));
    assert.deepEqual(missing, []);
    const byDrake = songSuggestions.filter(song => /drake/i.test(`${song.title} ${song.artist}`));
    assert.equal(searchSongs(songSuggestions, 'drake').length, byDrake.length);
});

test('"and" and "&" are interchangeable without losing existing searches', () => {
    const first = query => searchSongs(songSuggestions, query)[0]?.title;
    for (const [query, title] of [
        ['search and rescue', 'Search & Rescue'], ['search & rescue', 'Search & Rescue'],
        ['search rescue', 'Search & Rescue'], ['search&rescue', 'Search & Rescue'],
        ['fire and desire', 'Fire & Desire'], ['now and forever', 'Now & Forever'],
        ['come & see me', 'Come and See Me'], ['come and see me', 'Come and See Me'],
        ['q a', 'Q&A'], ['q&a', 'Q&A'], ['q and a', 'Q&A'], ['you the 6', 'You & The 6'],
    ]) assert.equal(first(query), title, query);

    const joined = songSuggestions.filter(song => /&|\band\b/i.test(song.title));
    assert.ok(joined.length > 0);
    for (const song of joined) {
        const withSymbol = searchSongs(songSuggestions, song.title.replace(/\band\b/gi, '&'));
        const withWord = searchSongs(songSuggestions, song.title.replace(/&/g, ' and '));
        assert.deepEqual(withSymbol, withWord, song.title);
        assert.ok(withWord.some(result => result.id === song.id), song.title);
    }

    for (const query of ['passionfruit & drake', 'passionfruit and drake']) {
        assert.ok(searchSongs(songSuggestions, query).some(song => song.title === 'Passionfruit'), query);
    }
    for (const query of ['search a', 'search an', 'search and', 'search and r']) {
        assert.ok(searchSongs(songSuggestions, query).some(song => song.title === 'Search & Rescue'), query);
    }
    for (const query of ['SEARCH AND RESCUE', 'search  and  rescue']) {
        assert.deepEqual(searchSongs(songSuggestions, query), searchSongs(songSuggestions, 'search and rescue'));
    }

    const lone = searchSongs(songSuggestions, 'and');
    assert.ok(lone.length > 0);
    assert.deepEqual(searchSongs(songSuggestions, '&'), lone);
    assert.deepEqual(searchSongs(songSuggestions, '!?'), []);

    assert.deepEqual(searchSongs([{ id: 'x', title: 'C & Y', artist: 'Test' }], 'candy'), []);
    const duo = [{ id: 'y', title: 'Song', artist: 'Drake & 21 Savage' }];
    assert.deepEqual(searchSongs(duo, 'drake and 21 savage'), duo);
});
