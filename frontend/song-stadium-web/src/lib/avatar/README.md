# Avatar system

Every player avatar is 64x64 art pixels, stacked from independent layers. An avatar is saved, and sent to the other player, as a short code: 20 option numbers joined by dashes.

- `use-avatar.ts` keeps this player's code in local storage.
- `AvatarSprite.tsx` draws a code. `AvatarEditor.tsx` changes one.
- `parseAvatar(code)` always returns a valid avatar, whatever it is given.

Codes are positions in the option lists, so add new options at the end of a list. If you add a field to `AvatarConfig`, also change the count in `readAvatar` in `backend/src/queue.ts`; codes saved before that are replaced with a new random avatar.

| File | Job |
|---|---|
| `config.ts` | The avatar settings, allowed values, and the avatar code |
| `assets.ts` | Names of every part in the library |
| `atlas.data.ts` | Sprites, generated from the atlas PNG |
| `atlas.ts` | Decodes each sprite once and shares it |
| `palettes.ts` | Skin, hair, clothing, eye and accessory colours |
| `anchors.ts` | Where facial features sit on each face shape |
| `layers.ts` | Drawing order, and which sprites a config uses |
| `compose.ts` | Stacks layers into pixels. No canvas, so it also runs on a server |
| `renderer.ts` | Cached canvas for each avatar |
| `state.ts` | Face presets, win and lose expressions, shuffle |

## Drawing order

Torso, back hair, clothing, neck, collar, head, ears, freckles, facial hair, brows, eyes, nose, mouth, earrings, front hair, glasses, headwear.

Two layers were added to the original list. **Collar** is the part of a garment that folds over the lower neck. **Earrings** go below front hair, so long hair can cover them.

## Editing or adding sprites

1. Open `public/avatar/avatar-atlas.png` in Aseprite and stay in Indexed colour mode. The colours are placeholders; what matters is the palette index, and `avatar-atlas.json` names each one.
2. Draw in a free 64x64 cell, on the same head position as the other sprites.
3. Add the cell to `sprites` in `avatar-atlas.json` and the name to the end of its list in `assets.ts`. Clothing needs one cell per body. Hair can have a `hairBack` and a `hairFront` cell.
4. Run `node scripts/build-avatar-atlas.mjs`.
5. In `backend`, run `npm test`.
