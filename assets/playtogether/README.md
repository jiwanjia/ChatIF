# IF offline home

This is a scoped embedded edition of the existing `D:/together-game-mcp` living room and bedroom, imported on 2026-10-25. No new game engine or backend is introduced. The source project is unchanged.

`index.html` extracts only the two existing room sections. `if-navigation.js` restricts navigation to these rooms; `if-home.css` fits the original scene into IF's App viewport. Leaving the App removes the iframe and releases its scene and listeners. It makes no room-server, chat or model requests.

Seven existing living-room JavaScript modules, three stylesheets and seven referenced images are copied from the source. IF changes are limited to an independent `if-playtogether-living-room-v1` position-storage key and English system-control text. Geometry, movement, collision, seating, consent and speech behavior are preserved. Source and local hashes are in `source-manifest.json`.

The living room includes Yueyue, Yan and Yu, floor/arrow-key walking, sofa seats and original interaction menus. The bedroom retains the original static rose room and cuddle scene. Wedding, park, claw machine, swing, remote-room adapters and Windows Chat are not included. Original PlayTogether saves are not read or migrated.

To refresh this edition, compare the manifest against the source and retain the IF storage/text and embedding adaptations. Do not replace it with the public-room adapter or an authenticated live HOME route.
