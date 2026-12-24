export interface SongOption {
    id: string;
    title: string;
    artist: string;
}

export function normalizeSearch(value: string): string {
    return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/['’‘]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// "&" and the word "and" are equivalent: compare with both spelled out, and with both removed.
const spellAnd = (value: string) => normalizeSearch(value.replace(/&/g, " and "));
const dropAnd = (value: string) => spellAnd(value).split(" ").filter(word => word !== "and").join(" ");

function rankSong(title: string, artist: string, query: string): number {
    if (!query) return 4;
    const haystack = `${title} ${artist}`;
    return title === query ? 0 : title.startsWith(query) ? 1
        : title.includes(query) ? 2 : query.split(" ").every(token => haystack.includes(token)) ? 3 : 4;
}

// Exact title, title prefix, then token matches. No network or fuzzy guessing.
export function searchSongs(songs: SongOption[], query: string, limit = 8): SongOption[] {
    const spelled = spellAnd(query);
    if (!spelled) return [];
    const dropped = dropAnd(query);
    return songs.map(song => {
        const rank = Math.min(
            rankSong(spellAnd(song.title), spellAnd(song.artist), spelled),
            rankSong(dropAnd(song.title), dropAnd(song.artist), dropped),
        );
        return { song, rank };
    }).filter(result => result.rank < 4)
        .sort((a, b) => a.rank - b.rank || a.song.title.localeCompare(b.song.title))
        .slice(0, limit).map(result => result.song);
}
