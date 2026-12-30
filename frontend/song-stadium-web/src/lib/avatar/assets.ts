/** The asset library. Every id here has a matching sprite in the atlas; "none" means the layer is empty.
 * Saved avatars store positions in these lists, so add new ids at the end. */
export const ASSETS = {
    body: ["feminine", "masculine"],
    faceShape: ["oval", "round", "heart", "square", "broad"],
    eyes: ["round", "almond", "sharp", "relaxed", "bright", "deep", "closed", "happy"],
    brows: ["soft", "tapered", "arched", "straight", "light", "full", "thick", "worried"],
    nose: ["button", "soft", "pointed", "straight", "broad"],
    mouth: ["smile", "gentle", "smirk", "neutral", "calm", "grin", "singing", "frown"],
    facialHair: ["none", "stubble", "goatee", "beard"],
    hair: ["none", "short", "medium", "long", "curly", "wavy", "straight", "ponytail", "braided", "bob", "undercut", "coils", "slick"],
    clothing: ["none", "tee", "sweater", "hoodie", "jacket", "shirt", "flannel", "hoodedJacket", "vest"],
    glasses: ["none", "round", "square"],
    earrings: ["none", "hoops", "studs"],
    headwear: ["none", "beanie", "headband"],
} as const;

export type AssetSlot = keyof typeof ASSETS;
export type AssetId<S extends AssetSlot> = (typeof ASSETS)[S][number];
