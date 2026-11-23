按月月六条反馈新增全页面共用背景与液态玻璃开关，修正 iMessage 气泡和名字显隐，并压缩附件栏、调整衣服图标、固定 Appearance 标题与预览；仅源码预览，不打包。

## Authorized scope

1. Settings → Home screen: add Shared background & glass directly below Floating frame. Persist locally. When enabled, all native IF pages share the existing home room/photo background; page-sized opaque layers and full-page blur are removed so empty areas reveal the original image. Existing UI modules receive one consistent translucent liquid-glass treatment, using the home blur setting. Preserve images, avatars, app icons, album/game content, controls and readability. Disable restores the previous per-page presentation and conversation preferences.
   Readability detail found during visual QA: shared custom backgrounds retain original image color instead of the room's nighttime dimming; sample the local image to choose light/dark ink without adding a new user setting. Hide underlying conversation content while its transparent Appearance page is open.
2. Match IFCHATS3: full pill-shaped iMessage body, smoothly curved outward tail at the lower speaker-facing corner. Apply the same geometry to the live preview; preserve default shape and bubble-off behavior.
3. Add Show names to each conversation Appearance, including private/user/group names above their text and matching preview. Purely visual; do not change stored messages or model context.
4. Saved uses the same heart SVG as the message footer. Keep attachment row in its corrected location; remove excessive top/bottom/close-row space.
5. Shorten/widen the clothing SVG body and bring the two right header actions closer.
6. Keep Appearance heading and preview fixed at the top; only settings scroll. Group speaking-order controls remain the first setting section below that fixed preview.

## Files and verification

- Touch existing appearance/messages/attachments/chat-appearance modules; add one scoped shared-glass stylesheet if needed to keep global override responsibility separate. Update index loading, relevant existing tests and README; append one HOME DEVLOG result. No unrelated txt or existing user changes.
- Starting tree: local main, no remote; only unrelated untracked docs/chatdiscribtion.txt. Prior task is completed in commit 5527934 and its plan is historical.
- Reuse CLI RPphone-IF and existing preview server. Inspect references and existing styles; test at 390/320 and visually inspect representative pages, both switch states, name toggles, pill/tail geometry, preview scroll position and compact row. Mock data only; no paid API calls, dependencies or APK.
- Commit exact changes locally, preserve the unrelated txt, update Memo outcome with original content retained. HOME navigation/production responsibilities remain unchanged.

## Progress

- References IFCHATS3/4 reread; implementation pending.

## Delivered source and evidence

- Six requested changes implemented. `shared-glass.css` owns only the opt-in common presentation; existing Appearance storage retains the switch, existing chat preference storage retains Show names, and message/name changes remain display-only.
- The attachment tray measures 69 px at 390 px and stays below the composer; the close button occupies no extra row. The heart is the exact shared message-footer SVG. Header action spacing and clothing proportions are corrected.
- Appearance uses a fixed header/preview followed by one scrollable settings area. Under shared glass, underlying conversation contents are hidden while Appearance is open so they cannot bleed through the common background. Shared custom photos bypass room nighttime dimming; 8×8 local image sampling chooses readable ink without network requests or extra settings.
- `node --test ui-personalization.test.cjs message-actions.test.cjs notes-collections.test.cjs`: 29/29 passed, including Show names preference isolation/default validation. JS syntax and `git diff --check` passed.
- `.tmp/verify-glass-corrections.js` via existing RPphone-IF CLI: 26 checks, zero page errors. Includes eight native app pages plus Settings, switch persistence/off restoration, private/user names, preview and live name hiding, SVG tail geometry, fixed preview, compact tray placement, matching blur and 320 px scroll area. Existing server/browser reused; original localhost tab and unrelated txt retained.
- `.tmp/final-glass-preview.js` verifies a shared custom photo across home/chat/Appearance, readable Retry styling and the 69 px tray; `.tmp/check-glass-contrast.js` checks dark ink for a synthetic bright photo, light ink for the sky photo and removal of image dimming. All synthetic data stays in the isolated preview origin; no real API calls.
- Visually checked 390/320 screenshots for corrected iMessage, attachment tray, fixed Appearance, home, Notes, Files, Tools, Tomato Clock and custom-photo shared glass. Final example: `.tmp/glass-corrections-final.png`; fixed preview: `.tmp/shared-photo-appearance-320.png`. Browser liquid-glass rendering remains an approximation; Android/WebView/device behavior awaits phone testing. No APK or dependencies.
- HOME navigation and production responsibilities unchanged; IF module navigation remains in README. This correction plan supersedes the previous plan only for these six follow-up changes.
