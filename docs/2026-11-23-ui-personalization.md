完成 Memo「IF今日需求」四项美化并交付可交互源码预览，参考本机 IFCHATS1–4；不打包 APK。

## Scope

- Messages: compact avatar/name header; notebook and clothing SVG actions; Files/Saved/Photo attachment row under composer and above status; varied waiting labels; aligned tokens/time/heart; remove duplicate long-press heart.
- Per-conversation Appearance: Normal/Chatty visual segmentation without changing originals or model context; separate user/companion bubble switches; Default/Liquid glass/Frosted glass, opacity/color; Default/iMessage shapes; image background; Faceless (both left)/Face to face (opposite sides). Group member order: five circular avatars per row, drag and keyboard reorder, persist actual reply order.
- Notes: compact tabs with Messages heart; favorite-first circular companion picker; plain search with magnifier; name/time and one consistent original body; inline private annotation editing and save. Retain source links and private/model isolation.
- Home: swipe the area below date and above music; companion card only page one, later pages use freed app area; retain saved positions and dock. Settings floating-frame toggle with full-viewport proportional home when disabled.
- Yueyue added: Settings home background blur slider, immediate preview and device-local persistence; keep room art and app panel content readable. Liquid glass uses translucent layers, specular borders and backdrop filtering with graceful browser fallback, not a claim of native optical refraction.
- Source changes limited to existing Messages, attachments, response view, contacts group order, Notebook, home layout and Appearance modules plus cohesive chat appearance files and targeted checks.
- Keep docs/chatdiscribtion.txt untouched: Yueyue confirms it is unrelated older material.

## Verification and delivery

- Inspect existing uncommitted state; only preexisting item is the unrelated untracked txt. IF is local main with no remote.
- Use existing Playwright CLI session RPphone-IF, first list then tab-list; reuse 4181 server. Isolated preview data; no real API/key calls.
- Focused checks for visual-only splitting/original indices, appearance isolation/persistence, group-order validation, photo sending, notes annotation privacy, home paging and frame mode; relevant existing tests.
- Visually inspect 390 and 320 layouts and representative desktop/fullscreen states; fix material issues.
- Append results here and short project README/DEVLOG facts; update Memo task status only after completion. Exact local commit; no remote configured, no APK or dependency installation.

## Progress

- Read Memo full content and four references. Goal active; implementation and verification pending.

## Result

- All four scoped areas and the added home blur control are implemented as source preview. Existing task text above records the starting state; implementation is now complete.
- Conversation settings are validated and stored by conversation ID; image backgrounds are resized locally to JPEG. Chatty projects sentence bubbles inside one indexed original article, with one metadata/heart group. No stored text or model-history segmentation changes.
- Group reorder validates an exact permutation, persists through the existing store with rollback and refuses changes during an active reply. Five-column pointer and keyboard interaction both passed.
- Photo uses the existing shared file store and current-image provider adapters. A mocked compatible request contained current photo pixels; the next request omitted old pixels; the file was authorized only by its explicit conversation share. No real API/key was used.
- Notes keeps original snapshots/private storage unchanged; collection attribution is displayed once, user annotations save inline and remain absent from shared excerpts. Standalone user notes retain their editable original body.
- Home uses the existing saved slot/dock state. Actual dock → edge paging → lower page-two placement and reload passed. Floating-frame-off fills a mobile viewport with proportional zoom; the blur slider includes a verified zero value and survives reload.

## Verification evidence

- `node --test ui-personalization.test.cjs chat-stream.test.cjs message-actions.test.cjs notes-memory.test.cjs notes-collections.test.cjs favorites.test.cjs ui-feedback.test.cjs`: 56/56 passed.
- CLI session `RPphone-IF` reused the existing 4181 server and one project browser, with an isolated synthetic localhost origin. `.tmp/verify-ui-personalization.js`: 18 checks, zero page errors; `.tmp/verify-ui-photo-and-restore.js`: 7 checks; `.tmp/verify-home-drag.js`: 4 checks; `.tmp/finish-ui-preview.js`: 5 final checks/visual states. Scripts are local acceptance artifacts, not runtime dependencies.
- Visually inspected `.tmp/ui-liquid-390.png`, `ui-appearance-390.png`, `ui-attachments-390.png`, `ui-group-order-390.png`, `ui-notes-390.png`, `ui-notes-320.png`, `ui-chat-320.png`, `ui-fullscreen-390.png`, `ui-home-fullscreen-320.png`, `ui-home-drag-page2.png`, `ui-settings-320.png`, `ui-frosted-normal-390.png`, `ui-photo-sent-390.png` and `ui-desktop.png`.
- Targeted JS syntax checks and `git diff --check` passed. The image chooser was also invoked through the actual Photo button and completed with CLI upload. Later automated upload checks suppressed only the native chooser, not file storage or transport.
- Final preview clears the synthetic API key/endpoint. No APK, Android version, dependencies, remote configuration or unrelated txt was changed. Browser CSS approximates liquid glass; native optical refraction and Android/WebView/provider behavior remain outside this desktop preview verification.
- HOME file index/project map checked: IF remains an independent workspace with README as its current module guide; no HOME production/navigation change.
