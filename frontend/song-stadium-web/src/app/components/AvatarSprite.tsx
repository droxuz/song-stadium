import { memo } from "react";
import { AVATAR_HEIGHT, AVATAR_WIDTH, drawAvatar, parseAvatar, type Mood } from "@/lib/avatar";

const CROPS = {
    full: `0 0 ${AVATAR_WIDTH} ${AVATAR_HEIGHT}`,
    head: "2 0 44 39",
    top: "0 34 48 30",
};

/** Decorative: label the control or player it belongs to instead. */
export const AvatarSprite = memo(function AvatarSprite({ code, mood, crop = "full" }: {
    code: string;
    mood?: Mood;
    crop?: keyof typeof CROPS;
}) {
    // One path per colour: an element per run would be over a thousand for each avatar.
    const paths = new Map<string, string>();
    for (const { x, y, width, fill } of drawAvatar(parseAvatar(code), mood)) {
        paths.set(fill, `${paths.get(fill) ?? ""}M${x} ${y}h${width}v1h-${width}z`);
    }
    return <svg className="lr-avatar" viewBox={CROPS[crop]} shapeRendering="crispEdges" aria-hidden="true">
        {[...paths].map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}
    </svg>;
});
