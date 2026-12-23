import assert from 'node:assert/strict';
import { test } from 'node:test';
import { songSuggestions } from '../src/song-catalog.ts';
import { normalizeSearch, searchSongs } from '../../frontend/song-stadium-web/src/lib/song-search.ts';

test('regression: "and" and "&" queries match in both directions including unspaced forms', () => {
    const first = query => searchSongs(songSuggestions, query)[0]?.title;
    for (const [query, title] of [
        ['search and rescue', 'Search & Rescue'],
        ['search & rescue', 'Search & Rescue'],
        ['search rescue', 'Search & Rescue'],
        ['search&rescue', 'Search & Rescue'],
        ['fire and desire', 'Fire & Desire'],
        ['now and forever', 'Now & Forever'],
        ['come & see me', 'Come and See Me'],
        ['come and see me', 'Come and See Me'],
        ['q a', 'Q&A'],
        ['q&a', 'Q&A'],
        ['q and a', 'Q&A'],
        ['you the 6', 'You & The 6'],
        ['you & the 6', 'You & The 6'],
        ['you and the 6', 'You & The 6'],
    ]) assert.equal(first(query), title, query);

    const searchAndRescue = searchSongs(songSuggestions, 'search and rescue');
    assert.deepEqual(searchSongs(songSuggestions, 'search&rescue'), searchAndRescue);
    assert.deepEqual(searchSongs(songSuggestions, 'SEARCH AND RESCUE'), searchAndRescue);
    assert.deepEqual(searchSongs(songSuggestions, 'search  and  rescue'), searchAndRescue);
    assert.deepEqual(searchSongs(songSuggestions, 'come & see me'), searchSongs(songSuggestions, 'come and see me'));
    assert.deepEqual(searchSongs(songSuggestions, 'q&a'), searchSongs(songSuggestions, 'q and a'));

    const passionAnd = searchSongs(songSuggestions, 'passionfruit and drake');
    const passionAmp = searchSongs(songSuggestions, 'passionfruit & drake');
    assert.deepEqual(passionAmp, passionAnd);
    assert.ok(passionAnd.some(song => song.title === 'Passionfruit'));

    for (const query of ['search a', 'search an', 'search and', 'search &', 'search and r', 'search & r']) {
        assert.ok(searchSongs(songSuggestions, query).some(song => song.title === 'Search & Rescue'), query);
    }
});

test('every catalog title and artist with "&" or standalone "and" matches symmetrically', () => {
    const joinedTitles = songSuggestions.filter(song => /&|\band\b/i.test(song.title));
    assert.ok(joinedTitles.length >= 9);
    for (const song of joinedTitles) {
        const withSymbol = song.title.replace(/\band\b/gi, '&');
        const withCompactSymbol = song.title.replace(/\s*(?:&|\band\b)\s*/gi, '&');
        const withWord = song.title.replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();
        const symbolResults = searchSongs(songSuggestions, withSymbol);
        const compactResults = searchSongs(songSuggestions, withCompactSymbol);
        const wordResults = searchSongs(songSuggestions, withWord);
        assert.deepEqual(symbolResults, wordResults, song.title);
        assert.deepEqual(compactResults, wordResults, song.title);
        assert.ok(wordResults.some(result => result.id === song.id), song.title);
    }

    const joinedArtists = [...new Set(
        songSuggestions.filter(song => /&|\band\b/i.test(song.artist)).map(song => song.artist),
    )];
    assert.ok(joinedArtists.length > 0);
    for (const artist of joinedArtists) {
        const withSymbol = artist.replace(/\band\b/gi, '&');
        const withWord = artist.replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();
        const symbolResults = searchSongs(songSuggestions, withSymbol);
        const wordResults = searchSongs(songSuggestions, withWord);
        assert.deepEqual(symbolResults, wordResults, artist);
        assert.ok(wordResults.length > 0 && wordResults.length <= 8, artist);
        const allWordResults = searchSongs(songSuggestions, withWord, songSuggestions.length);
        for (const song of songSuggestions.filter(item => item.artist === artist)) {
            assert.ok(allWordResults.some(result => result.id === song.id), `${artist} -> ${song.title}`);
        }
    }

    assert.deepEqual(
        searchSongs(songSuggestions, 'drake and 21 savage'),
        searchSongs(songSuggestions, 'drake & 21 savage'),
    );
});

test('lone "and" or "&" queries match symmetrically without matching unrelated songs as prefixes', () => {
    const loneAnd = searchSongs(songSuggestions, 'and');
    const loneAmp = searchSongs(songSuggestions, '&');
    assert.ok(loneAnd.length > 0 && loneAnd.length <= 8);
    assert.deepEqual(loneAmp, loneAnd);
    assert.deepEqual(searchSongs(songSuggestions, ' & '), loneAnd);
    for (const title of ['Passionfruit', "God's Plan", 'Hotline Bling']) {
        assert.ok(!loneAmp.some(song => song.title === title), title);
    }

    const fixture = [
        { id: 'alpha', title: 'Alpha', artist: 'Beta' },
        { id: 'amp', title: '&', artist: 'Test' },
        { id: 'and', title: 'And', artist: 'Test' },
    ];
    for (const query of ['and', '&', ' & ']) {
        const results = searchSongs(fixture, query);
        assert.deepEqual(results.map(song => song.id).sort(), ['amp', 'and'], query);
    }
    const doubleAnd = searchSongs(fixture, 'and and');
    const doubleAmp = searchSongs(fixture, '&&');
    assert.deepEqual(doubleAmp, doubleAnd);
    assert.ok(!doubleAmp.some(song => song.id === 'alpha'));
});

test('only standalone word "and" is equivalent to "&", not letters inside words', () => {
    assert.deepEqual(searchSongs([{ id: 'x', title: 'C & Y', artist: 'Test' }], 'candy'), []);
    assert.deepEqual(searchSongs([{ id: 'x', title: 'C and Y', artist: 'Test' }], 'candy'), []);
    assert.deepEqual(searchSongs([{ id: 'x', title: 'S & Y', artist: 'Test' }], 'sandy'), []);
    assert.deepEqual(searchSongs([{ id: 'x', title: 'Track', artist: 'S & Y' }], 'sandy'), []);

    // Queries whose tokens are all substrings of "candy"/"sandy" still match at rank 3 under
    // the preserved all-tokens substring rule, never as exact/prefix matches ahead of real matches.
    const candyVsDeluxe = [
        { id: 'candy', title: 'Candy', artist: 'Test' },
        { id: 'deluxe', title: 'C and Y Deluxe', artist: 'Test' },
    ];
    assert.deepEqual(searchSongs(candyVsDeluxe, 'c & y').map(song => song.id), ['deluxe', 'candy']);
    assert.deepEqual(searchSongs(candyVsDeluxe, 'c and y').map(song => song.id), ['deluxe', 'candy']);
    assert.deepEqual(searchSongs(candyVsDeluxe, 'candy').map(song => song.id), ['candy']);

    const sandyVsDeluxe = [
        { id: 'sandy', title: 'Sandy', artist: 'Test' },
        { id: 'deluxe', title: 'S & Y Deluxe', artist: 'Test' },
    ];
    assert.deepEqual(searchSongs(sandyVsDeluxe, 's & y').map(song => song.id), ['deluxe', 'sandy']);
    assert.deepEqual(searchSongs(sandyVsDeluxe, 's and y').map(song => song.id), ['deluxe', 'sandy']);
    assert.deepEqual(searchSongs(sandyVsDeluxe, 'sandy').map(song => song.id), ['sandy']);

    const artistSandy = [
        { id: 'sandy', title: 'Track', artist: 'Sandy' },
        { id: 'sy', title: 'Track', artist: 'S & Y' },
    ];
    assert.deepEqual(searchSongs(artistSandy, 'sandy').map(song => song.id), ['sandy']);
    assert.deepEqual(searchSongs(artistSandy, 's & y'), searchSongs(artistSandy, 's and y'));

    const cy = [{ id: 'x', title: 'C & Y', artist: 'Test' }];
    assert.deepEqual(searchSongs(cy, 'c&y'), cy);
    assert.deepEqual(searchSongs(cy, 'c and y'), cy);
});

test('preserves rank order, alphabetical tie-break, limits, blank handling, and SongOption shape', () => {
    const ranked = [
        { id: '1', title: 'Alpha & Beta', artist: 'Artist One' },
        { id: '2', title: 'Alpha and Beta Deluxe', artist: 'Artist Two' },
        { id: '3', title: 'My Alpha & Beta', artist: 'Artist Three' },
        { id: '4', title: 'Gamma', artist: 'Alpha & Beta' },
        { id: '5', title: 'Zeta', artist: 'Other' },
    ];
    for (const query of ['alpha and beta', 'alpha & beta', 'alpha beta']) {
        assert.deepEqual(searchSongs(ranked, query).map(song => song.id), ['1', '2', '3', '4'], query);
    }

    const ties = [
        { id: 'b', title: 'Zulu & One', artist: 'Test' },
        { id: 'a', title: 'Alpha and One', artist: 'Test' },
        { id: 'c', title: 'Middle & One', artist: 'Test' },
    ];
    assert.deepEqual(searchSongs(ties, 'one').map(song => song.id), ['a', 'c', 'b']);

    const many = Array.from({ length: 10 }, (_, index) => ({
        id: String(index),
        title: `Track ${index} & Beat`,
        artist: 'Artist & Co',
    }));
    const defaultResults = searchSongs(many, 'track and beat');
    assert.equal(defaultResults.length, 8);
    assert.equal(searchSongs(many, 'track & beat', 3).length, 3);
    assert.equal(searchSongs(many, 'track and beat', 0).length, 0);
    assert.deepEqual(defaultResults[0], many[0]);
    assert.deepEqual(Object.keys(defaultResults[0]).sort(), ['artist', 'id', 'title']);

    for (const blank of ['', '   ', '\t\n', '!?', '...', '---', "'"]) {
        assert.deepEqual(searchSongs(songSuggestions, blank), [], JSON.stringify(blank));
    }

    assert.equal(normalizeSearch('Search & Rescue'), 'search rescue');
});
