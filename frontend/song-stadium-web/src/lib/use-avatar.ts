import { useSyncExternalStore } from "react";
import { avatarCode, isAvatarCode, parseAvatar, randomAvatar } from "./avatar";

const STORAGE_KEY = "song-stadium:avatar";
const listeners = new Set<() => void>();
let current: string | null = null;

export function saveAvatar(code: string) {
    current = code;
    // Browsers that block storage still get an avatar for this visit.
    try { localStorage.setItem(STORAGE_KEY, code); } catch {}
    listeners.forEach(listener => listener());
}

function readAvatar(): string {
    if (current) return current;
    let stored: string | null = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch {}
    // Codes from the previous avatar art have fewer numbers and mean something else, so those players start over.
    current = avatarCode(isAvatarCode(stored) ? parseAvatar(stored) : randomAvatar());
    try { localStorage.setItem(STORAGE_KEY, current); } catch {}
    return current;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

/** This player's saved avatar code. New players start with a random one; null while server rendering. */
export function useAvatar(): string | null {
    return useSyncExternalStore(subscribe, readAvatar, () => null);
}
