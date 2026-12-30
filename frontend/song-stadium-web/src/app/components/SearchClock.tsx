"use client";

import { useEffect, useState } from "react";

/** Counts up from 0:00 for as long as it is on screen. */
export function SearchClock() {
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        const clock = setInterval(() => setSeconds(value => value + 1), 1000);
        return () => clearInterval(clock);
    }, []);
    return <time className="lr-search-clock">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</time>;
}
