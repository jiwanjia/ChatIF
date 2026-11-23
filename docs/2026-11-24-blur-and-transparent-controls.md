按月月七条纠正让 Background blur 控制全部卡片与主屏背景，清除透明模式多余边线和图标外框，放大附件入口并支持点外收起，隐藏滚动条，撤下 iMessage 选项，补双方头像开关并修复气泡 Opacity，玻璃模式各页 Home 顶栏完全透明；仅源码预览不打包。

## Scope

- Existing blur slider is the global card/background blur value, including Settings You / Your companion / API connections and home. Apply to all real card/module surfaces; native page empty regions stay clear in shared mode.
- Transparent mode: no added horizontal separators or glass outlines across composer/status/attachment regions; chat top-right actions remain bare SVGs; each app's Home header is fully clear with no blur, tint, border or shadow.
- Files/Saved/Photo entry tiles match home app-icon size (--app-size), retain a compact row, remove its close x, close by tapping outside. Preserve Saved selection sheet and file-picker lifecycle.
- Hide scrollbars globally, including the embedded PlayTogether document, preserving scrolling/touch/keyboard behavior.
- Remove iMessage selection/implementation for this delivery. Saved legacy imessage preference renders the default bubble shape without deleting conversations or data; revisit in a future task.
- Add Show avatars immediately below Companion bubbles, controlling both speakers in Normal/Chatty and preview. Opacity controls bubble fill in all modes, including shared glass; avoid global fill overriding it. Keep bubble-off switches effective.
- Reuse existing files; update relevant tests, README, this plan and short HOME DEVLOG. Local main has no remote; unrelated untracked docs/chatdiscribtion.txt stays untouched. Verify UI 390/320 with existing CLI RPphone-IF, targeted interaction tests, no real API/dependencies/APK; exact local commit.

## Evidence

- Previous commit 0682865 is complete history, not the scope for this correction. Inspection confirms shared CSS forcibly replaces bubble opacity with 0.05, adds blur and borders to page headers/action buttons, and removes home blur; those rules must be corrected.

## Added scope from 月月

- Preserve the original green forest cards in Phone and Messages even in shared glass. Each card is a keyboard-accessible click-to-change photo control, with separate device-local photos and the original forest as fallback. Reuse appearance photo validation/compression; do not change the home cover photos.

## Result and verification

## Follow-up scope: visible Messages / Phone blur

- Yueyue reports two pale slabs in Messages; use a green forest default for its top photo card and make every conversation row follow Background blur. Phone must behave the same way.
- Contacts directory rows are the explicit exception: fully transparent like the page background, no blur, shadow or left/right outlines; keep only horizontal separators. Contact profile/detail cards remain outside this exception.
- Keep custom app photos and their separate local persistence. Use the existing credited forest photo in both editions; include that exact public photo in General's future asset staging without building an APK or exposing personal portraits.
- Correct the open phone's filter boundary and disable the parent blur inside apps, so child card filters can sample the room. Clear the Messages/Phone page backgrounds and keep their rows translucent in both shared and ordinary mode. Keep shared headers clear and bubble opacity unchanged.
- Touch appearance.js, messages.css, calls.css, home-layout.css, shared-glass.css and the existing Android asset include; append source documentation and validation here. Verify actual 0/40px visual changes, both app covers, 390/320 layouts, Settings/shared cards and reload/custom-photo preservation with the existing RPphone-IF CLI. No real API, install, version bump or APK. Preserve unrelated docs/chatdiscribtion.txt; exact local main commit (no remote).

### Earlier verification (does not establish visible background sampling)

Completed source preview. Background blur applies to home and card controls, including the three Settings cards. Shared mode no longer tints/blurs Home headers, chat header, composer/status or attachment layout. Chat top-right actions are bare SVGs; the attachment row uses --app-size, has no x and closes on outside pointerdown. Native and embedded PlayTogether scrollbars are hidden without overflow changes.

Show avatars controls both speakers in Normal/Chatty and preview. Legacy imessage loads as default without rewriting old preferences on read; its selector and tail CSS are removed. Bubble fill, blur and material highlights respond to Opacity, including zero. Separate bubble-off switches remain effective.

Phone and Messages photo cards retain their original backgrounds and expose accessible native file pickers. Each photo is validated/compressed using existing appearance handling, stored separately in appCovers, and restored after reload. Personal forest remains the default; General uses its existing public asset fallback to preserve package asset boundaries. Home cover photos and conversations are separate.

- 31 related Node tests passed: ui-personalization, ui-feedback, user-feedback, message-actions and sticker-sharing. Added assertions for avatar defaults/isolation and legacy-shape fallback without storage mutation.
- Existing CLI RPphone-IF, isolated origin if-glass-1124.localhost:4181: 29 main checks, 11 follow-up checks (eight Home headers, zero-opacity decorations, real bubble opacity, Normal avatars), bubble-off regression, embedded scrollbar = 42 checks. Also clicked the actual Phone card chooser and uploaded through CLI successfully.
- Inspected 390/320 screenshots of chat, attachments, fixed Appearance preview and Phone forest; screenshots in ignored .tmp/blur-* and .tmp/forest-*. No page errors. Syntax/diff whitespace checks passed.
- No dependency/system change, APK/version change or real-provider calls. Android WebView/photo-picker behavior remains for device testing. Original unrelated docs/chatdiscribtion.txt preserved; local main has no remote.

### Follow-up result

- Messages/Phone now have transparent page backgrounds and translucent per-row glass in ordinary and shared modes. Both editions default to the existing credited green forest; fixed dark gradients no longer turn pale with shared light ink, and Messages no longer overlays the rose/public photo. Existing custom photos still take priority.
- Open phone filter is none, and open apps disable the parent backdrop filter. Contacts rows were removed from both shared-glass selector lists, restoring their transparent base appearance with only the horizontal divider.
- Existing RPphone-IF CLI, isolated origin if-row-blur.localhost:4181: 33 checks passed for both modes, 0/40px rows, default covers, clear parent, Contacts separators, Settings cards, home blur, 390/320 widths and custom Messages photo reload/Phone independence. Screenshots inspected for Messages/Phone at 390 and Contacts at 320. Pixel comparisons of matching row crops showed mean channel changes 6.78/7.60 (Messages ordinary/shared) and 9.71/10.46 (Phone), confirming visible rendering changes rather than CSS values alone.
- 13 existing ui-feedback/ui-personalization Node tests, appearance syntax and diff whitespace checks passed. General future staging now includes only the additional credited forest file; no APK built, no version increment, no real API. Device WebView still awaits testing.
