"use client";

import { memo, useLayoutEffect, useRef } from "react";
import { getAvatarBitmap, parseAvatar, SPRITE_SIZE, withMood, type Mood } from "@/lib/avatar";

// [x, y, width, height]
const CROPS = {
    full: [0, 0, SPRITE_SIZE, SPRITE_SIZE],
    head: [8, 0, 48, 48],
    face: [14, 13, 32, 32],
    eyes: [15, 17, 28, 16],
    mouth: [15, 26, 28, 18],
    top: [0, 40, 64, 24],
};

/** One canvas pixel per avatar pixel, scaled up by CSS. Decorative: label the control or player it belongs to instead. */
export const AvatarSprite = memo(function AvatarSprite({ code, mood, crop = "full", silhouette = false }: {
    code: string;
    mood?: Mood;
    crop?: keyof typeof CROPS;
    /** Fills the whole shape with the panel colour. */
    silhouette?: boolean;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [left, top, width, height] = CROPS[crop];

    // Before the browser paints, so a new look never flashes blank.
    useLayoutEffect(() => {
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        const avatar = parseAvatar(code);
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(getAvatarBitmap(mood ? withMood(avatar, mood) : avatar), -left, -top);
        if (!silhouette) return;
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = getComputedStyle(canvas).getPropertyValue("--lr-board");
        ctx.fillRect(0, 0, width, height);
    }, [code, mood, silhouette, left, top, width, height]);

    return <canvas ref={canvasRef} className="lr-avatar" width={width} height={height} aria-hidden="true" />;
});
