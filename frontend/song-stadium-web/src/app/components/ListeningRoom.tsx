import Link from "next/link";
import type { ReactNode } from "react";
import { PixelSkyline } from "./PixelSkyline";
import "./listening-room.css";

/** Page shell: the full-screen Toronto skyline sits behind the nav and content on every page. */
export function ListeningRoom({ children, inGame = false }: {
    children: ReactNode;
    /** Compact layout so the whole match fits on one screen over the skyline. */
    inGame?: boolean;
}) {
    return <div className={inGame ? "listening-room lr-in-game" : "listening-room"}>
        <PixelSkyline />
        <header className="lr-nav">
            <Link href="/" className="lr-wordmark" aria-label="The 6ix Sense home">
                The 6ix Sense<span>.</span>
            </Link>
        </header>
        <main className="lr-main">{children}</main>
    </div>;
}

