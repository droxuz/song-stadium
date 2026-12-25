import { memo } from "react";
import { AVATAR_HEIGHT, AVATAR_WIDTH, drawAvatar, parseAvatar, type Mood } from "@/lib/avatar";

const CROPS = {
    full: `0 0 ${AVATAR_WIDTH} ${AVATAR_HEIGHT}`,
    head: "0 0 24 21",
    top: "3 18 18 13",
};

/** Decorative: label the control or player it belongs to instead. */
export const AvatarSprite = memo(function AvatarSprite({ code, mood, crop = "full" }: {
    code: string;
    mood?: Mood;
    crop?: keyof typeof CROPS;
}) {
    return <svg className="lr-avatar" viewBox={CROPS[crop]} shapeRendering="crispEdges" aria-hidden="true">
        {drawAvatar(parseAvatar(code), mood).map(run =>
            <rect key={`${run.x}:${run.y}`} x={run.x} y={run.y} width={run.width} height="1" fill={run.fill} />)}
    </svg>;
});
