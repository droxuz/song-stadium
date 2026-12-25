import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import GamePreview from "./GamePreview";

export default async function GamePreviewPage() {
    if (process.env.NODE_ENV !== "development") notFound();
    // The same catalog the backend serves, so the preview's search matches a real game.
    const catalog = JSON.parse(await readFile(join(process.cwd(), "../../backend/music/drake-songs.json"), "utf8"));
    return <GamePreview songs={catalog.songs} />;
}
