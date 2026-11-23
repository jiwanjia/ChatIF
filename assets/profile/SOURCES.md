# Companion-card imagery

Downloaded 2026-10-21 for the local IF frontend prototype. Both photos are saved locally; the page does not contact Unsplash at runtime.

- rose-light.jpg: Johanne Pold Jacobsen, pink roses in tilt-shift focus. Photo page: https://unsplash.com/photos/pink-roses-in-tilt-shift-lens-cNCmeGrpmoY . Image source: https://images.unsplash.com/photo-1598453055371-0f5e37113bea?auto=format&fit=crop&w=900&q=85 .
- forest-mist.jpg: Dave Hoefler, misty forest (Where It Lurks). Photo page: https://unsplash.com/photos/vW1TR9cBcSg . Image source: https://images.unsplash.com/photo-1567699631772-21be4f5ef2ce?auto=format&fit=crop&w=900&q=85 .

The rose and forest images form the card's two-part cover; CSS applies a muted color treatment and a soft seam.

## Private portrait reference

Android correction: avatar-yueyue.png and avatar-yan.png are 192px browser renderings of those same two CSS selections, now used on the home card, Messages and Phone. These selected personal-prototype portraits are bundled for Yueyue's requested APK avatar fix; the complete reference sheet remains private and excluded. The paragraph below describes the earlier browser-only implementation.

The user explicitly chose the front-facing girl and boy in row two of D:/together-game-mcp/assets/IMAGES/weddingsuit.jpg. One byte-identical copy is stored only at .local/profile-reference.jpg, ignored by Git. The portrait circles select regions with CSS background-size/background-position; no source-image edit or AI regeneration was performed. The reference sheet and the user's four example screenshots are not uploaded or committed. These are temporary personal-prototype avatars, not IF-created artwork.

## Public edition defaults (2026-11-21)

`public-cover.jpg` is a byte-identical copy of the single image Yueyue supplied for the general edition (`image-1.jpg`, attachment 6b05a19e-1790-494e-a319-b90d921e1ef5). It is used as the public background, single cover and sample photo. The two `default-*.svg` files are neutral code-native profile glyphs. Personal portraits/cover files above remain in source for the personal APK and are excluded from the general APK. Personal PlayTogether cutouts are excluded there too; public room interactions use the neutral glyphs.

2026-11-24 correction: the credited Unsplash `forest-mist.jpg` above is now a shared asset for the Messages and Phone default photo cards, including General asset staging. Personal portraits and the rose cover remain excluded from General; the home cover and album defaults are unchanged.
