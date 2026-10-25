实现简洁高级的 Contacts 本机前端 App，适配 Apple 风格 Classic/Clear 图标；复用既有 PlayTogether 客厅与卧室；参照私人 style.jpg 增强房间光感与朦胧度，不接后端或真实 API。

## Authorized scope

- Contacts: searchable list, create/edit name/intro/avatar, Global Prompt, per-contact prompt and global opt-out, model/provider/base URL configuration, prompt preview. User content stays in original language; system labels English.
- Local browser persistence for profiles, prompts, drafts and isolated messages. Each new contact gets its own Messages thread. Existing sample threads remain.
- API configuration/test UI is explicitly offline. No real connection, model request, automatic title, Agent, tools or memory. API keys session-only and never exported/persisted. Preview replies explicitly labelled; no identity or live connection claims.
- First version avatar uses uploaded supported image with center-crop/resizing; storage failure keeps session data with visible warning. No silent discard on navigation; save/cancel forms.
- PlayTogether: copy only existing living-room/bedroom scenes and their required assets/scripts into a standalone embedded offline view. Preserve source files and existing interaction rules; no new game, remote room or chat adapters. Namespace IF room storage to keep source saves separate.
- Home second row replaces reserved row with Contacts and PlayTogether, retaining one-screen layout, original four apps and footer.
- Imagegen edit existing v5 room using style.jpg as lighting reference only; save sibling v6, preserve framing/window alignment/cabinet/sky/door assets; visually verify output in lock/open screen. Private references remain ignored.
- Visual verification refinement: room.css may add a static photographic diffusion layer and gently soften sky contrast/saturation, including restrained dusk/night opacity. No sky geometry, source photographs, door or clock changes.

## Files / verification / completion

- Add cohesive contacts store/view/controller/styles; integrate Messages through the same profile store, avoiding duplicated histories. Add local icon assets within current theme system, source notes.
- Modify index.html/phone.js/home-layout.css only as needed for mounting/navigation/layout; isolate PlayTogether CSS inside iframe. Add minimal embed navigation/CSS and document copied provenance.
- Validate JS syntax; browser at 320/390/desktop and short height: CRUD/save/cancel, prompt combination/global opt-out, injection-safe user text, avatar refresh, isolated messages/drafts, persistence, offline tests/no network writes, both icon themes, app exit/reentry, old Phone/Photo/Settings behavior, room walk/seat/bedroom, light/day/night and original sky geometry.
- Inspect screenshots with normal animation. No installation, system changes, model/API calls, server deployment or APK packaging. Static preview may use existing browser route workflow.
- Append README/ART and relevant home navigation/FILE_INDEX/PROJECT_MAP/current todo/DEVLOG facts only; preserve existing documents. Commit exact IF changes on existing local main (no remote), leave user docs/chatdiscribtion.txt untouched.

## Progress

- Read-only baseline: main has only pre-existing untracked docs/chatdiscribtion.txt; no remote. Existing browser sessions absent; 4181 status to verify before choosing preview.
- Implemented Contacts/store/view/styles and same-store Messages integration; no credentials persisted, no API transport. 25 flow checks passed, including avatar refresh, prompt opt-out, isolation, draft recovery, XSS-safe text and offline tests.
- Imported original living room/bedroom only: 17 asset/script/style files plus extracted index, with source/IF SHA256 manifest. Original rules retained; storage key and system-control language adapted. Source project untouched.
- 31 layout/adjacent/room checks passed at 320×568, 390×844, 1440×900, 375×667; both themes, original Phone/album, movement/seating/bedroom/reentry/disposal. 12 additional checks passed for invalid name, storage quota, unsupported avatar, final official Apple icon and six-icon Settings previews.
- Built-in imagegen produced v6 at 912×1724. Static diffusion refinements inspected day/dusk/night after transitions, no main-page exceptions; sky mask and original geometry intact. Original v5, door, sky files, private references and album untouched.
- JS syntax and diff checks passed. Browser fixtures removed only from this task's new isolated preview origin; final headed rp-phone displays empty Contacts at 390×844, Classic theme, actual local time, 0 exceptions. No server started, dependencies installed, real model calls, backend/Agent or APK added. Safari/Android hardware remains unverified.
- Source/UI requirements and documentation audited. Implementation saved as local main@5a552bed9885a67bf4066a67255f3d47411ad262; IF has no remote. Task paths/index clean after commit, original untracked docs/chatdiscribtion.txt preserved with unchanged SHA256. HOME navigation committed/pushed on windows-current@707696e. Final receipt is documentation only.
- Image work used the built-in imagegen once; all counts of zero model requests in browser verification refer to chat/model API requests, not this explicitly requested image edit. Generated asset and full actual prompt are in assets/mint-room-soft-v6.png and assets/ART.md.
