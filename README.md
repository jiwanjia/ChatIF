# IF · 手机前端 1.0

唯一开发目录：`D:\RPphone-IF`。2026-10-09 从 `D:\mydsproject\phone` 完整迁入，后续直接在这里开发。

## 0.8.27-test · Personal and General

[Personal APK](.tmp/android/IF-0.8.27-personal-test.apk) · [General APK](.tmp/android/IF-0.8.27-general-test.apk), code 59. Includes the committed Android 12 icon/background fallbacks, Direct NetEase raw RSA/CSRF and diagnostic fixes, finger-following Home paging and neutral grayscale palette calculation. Fixed warm-colored app artwork is intentionally unchanged. This package supersedes the source-only delivery status below.

Three actual Java weapi encryption vectors matched independent Node crypto for both AES layers and raw RSA, including Unicode, CSRF and form round trips; three targeted Direct music tests passed. Both offline builds, original package IDs/certificates, 191/182 source-to-APK runtime assets, General private-asset exclusion and download HEAD checks passed. These checks do not prove acceptance of a real account, network or song by NetEase. [Verification evidence](docs/2026-11-30-package-0.8.27.md).

## Home paging · source update

Home pages now follow horizontal finger movement, reveal the neighboring page and settle forward/back or rebound on release. Short/cancelled drags do not navigate; the player and dock stay fixed. Long-press icon arrangement keeps edge-hold paging and exact saved slots. Runtime detection normalizes legacy WebView CSS zoom rectangles for edge/slot hit testing, while modern coordinates are left unchanged. Three focused paging tests and three existing layout-state tests passed, plus Chromium touch checks for follow/rebound/cancel, edge-held icon transfer and reload persistence, including a 1.09x full-screen trial. These are source/browser checks, not Android 12 device acceptance. No APK/version update. Scope: docs/2026-11-30-home-paging.md.

## Android 12 layout and Direct music · source fix

Home and Dock icons share equal, non-shrinking pixel dimensions (52px, 48px or 40px by available height), independent of container-unit support. Older WebViews have a room-background width and Home card/text fallback. Direct NetEase weapi now uses the upstream raw RSA protocol, includes the CSRF token inside its encrypted parameters, and requests lyric versions explicitly. HTTP failures, empty responses and invalid JSON/structures receive distinct messages without exposing server bodies or deleting saved credentials. Three targeted music tests, a Java/Node RSA vector comparison, changed-script syntax checks and offline Android Java compilation passed. No APK was rebuilt; the existing 0.8.26 packages do not contain these fixes. Scope and evidence: docs/2026-11-30-android12-music-fix.md.

## 0.8.26-test · In-app NetEase sign-in trial

General APK is also available at .tmp/android/IF-0.8.26-general-test.apk (code 58, 9,432,122 bytes). Offline build and v2 signature verification completed without functional tests or browser validation. Yueyue confirmed that Direct mode sign-in succeeds on her Personal build; General device behavior remains for trial.

Personal APK: .tmp/android/IF-0.8.26-personal-test.apk, code 58. Android Direct mode opens the official NetEase sign-in page inside IF instead of sending a QR payload to an external browser. NetEaseSignIn.java owns the separate login WebView with no IF JavaScript bridges; MusicTransport connects its cancellation/lifecycle and the result. Only the NetEase session is saved through the existing encrypted credential store and verified by reading it back. Successful saving closes the window and refreshes Direct mode. Cancelling preserves the previous saved login; save failures keep the window visible. The browser preview retains the older QR flow. No functional tests or browser validation are run at Yueyue's request; actual official-page compatibility remains for her phone trial. Scope: docs/2026-11-30-music-login-sync.md.

## 0.8.25-test · Personal Music sign-in trial

Personal APK: .tmp/android/IF-0.8.25-personal-test.apk, code 57. Pending NetEase authorization survives reopening Music for five minutes; returning to the foreground resumes checks, and successful sign-in refreshes the connection summary and buttons. Android accepts successful QR sign-in cookies from response headers when missing from the response body. Offline build and APK v2 signature verification completed. No functional tests or browser validation were run at Yueyue's request; real account login is for her device trial. General was not rebuilt. See docs/2026-11-30-music-login-sync.md.

## 0.8.24-test · Personal and General trial

[Personal APK](.tmp/android/IF-0.8.24-personal-test.apk) · [General APK](.tmp/android/IF-0.8.24-general-test.apk), code 56. Normal replies use one shared bubble containing Thinking first, body text and tools at their recorded positions; tool labels share the thinking shimmer without inner bubbles. Chatty retains sentence bubbles. Includes the earlier eight updates and Music permission prompt/phone shortcut. Each edition retains its package ID/signature and existing device data when upgraded. [Build evidence](docs/2026-11-30-package-0.8.24.md).

## 0.8.23-test · Personal trial

[Personal APK](.tmp/android/IF-0.8.23-personal-test.apk), code 55, includes the eight-update source preview and the new Music permission dialog/phone shortcut and three-second search notice. The permission dialog appears in Android Music, not the ordinary web preview, and Allow opens Android notification-access settings. Personal package ID/signing remain unchanged; existing packages are retained. General is not rebuilt. [Build evidence](docs/2026-11-30-package-0.8.23.md).

## 0.8.21-test · latest Personal package

[Personal APK](.tmp/android/IF-0.8.21-personal-test.apk), code 53, includes the November 30 UI/background notification changes, static Home waveform, restored faded quote line and spacing, compression Notes save/retry/recovery, plus the Music search focus correction and segmented Settings Cover photos layout. Original Personal package ID and signing configuration retained. General remains at 0.8.20.

Offline build, signature verification and 189 packaged runtime-asset comparisons passed; existing local download returns HTTP200. No additional functional regression or browser matrix was run; real-device behavior is for Yueyue to try. [Package evidence](docs/2026-11-30-package-0.8.21.md).

## 0.8.20-test · latest dual package

Personal and General **code 52** include Claude multi-window/DeepSeek share import, inline HTML display, live Chatty speaker/sentence rendering, paged choice cards and native keyboard avoidance. Existing compact World diagrams and small switches are retained. Packages: [Personal](.tmp/android/IF-0.8.20-personal-test.apk) · [General](.tmp/android/IF-0.8.20-general-test.apk). Both keep their original package IDs and signing certificate.

Offline builds and 186/177 runtime-asset comparisons passed, including new Java DEX markers and General private-asset exclusion. This supersedes the source-only delivery status in earlier sections; real-device keyboard, native share networking and live-model behavior still await trial. [Package evidence](docs/2026-11-29-package-0.8.20.md).

## Choice cards and DeepSeek links · latest source preview

Companions can use `ask_questions` to present one to five question pages in a rounded, dimmed dialog. Each page offers numbered choices and a custom answer. Choosing advances to the next page; the final answer sends the whole group once. One-page cards send on the first choice. Back/close/reopen keep page drafts for the current session; failed sends retain answers, and the original composer draft/attachments/quote remain separate. Question definitions persist in messages and JSON exports; an answered card can be reviewed from its chat entry. Contacts → Profile tools includes a per-companion Choice cards switch. `chat-choices.js` owns validation/dialog drafts and `chat-choices.css` its appearance; ordinary Send remains the delivery path. Available in private and group chats with tool-capable models.

Contacts also accepts a DeepSeek public share link using the site's read-only `api/v0/share/content` endpoint, learned from [dsh-share-link-import](https://github.com/FarSunShine/dsh-share-link-import). The supplied real link returned two readable messages including thinking. Read link opens the existing destination/confirmation preview; reading alone does not import. `share-import.js` owns endpoint validation and conversion; Android `ShareImport.java` provides a bounded anonymous read of this fixed endpoint with no credentials or redirects. Plain browser access can still be blocked by provider CORS; use an updated APK or the JSON importer in that case. No proxy service or DSH dependency was added. This supersedes the earlier pending-DeepSeek note below.

Source preview only, no new APK or device test. [Question-card scope](docs/2026-11-29-chat-choice-cards.md) · [DeepSeek evidence](docs/2026-11-29-history-import-and-inline-html.md).

## History import and live Chatty · current source preview

Contacts → Import conversations now accepts Claude `conversations.json` as well as IF JSON. Each window has a selection checkbox and New/existing companion destination. Message text, available thinking, source IDs and timestamps are retained; retry variants keep export order. The preview reports tool metadata and file references that cannot be restored as executable tools or attachment bytes. `conversation-import.js` owns external conversion; `conversation-files.js` retains validation and confirmation. The private sample is ignored by Git.

Chatty now uses sentence bubbles and the actual speaker's avatar/name during streaming, including the unfinished last sentence. Appearance visibility choices remain effective. Normal stays one bubble; thinking disclosure remains open across updates. Completed HTML blocks and HTML attachments expand directly in chat. Browser widgets are interactive in opaque sandbox frames with bounded content height. Android displays HTML without scripts inline and opens interaction through the existing separate unprivileged WebView; its main WebView's native bridges must not be exposed to executable imported markup. Device behavior awaits explicitly requested packaging/testing.

DeepSeek share-link import remains pending: the supplied public page returned HTTP403 in the available browser, so no working share parser or complete import is claimed. Source only; no APK/version update. [Scope and verification](docs/2026-11-29-history-import-and-inline-html.md). This supersedes the older escaped-HTML-only description below.

## IF-1128 · current source preview

Voice messages now come only from the companion's `voice_message` tool, with independent speech text, automatic playback after reply completion, decoded amplitude bars, duration/playhead, replay and a right-hand transcript disclosure. Reopening history does not auto-play. Voice remains an opt-in tool and uses each companion's configured service. Earlier audio falls back to its saved description when a full transcript was never stored.

Contacts again offers an editable personal prompt. World and Character preset selectors sit below it with text previews; multiple presets add to the personal/global prompt without replacement, and every part may be empty. Wuxiang keeps the original prompt storage and assignment/keyword rules. Setting title names one entry within a preset.

Chat supports escaped Markdown emphasis, code and tables, plus per-conversation font/size controls. Composer/header surfaces follow the light/night theme; attachment, sticker, input and Send/Retry actions now share one compact control row. Retry replaces Send only while the latest sent message is unanswered and never adds a second white action row. Appearance sits below the name bar with a readable preview. Message actions appear at the press position, including Edit with input retention on save failure. Detail photos are dimmed.

The `create_component` tool saves self-contained HTML/CSS/JS widgets to Files and attaches a preview. TXT/MD/HTML imports share the same file store; HTML runs with CSP blocking external resources and fetches. No host API is exposed. Chat and Files open an interactive modal in place; the browser uses an opaque sandbox iframe, while Android retains its separate unprivileged WebView inside a rounded, dimmed Dialog. Closing returns to the original Chat or Files view. Widget source persists; transient JavaScript state resets when reopened. Component-enabled turns receive a larger output allowance, ask for a short final note, and keep a successfully created HTML attachment visible if the follow-up text stops or fails. Android dialog appearance awaits the next explicitly requested APK and device testing.

Files rows show the title followed by a fixed two-line description slot and source/type details. Empty descriptions keep the same space; tap the description to edit it inline. Save failures retain the typed description.

Chat file attachments now appear as independent cards below the text, without a second surrounding bubble. Each card highlights its title, Open action and single-line source; Normal and Chatty share the same layout. [Scope and verification](docs/2026-11-29-chat-attachment-cards.md).

Responsibilities: `chat-rich-text.js` renders escaped message formatting; `chat-voice-view.js` renders speech and decodes amplitude envelopes; `chat-components.js` saves widgets and mounts isolated iframes; `file-preview.js` owns the reusable in-app preview dialog; `chat-enhancements.css` owns conversation presentation overrides. Existing Contacts/Worldbook/File/Tool modules retain their data responsibilities.

Source preview only: no APK/version update. [Original IF-1128 scope](docs/2026-11-28-components-voice-and-prompts.md) · [Chat/Files correction](docs/2026-11-28-chat-files-preview.md).

The shared top Home/app-title row has been removed. The bottom bar is now a working Home button in every app; on the desktop, the existing bottom bar closes the room and locks the screen. Chat retains its own back-to-list arrow, and its solid light/night surfaces extend through the status bar and bottom Home area.

## Latest test APKs · 0.8.18 / code 50

November 29 source correction: NetEase Check/Authorize now use the built-in connection directly rather than validating the hidden personal-key form. The existing 0.8.18 APKs still contain that new-user bug; the correction is source-only pending an explicitly requested package. [Fix and verification](docs/2026-11-29-netease-connection-actions.md).

[Personal](.tmp/android/IF-0.8.18-personal-test.apk) · [General](.tmp/android/IF-0.8.18-general-test.apk). Includes the November 27 Wuxiang/Notes/Home changes, November 28 controls and screenshot corrections, the isolated native custom-interface bridge, and the built-in NetEase connection (below). Get starter's HTML is now included in the APK. Own IF format only; no default SillyTavern import. This delivery supersedes the older source-preview and latest-APK notes below.

**Built-in NetEase connection.** Both test packages now carry Yueyue's NetEase App ID and sealed private key, so testers no longer type any key: Music shows Check connection and Authorize account only, and each person authorizes their own NetEase account by QR. The App ID / private key / App secret fields and the Save button are hidden in every build and browser preview (code retained, not removed); the page loads `netease-builtin.js` and the packaging check now fails if it is not referenced. The `hidden` attribute alone was not enough: `.music-page label { display:grid }` overrode it, so a scoped `.music-page label[hidden],.music-page button[hidden] { display:none!important }` rule now enforces the hiding (verified with computed styles in a real browser). Within Music, Authorize account now comes before Check connection. Key material is XOR-sealed with a per-build random mask and never appears in plaintext in the APK; saved personal credentials still take priority when present. The seal resists casual unpacking, not dedicated reverse engineering; rotating the key pair on the NetEase console invalidates leaked builds. One App ID means one shared quota for all testers.

Offline dual build passed; 180/171 runtime files match current source and staged assets byte-for-byte, including native Wuxiang/music DEX markers and the injected credential file. General private-asset checks pass. Original package IDs and certificate retained; local downloads HTTP200. Personal SHA256 `94d7dfef8ed9913dfe37a1a75df21fb03ec0a7612683d4433c0be32f2d54393d` (16,110,445 bytes); General SHA256 `dd584f920bd11d6f2f2b88e3e209f9e1db7b504187c5b922708b6f00afcff8d6` (9,376,165 bytes). No phone installation or real-device custom WebView/keyboard verification claimed. [Scope and evidence](docs/2026-11-28-builtin-netease-credentials.md).

## 無相 · November 28 interface preview (current)

Latest direct layout: Who can use this is a permanently visible outlined module containing scope and avatars. An opened World lists every prompt directly in its own outlined row, with its editable name and Always/Keyword choices at the right, one keyword list and one body. New World prompt names default to 时间段1, 时间段2, etc.; these are names, not time containers or automatic scheduling. Character stays one card/one prompt with the same direct controls. More prompts, Prompt options, When to use, order/scan-depth inputs and secondary/case/whole-word controls are removed from this editor. Saving an edited preset uses its displayed single keyword list without secondary/case/whole-word restrictions; internal order/scan-depth values remain intact. Earlier unedited data is not migrated. This supersedes older layout notes below. Source preview only; no new APK.

World entrance follow-up: the actual world-line diagram starts larger and centered, rotating clockwise once per 80 seconds (off with reduced motion). The first diagram click restores the compact editor layout; returning to World or reopening the app restores the entrance view. World trigger choices and the existing total enable control use Character-style flat sliders; the total switch sits beside World title. World no longer shows Book enabled text, Book options or latest-use diagnostics. Character is unchanged in this follow-up. Limited SillyTavern field mapping is only discussed, not implemented; imports remain IF-only.

Latest correction supersedes that follow-up: World has no total enable switch. Each prompt has its own enable slider beside its name, independent of Always/Keyword below it; Save changes persists these choices. Saving an edited World clears the obsolete total-disabled gate without changing other saved worlds. Selecting a world line opens its editor directly, with no static diagram above it or blank compact intermediate view. The World tab returns to the large rotating diagram and retains session drafts; clicking diagram whitespace does not navigate. Character and recipient selection are unchanged.

Character correction: each Character card now edits exactly one prompt directly, with one name/body/trigger and recipient avatars. No nested prompt picker, second title, entry toggle or Book options. The card switch controls the single prompt. World retains its multiple stage prompts and switching unchanged. Existing old multi-prompt Character data is kept, exportable and read-only rather than truncated; new Character saves/imports require one prompt per card. This supersedes the earlier Character multi-prompt options described below. IF-only import remains unchanged; no SillyTavern compatibility was restored. Source preview only, no new APK.

Latest clarification: a new prompt library starts with two original worlds and four independent Character presets (two roles, two personalities). Existing libraries are not replaced or automatically supplemented. World opens with all editors collapsed; click a world line/name to open it and click again to close. Character uses our own vertical cards with enable switches, not contact-prompt groupings. Click a card to reveal companion avatars directly below it, choose recipients and Save changes. Collapse/switch/navigation keeps session drafts; enabling a saved card is immediate and retains its position. Original contact prompts stay in Contacts. The former Setting title is only an internal prompt label, now optional inside Prompt options; Always/Keywords remain the only two trigger modes. Prompt assembly and matching are unchanged. This supersedes the older display/default notes below. Source preview only, no new APK; [current scope and evidence](docs/2026-11-27-wuxiang-interface.md).

Music visual follow-up: Home and Music share an inset cover (84% of the inner disc diameter), leaving the existing translucent CD rim visible without resizing the disc. Source preview only; [scope and checks](docs/2026-11-28-music-disc-cover.md).

Current Music layout: the CD player sits above round, always-visible Playback and Source segments. Connections opens from the header. Search uses the clickable magnifier at the left of the input and also accepts Enter. Saved playlists appear as selectable cover cards; the existing Rename/Delete/Export/Import icon row sits below all cards and above the selected playlist's songs. Create opens from the plus beside Your playlists. `music-view.js` owns these templates; existing playback, storage, providers and connection services remain unchanged. Source-only, no new APK. [Scope and verification](docs/2026-11-29-music-layout.md).

Optional [starter presets](examples/wuxiang-presets.json): two worlds, two roles and two personalities. Import this IF JSON using 無相 → Import settings. Roles and personalities are independent Character books, not extra categories; select any combination in Contacts. Imports append unassigned books and do not replace contact prompts or enable themselves globally. These are editable fictional examples, not automatic application defaults.

World uses equal-length full-diameter lines, one per saved world. Selection lights the whole line with its name at both ends (long labels shortened; full title in editor/list). Edit below the diagram. Character uses a prompt-title list including original contact prompts and Notes-style companion avatars. The original Global prompt has a single editing entry in Contacts; its text and runtime behavior are preserved. Global-scope prompt books remain available in Wuxiang. Global/Local scope and Always/Keywords triggers are separate; keyword matching is programmatic. Tab switches retain drafts; failed saves retain inputs. Scope/setting/secondary-condition menus are app-styled, keyboard-operable dropdowns. Keywords and secondary keywords use removable bubbles on Notes-style grid paper; type in the last bubble and press Enter or its pencil to add. Save also keeps a pending keyword. New, import and export controls sit at the top right; the transfer/pencil SVGs are shared with Music playlists.

**This supersedes the November 27 import description below.** Import settings accepts only our own `if-worldbooks-v1` JSON, appends unassigned books and opens them directly. Write/paste your own authorized text or upload TXT/Markdown, then Save changes. Export library includes saved books and nonempty original prompts; export this book preserves its current draft too. Earlier device data is retained, not deleted/migrated. Pasting or conversion does not replace author permission.

Interface → Import interface accepts self-contained HTML/CSS/JS or `if-wuxiang-interface-v1` packages. Review permissions and press Use interface; import alone does not execute scripts. Get starter downloads the [working example](examples/wuxiang-interface.html). Interface exports and settings exports are separate. Default interface remains outside custom content and retains the custom source.

Independent `window.IFWuxiang` v1 promise API: `read()` returns {version,books,legacy,companions}; `saveBook(book)`, `saveLegacy(id,text)`, `importSettings(value,filename)`, `exportSettings()`. Data includes prompt books, original contact prompts (not the Contacts-only global editor), plus basic companion IDs/names/data-image avatars, not credentials/chat/device tools. Use trusted interfaces: scripts can edit the prompt library. Bundle assets; external dependencies are blocked. Browser content uses an opaque-origin sandbox; Android uses a separate limited-bridge WebView. Old APKs without this adapter decline to execute custom HTML.

Responsibilities: `action-icons.js` shares the three Music/Wuxiang action glyphs; `worldbook-controls.js` renders dropdowns/bubbles and handles their keyboard navigation; `worldbook-view.js` default markup; `worldbook-app.js` selections/drafts/actions; `worldbook-store.js` validation/persistence; `worldbook-import.js` IF data; `worldbook-interface.js` packages/bounded API; `worldbook-interface-frame.js` isolated transport; `WuxiangInterface.java` Android custom UI. MainActivity owns its lifecycle; ConversationFiles reuses the system save picker.

Verified in the initial interface iteration: custom read/write/import/export/default recovery, host-storage isolation and standalone Java compilation. November 28 controls follow-up: 51 related Node tests (9 worldbook/interface), 31 browser checks, 390/320 and light/night-glass screenshots. Home edit Done moves down by half its height; the new/edit My Notes resize corner is visibly drawn and actual resizing is verified, with saved-note resizing retained. No ST code/dependency introduced in this scoped implementation; not a whole-repository license audit. **Source preview only: no APK/install/deployment; native custom UI needs packaged-device verification.** [Scope and evidence](docs/2026-11-27-wuxiang-interface.md).


## 無相 and November 27 feedback · historical source preview

Open **無相** from Home. Its pastel droplet icon opens **World settings** (radial lines) and **Character settings** (orbit ring). Create or import prompt books, select **All companions / Selected companions / One companion**, and edit enabled entries with **Always / Keywords**, scan depth, secondary conditions and stable ordering. Contacts selects additional books while text is managed in 無相. Existing global/contact prompts stay at their original storage source and appear under Character settings. Contacts → Preview instructions shows current matching without sending a request.

Import accepts **SillyTavern worldbook JSON**, **character-card JSON with embedded worldbooks**, and IF prompt-book exports. Preview confirms new books without overwriting existing books; imports begin unassigned. Original fields remain in IF exports. Regex, vector/probability/timed/automation rules and SillyTavern-specific insertion positions require review; affected entries are not sent until explicitly converted to the displayed IF rules. PNG cards and complete SillyTavern engine equivalence are not supported. Fixed instructions precede keyword-triggered entries and dynamic notes. Latest-use details distinguish Prepared from Sent and explain skipped entries for the current session; no cache-hit guarantee is made.

Music connections/Playback mode and Home Done are aligned. New standalone private Notes no longer attach to the first contact, work without contacts, and retain grid backgrounds for all Notes inputs in both glass modes. The keyboard fallback handles visual-viewport-only resizing and scrolls focused inputs inside their actual container; Android already uses adjustResize. Unknown-model phone behavior remains for real-device verification.

Source responsibilities: `worldbook-store.js` owns persistence, assignments and original-prompt projections; `worldbook-import.js` owns JSON compatibility; `worldbook-runtime.js` assembles instructions and usage; `worldbook-app.js`/`worldbook.css` own the UI. `keyboard-viewport.js` handles input visibility. Native prompt export reuses the user-selected JSON save flow in `ConversationFiles.java`.

Verified with 65 directed Node checks, 390/320 browser interactions, three mocked chat/group requests, keyboard viewport simulations and standalone Java compilation. **Source preview only; no APK/version change.** [Scope and evidence](docs/2026-11-27-needs.md).

## Playback mode selector · Personal 0.8.14

Latest authorized **Personal** test APK: **0.8.14-test / code 46**, [download](.tmp/android/IF-0.8.14-personal-test.apk). A **Playback mode** panel now sits directly under Music connections using the same collapsible card style: List loop (default), Repeat one and Shuffle as a plain radio list — no pop-ups. The choice is stored locally (`if.music.mode.v1`); list loop wraps at the end, repeat one restarts the same song, shuffle picks another song.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,059,746 bytes with SHA256 `c6f2a00337db10feae8b89011723680e3f516a3bd05b63132569380ac1783bac`, apksigner v2-verified, same certificate.

## Companion playback via media gesture policy · Personal 0.8.13 (superseded)

Latest authorized **Personal** test APK: **0.8.13-test / code 45**, [download](.tmp/android/IF-0.8.13-personal-test.apk). Companions could select a song through the new `music` tool but the WebView blocked the automatic `play()` because it required a user gesture. The app now sets `setMediaPlaybackRequiresUserGesture(false)`, and the tool waits for the stream/play result and reports whether the song is really **playing** or merely **selected**, including its message.

20 directed Node tests passed; the Android sources compiled in the offline build; all 159 runtime assets verified; the APK is 16,059,018 bytes with SHA256 `fe14eb8743f17b618ce25d86a8fa13f69558ca4982e3367183929956cfa5b59a`, apksigner v2-verified, same certificate.

## Playlist memory, auto-skip and companion music tools · Personal 0.8.12 (superseded)

Latest authorized **Personal** test APK: **0.8.12-test / code 44**, [download](.tmp/android/IF-0.8.12-personal-test.apk). The Music page now remembers the last selected playlist across visits, automatically moves to the next playable song when a stream or the audio element fails, and the Import icon is absolutely centred. A new built-in **music** tool is enabled by default for every companion: `search` (NetEase), `play` from the latest search, `current` playback state, and `lyrics` for the current song. Each companion can turn it off in Contacts → Profile → Tools.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,058,946 bytes with SHA256 `7b1d8cd0a1fef70471425f6f1f3973a031e2bace47aaf4653c015ba3567d2b80`, apksigner v2-verified, same certificate.

## Import icon centring · Personal 0.8.11 (superseded)

Latest authorized **Personal** test APK: **0.8.11-test / code 43**, [download](.tmp/android/IF-0.8.11-personal-test.apk). The Import tile's icon now centres reliably: the label keeps explicit flex centring and the SVG also gets `margin:auto`, which centres it even if a grid rule wins.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,057,738 bytes with SHA256 `bb9c63d6b16e71e169f347d1609ec029dc60d8fbb7ffee54471f60193de2ffc8`, apksigner v2-verified, same certificate.

## Playlist toolbar icons · Personal 0.8.10 (superseded)

Latest authorized **Personal** test APK: **0.8.10-test / code 42**, [download](.tmp/android/IF-0.8.10-personal-test.apk). The four playlist actions are now hand-drawn SVG icons — pencil, bin, download, upload — in one tidy four-column row. Rename opens an inline field pre-filled with the current name (Save / Cancel); Delete keeps its two-tap confirmation; Export and Import are icon buttons sharing the same tile style.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,057,718 bytes with SHA256 `9aa4c6db4ff21a4a7f1b21703bb7b217a1b62cd02f3e87b421291af129c57242`, apksigner v2-verified, same certificate.

## Music text halo · Personal 0.8.9 (superseded)

Latest authorized **Personal** test APK: **0.8.9-test / code 41**, [download](.tmp/android/IF-0.8.9-personal-test.apk). Every label on the Music page now carries an automatic halo: when the chosen ink is dark it gets a light shadow, when the ink is light it gets a dark shadow (luminance is computed in `appearance.js` and exposed as `--if-theme-ink-shadow-rgb`). This keeps the page readable on any shared-glass background. Search now defaults to **NetEase Cloud Music** instead of Audius.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,057,086 bytes with SHA256 `eb1701958e82f5f81496fce2a54fb1aa31ff283dfeea454c5e3df369d90a40ef`, apksigner v2-verified, same certificate.

## Playlist editing and home lyrics · Personal 0.8.8 (superseded)

Latest authorized **Personal** test APK: **0.8.8-test / code 40**, [download](.tmp/android/IF-0.8.8-personal-test.apk). Local playlists can now be renamed and deleted from the Music page (inline rename field; delete asks for a second confirmation tap). The home "Favorite words" area no longer shows the TLZY line and previews only one quote line while no song is playing; with a song playing it keeps the existing two-line lyric preview.

20 directed Node tests passed; all 159 runtime assets verified; the APK is 16,056,854 bytes with SHA256 `399098a83b81755d78051d8693c3ee5058decfd5eb3ae0990e8b4902a4291f30`, apksigner v2-verified, same certificate. Phone check of playlist editing and the home lyric preview remains for Yueyue.

## Native allowlist for song detail · Personal 0.8.7 (superseded)

Latest authorized **Personal** test APK: **0.8.7-test / code 39**, [download](.tmp/android/IF-0.8.7-personal-test.apk). The Android native transport keeps a fixed allowlist of official music endpoints, and the new `song/detail/get/v2` path was missing from it — playback therefore failed with "Music transport failed" before the request even left the phone. The path is now allowlisted (POST-only, fixed host, no query). Playback has read its URL from the song-detail endpoint since 0.8.6.

19 directed Node tests passed; the Android sources compiled in the offline build; all 159 runtime assets verified; the APK is 16,056,630 bytes with SHA256 `c8645274b83f7f91af4d9ce759d1db7583e9c98e2c52f2dce06ab62e311db6af`, apksigner v2-verified, same certificate. Phone playback remains for Yueyue.

## Playback via song detail · Personal 0.8.6 (superseded)

Latest authorized **Personal** test APK: **0.8.6-test / code 38**, [download](.tmp/android/IF-0.8.6-personal-test.apk). The provider rejects `song/playurl/get/v2` with `300 应用未授权当前接口` for this personal app, even with `appSecret`; its own docs say playback and full-trial must be configured by NetEase. But `song/detail/get/v2` with `withUrl:true` **is** authorized for the app — a guest probe returned only `301 用户未授权` — and the official trial guide documents that this call returns the complete `playUrl`. Playback now reads the URL from the song-detail endpoint. Songs without rights or trial configuration still return no URL and show an explicit message.

19 directed Node tests passed. The offline Personal build passed all 159 runtime assets; the APK is 16,056,598 bytes with SHA256 `9423cd4b098a48e4ee8aac922f2e0ae89f725231e78815896b21b334e0726c21`, apksigner v2-verified, same certificate. Phone install and real playback remain for Yueyue.

## Music text colour · Personal 0.8.5 (superseded)

Latest authorized **Personal** test APK: **0.8.5-test / code 37**, [download](.tmp/android/IF-0.8.5-personal-test.apk). The Music page now follows the font colour chosen in Settings — the same rule Messages uses — so its text stays readable on shared-glass backgrounds instead of vanishing into the backdrop. Also included: the verified device contract, guest `Check`, the phone authorization flow and the SVG playback controls from 0.8.2–0.8.4.

19 directed Node tests pass; the offline build passed all 159 runtime assets; APK 16,056,526 bytes, SHA256 `b60ebdd6f5876c971eff2026aa096c9ee745ba745cb0f096a2292ed2007db161`, apksigner v2-verified, same certificate. Phone install and the live search step remain for Yueyue.

## Guest check and phone authorization · Personal 0.8.4 (superseded)

Latest authorized **Personal** test APK: **0.8.4-test / code 36**, [download](.tmp/android/IF-0.8.4-personal-test.apk). Live probing confirmed that the guest token can only obtain the authorization QR code: search, profile and playback return `301 用户未授权当前接口` until the user signs in. `Check` now returns **Connected · Guest access** right after guest authorization and only queries the profile when a user token exists. The phone flow is: save App ID / private key → **Check** → **Authorize account** → scan with the NetEase Cloud Music app → Check shows the nickname → search and playback work.

19 directed Node tests passed. The offline Personal build succeeded; `verify-apk.py` passed all 159 runtime assets byte-for-byte; the APK is 16,056,530 bytes with SHA256 `1004e48163f248636a387e32c6e0001b092e47ca36efa8abe6b4d5267726493e`, apksigner v2-verified, same certificate. Phone installation and the real QR authorization remain untested.

## Verified NetEase device contract · Personal 0.8.3 (superseded)

Latest authorized **Personal** test APK: **0.8.3-test / code 35**, [download](.tmp/android/IF-0.8.3-personal-test.apk). The device contract is now **verified live**, not guessed: the same guest-authorization request that previously returned `400 公共参数校验失败` / `2511 缺少clientIp` now returns **code 200** with `deviceType:"openapi"`, `os`/`channel`/`brand` = `ncmcli`, `clientIp:"192.168.0.1"`, the real installation version as numeric segments, the real device model, the documented `osVer:"8.1.0"` and a stable installation `deviceId`. The `ncmcli` brand matches this account's CLI app type. Probe usage stayed inside the app's quota.

19 directed Node tests passed. The offline Personal build succeeded; `verify-apk.py` passed all 159 runtime assets byte-for-byte against source; the APK is 16,056,502 bytes with SHA256 `740bf433391c14d33978eb1e72dae78822172e432190adf7243ca9e4d784e040`, apksigner v2-verified, same certificate as earlier packages. Phone installation and the full account-authorization flow remain untested.

## NetEase public device contract · Personal 0.8.2 (superseded)

Latest authorized **Personal** test APK: **0.8.2-test / code 34**, [download](.tmp/android/IF-0.8.2-personal-test.apk). The phone's live request returned `400 · 公共参数校验失败，请检查os/channel/brand等是否符合约定`, so the previous invented values (`os:"android"`, `channel:"if"`, `brand:"honor"`, `appVer:"0.8.1-test"`) were replaced with the documented public device values from the official 《新版IOT端公共参数》request example: `deviceType`/`os` = `openapi`, `channel`/`brand` = `iotapitest`, `netStatus` = `4g`, `osVer` = `8.1.0`. IF keeps the real installation version as three numeric segments (e.g. `0.8.2`), keeps the real device model, preserves the stable installation `deviceId`, and does not invent a public `clientIp`. Stale device values saved by older builds are ignored.

Music's main play control now uses hand-drawn SVG icons (▶ play / ⏸ pause / ■ stop loading) with matching accessibility labels instead of switching text.

19 directed Node tests passed. The offline Personal build succeeded in 34s; `verify-apk.py` passed all 159 runtime assets byte-for-byte against source; the APK is 16,056,510 bytes with SHA256 `81c85922dc5a90041b05df76ccf80221d10a0cfbcc7f9bd82297509d613f150f`, apksigner v2-verified, same certificate as 0.7.22. Phone installation and the real NetEase acceptance of this contract remain untested.

## NetEase automatic device · Personal 0.8.1 (superseded)

Latest authorized **Personal** test APK: **0.8.1-test / code 33**, [download](.tmp/android/IF-0.8.1-personal-test.apk). NetEase keeps the Device settings form hidden and now receives an automatically built, persisted and signed top-level `device` JSON on every request (official client structure plus a stable installation `deviceId`). The Android build supplies truthful app/build/device values through the music bridge; the browser preview uses explicit web/source-preview values. IF never reads a hardware identifier, adds a permission, invents a public `clientIp` or restores the obsolete `netStatus` field. Valid legacy fields survive only for the same App ID.

19 directed Node tests passed, including native metadata, empty-bridge browser fallback, stable installation ID, exact transmitted-parameter signature coverage and legacy preservation. The offline Personal build succeeded in 39s; `verify-apk.py` passed all 159 runtime assets byte-for-byte against source; the APK is 16,055,966 bytes with SHA256 `4ccc5144e03db3598a5703f61dc51b45984fc18432e91e1e3d95f0e813e2786e`, apksigner v2-verified, same certificate as 0.7.22, installs over the existing Personal app without clearing data. Phone installation, a real NetEase account accepting the automatic device, browser CORS and General remain untested. [Scope and evidence](docs/2026-11-25-music-providers-and-listening.md).

## Music saved fields · Personal 0.7.22

Latest authorized **Personal** test APK: **0.7.22-test / code 32**, [download](.tmp/android/IF-0.7.22-personal-test.apk). Save and Check retain the saved field values; reopening/reload restores them into the inputs. App ID and private key remain readable; API keys/App secret remain populated password controls. Failed verification retains typed edits and reports failure. This supersedes the previous blank-secret-field design. The prior readback/native decrypt-verification safeguards are included, but the actual phone's credential failure and live NetEase account remain unverified.

37 directed Node tests and 15 isolated browser checks passed, with additional Audius/reloaded-private-key/reloaded-App-secret checks and 390/320 screenshots inspected. All 159 runtime assets match source and APK; original package/certificate retained. No API/Contacts data reconciliation, voice transport or URL validation changes. No General build or phone installation. [Current scope and package evidence](docs/2026-11-25-music-form-retention-and-package.md).

## Earlier connection changes · Personal 0.7.21

**Phone-test correction:** Yueyue reports that 0.7.21 still loses saved credential availability and Check asks for input. Do not treat that APK's native persistence as validated. Readback/decrypt-verification safeguards added afterward are now included in 0.7.22 above, but do not establish the device-specific cause. [Readback scope and evidence](docs/2026-11-25-native-credential-readback.md).

Latest authorized **Personal** test APK: **0.7.21-test / code 31**, [download](.tmp/android/IF-0.7.21-personal-test.apk). Includes the three connection corrections below and the previous Personal features. Package/signature and all runtime assets are verified before delivery; install over the existing Personal app without uninstalling or clearing its data. General was not rebuilt. [Package evidence](docs/2026-11-25-package-0.7.21.md).

Music credential fields now explicitly show **Saved on this device** or **Not saved** (App secret remains optional), including after reopening/reload. Saved secrets are never filled into the music form; blank inputs retain them. Failed saves preserve the previous credentials and keep the replacement input available for correction.

NetEase anonymous/refresh requests no longer transmit an empty accessToken that was excluded from their signature. An independent check using the official Java verifier's complete transmitted parameter set reproduced the old mismatch and passes with the correction. Error 1402 is identified as a rejected request signature, with the failed operation and bounded, credential-redacted service details instead of a generic quota/permissions guess. Real-account/device acceptance is still unverified; device metadata is not invented or restored as a required form.

API connections has a labelled **Saved connections** section and count, with connection name, URL and default Model / Speech model. Existing inline editing, outside-click collapse and protected deletion are retained and independently rechecked. These corrections are included in Personal 0.7.21, not the earlier 0.7.20 APK. No phone installation or real-account connection validation was performed. See [scope and evidence](docs/2026-11-25-connection-save-and-netease-check.md).

## Latest feedback · 2026-11-25 source preview

Previous **Personal** test APK: **0.7.20-test / code 30**, [download](.tmp/android/IF-0.7.20-personal-test.apk). Includes music and its native request transport plus the lightweight feedback changes. General was not rebuilt. Original Personal package/certificate retained; 159 runtime assets verified against source and APK. Superseded by 0.7.21 above; remaining live API/device limitations still apply. [Package evidence](docs/2026-11-25-package-0.7.20.md).

IF-11-25needs items **2, 3, 6, 7 and 8** now have source implementations: Messages keeps Settings theme ink rather than switching to white on dark room backgrounds; stickers use three equal columns with clear art/close-button surfaces and single-line title/description. The existing long-press menu adds Copy of original message text only. Saved API connections expand in place, collapse on a second row click/outside click, and retain save/delete protection.

Thinking labels persist through streaming, completion, reload and conversation JSON; Chatty places thinking above/outside bubbles. Conversation Appearance adds **Avatar frame** above Background: upload a PNG/WebP with a transparent center, shown for both speakers and the fixed preview, or remove it without replacing avatars/backgrounds.

Music's browser-preview notice and host-specific errors distinguish browser access from native APK transport; they do not establish a bad key or fix cross-origin restrictions. No proxy or authenticated API test was added. **No APK/version change.** Worldbook, keyboard/model-specific diagnosis, the future listening tool and native/live music validation remain deferred. [Scope and verification](docs/2026-11-25-light-feedback-fixes.md).

## Music · 2026-11-25 source preview

Open **Music** or tap the home CD. Audius and NetEase Cloud Music share one online player: cover CD rotation while playing, pause/resume, seek, previous/next and timed lyrics. Navigating between IF apps keeps the player alive; OS background playback is not promised. With no song selected, the original favorite-words carousel remains.

**Music connections → Audius:** get your own public client API key at <https://api.audius.co/plans>, save it and Check connection; do not enter a backend bearer token. **NetEase Cloud Music:** enter the official OpenAPI App ID and PKCS#8 private key whose public key is registered in your console. App secret is optional for token renewal. Device settings stay hidden: IF automatically builds, persists and signs a top-level `device` JSON for every request using the documented public values (`deviceType`/`os` = `openapi`, `channel`/`brand` = `iotapitest`, `netStatus` = `4g`, `osVer` = `8.1.0`), the real installation version as three numeric segments, the real device model and a stable installation `deviceId`. IF does not invent a public `clientIp`. Device values saved by older builds no longer override the contract — only `deviceId` and an already-saved `clientIp` survive; switching App ID still invalidates old tokens. Live NetEase acceptance on Yueyue's phone remains unverified; server rejection is shown, not treated as a successful connection. Check connection attempts guest access; Authorize account supplies the official login link, then Check authorization completes login. No cookies or unofficial NetEase server are used.

Create a local playlist and use **+** on search results to add songs from either source. Metadata survives reload and supports IF playlist JSON export/import. Audio, expiring stream URLs and credentials are excluded. Provider playlist synchronization is deferred. Playback rights depend on the user's account/application; unavailable tracks and previews are labelled. Audius restricted streams are not unlocked.

NetEase provides its official lyrics; Audius uses optional LRCLIB matching. LRC follows playback, auto-scrolls within the lyric area and supports line seeking. Plain lyrics stay explicitly untimed; missing lyrics do not prevent playback. The **Listen together** companion/group selector and automatic listening prompt injection have been removed. Old sharing preferences remain inert. A future tool is planned for all companions to request the current song/progress and up to five elapsed lyric lines without selecting recipients; that tool is not implemented in this preview. No music information is automatically sent to chat models.

Responsibilities: `music-store.js` owns metadata/playlists; `music-network.js` fixed-host requests; `music-netease.js` official RSA/auth; `music-providers.js` response normalization; `music-lyrics.js` timing/lookup; `music-player.js` the surviving audio/queue/playback snapshot; `music-connections.js`, `music-app.js`, `music.css` the UI. Android `MusicTransport.java` avoids browser CORS using exact endpoints, and `ConversationFiles.java` reuses the system saver for music JSON. Credentials reuse encrypted Android storage or the existing browser localStorage fallback.

Initial preview verification and the current correction's directed checks are recorded in the [scope and evidence](docs/2026-11-25-music-providers-and-listening.md). All provider/chat checks used synthetic keys and intercepted responses. Real permissions, NetEase device acceptance, browser CORS and phone behavior remain for Yueyue. Preview: <http://127.0.0.1:4181/>. IF-11-25needs music is delivered as source preview; the latest feedback section above records subsequent items and remaining work.

2026-11-24 authorized Personal and General test build: **0.7.19-test / code 29**, available at [.tmp/android/IF-0.7.19-personal-test.apk](.tmp/android/IF-0.7.19-personal-test.apk) and [.tmp/android/IF-0.7.19-general-test.apk](.tmp/android/IF-0.7.19-general-test.apk). It extends the opaque app background through the Android status-bar area when Shared background & glass is off, and stretches the Settings-selected room background across the full viewport. Existing package IDs and signing certificates are retained; device installation remains for Yueyue to test.

The offline build and exact source/APK checks passed: Personal has 148 runtime assets, 16,013,596 bytes, SHA256 `4e12d20ab7cc7aebe6c2ed8d74133763d55b7a466406216cca10bc19750d5608`; General has 139 runtime assets, 9,711,916 bytes, SHA256 `efb50f3f68f8eba48f04bc33b4cc5be321ada830234f9472573c6c6e2092327c`. General private-asset and renamed-hash exclusion passed. Both downloads returned HTTP 200 with exact lengths.

2026-11-24 authorized test build: **0.7.16-test / code 26**, Personal and General in `.tmp/android/IF-0.7.16-*-test.apk`. Includes the current appearance fixes, HOME-derived optical-glass preview and shared chat/voice API accounts. Existing package IDs and signing certificate are retained; 148/140 runtime assets verified. Device installation, WebView performance and real-provider compatibility remain for testing.

## Blur and transparent controls · current source preview

Latest source correction: API connections now offers separate **Add mind connection** and **Add voice connection** forms, plus a disabled **Add image connection · Coming soon** entry. Existing shared connections retain their settings. With Shared background & glass off, Phone and Messages/chat use their native opaque page backgrounds; only shared mode clears them. Personal's Yan/Yueyue default previews were explicitly rechecked. These source changes are newer than the 0.7.16 APK.

The source corrections above are included in the newer 0.7.18 Personal package.

## Shared API accounts and optical glass · source preview

Settings → API connections now manages chat and voice accounts together. One URL/key can serve several companions and both chat and compatible speech. Enable the capabilities your platform supports; compatible audio uses `/audio/speech` and `/audio/transcriptions`, with explicit speech/transcription model IDs and an optional output format. ElevenLabs and DeepSeek voice formats remain available. Proprietary interfaces still require their own adapters; no real-provider compatibility is implied by a mock check.

Contacts choose Chat and Voice connections, their own chat/speech models and Voice ID. Linked requests resolve the current shared URL/key each time; changes in Settings apply without re-entering a key for each companion. Existing configurations are imported when opening Settings/Contacts, matching URL/key/format and preserving legacy credentials. Referenced connections cannot be deleted or have their active capability disabled until unlinked. Usage remains a per-companion device-local counter of API-reported chat tokens; it is not the platform account bill and does not include voice charges.

`connection-bindings.js` owns account references, legacy import and runtime resolution; `model-presets.js` remains the only connection metadata store. `liquid-glass.js` adapts HOME's bounded edge-displacement recipe for visible shared rows/Dock and Liquid bubbles, with its upstream MIT notice included. Chromium gets optical edge refraction; unsupported browsers retain CSS glass. At most ten size-specific filters and 600,000 generated map pixels are active. Global blur, zero-opacity bubbles and transparent Contacts remain effective. Phone/WebView performance and real APIs remain for device testing; no APK was built.

Messages and Phone use the green forest as their default photo card in both editions, with a fixed dark overlay that stays green in light-ink themes. Their individual conversation/contact rows follow Background blur in ordinary and shared-glass modes. Contacts directory rows are fully transparent, without blur, side outlines or shadows; horizontal separators remain. Open app pages release the outer phone's filter boundary so their card blur can sample the room background. Existing custom card photos stay device-local and independent.

Background blur now controls the home background and card surfaces across native pages, including Settings' You, Your companion and API connections. Shared glass keeps every app's Home header and the chat composer/status/attachment layout fully clear; the top-right chat actions are bare SVGs. Native scrollbars are hidden while scrolling remains enabled.

Conversation Appearance adds **Show avatars** directly below Companion bubbles for both speakers and the fixed preview. Bubble Opacity is no longer overridden by shared glass. The inaccurate iMessage option has been withdrawn for later work; legacy preferences render the default shape. The + tray has home-sized Files / Saved / Photo icons, no close x, and closes when tapping outside.

Phone and Messages keep their original photo cards; click either card to select its own device-local image. The personal edition retains the green forest; General retains its public fallback without private asset dependencies. Existing home cover photos remain separate.

31 related Node tests and 42 browser checks passed, with 390/320 screenshots inspected. Source preview only; no APK/version change. [Current scope and evidence](docs/2026-11-24-blur-and-transparent-controls.md). The sections below describe prior deliveries; this section supersedes their iMessage and blur behavior.

## Shared background and chat corrections · source preview

Settings → Home screen → **Shared background & glass**, directly below Floating frame, lets native pages share the existing home background. Empty areas remain clear; UI surfaces use the same low-opacity glass and the home blur value. Custom photos keep their original color, with light/dark text chosen from the local image. Turning the switch off restores the previous page and conversation appearance. Images, avatars, icons and album/game content keep their identity.

Conversation Appearance adds **Show names** for both speakers and groups. Its heading and preview stay fixed while settings scroll. iMessage bubbles now keep a fully rounded body with curved outward tails; the shorter, wider clothing icon sits closer to the notebook. The compact + tray reuses the message footer's heart SVG for Saved. Source preview only, no APK/version change. [Current corrections and evidence](docs/2026-11-24-glass-and-chat-corrections.md).

## Conversation appearance, Notes and home · source preview

Messages → clothing icon opens each conversation's Appearance: Normal/Chatty, Face to face/Faceless, separate user/companion bubble switches, Default/Liquid glass/Frosted glass, opacity/color, iMessage shape and a background photo. Chatty changes presentation only; original indices, selections, quotes, saved excerpts and model context stay intact. Group Appearance starts with five circular avatars per row; pointer drag or arrow keys changes the actual speaking order when the group is idle. The notebook icon opens the existing in-chat note selection.

The + row sits below the composer and above its status, offering Files / Saved / Photo. Photo opens the device image picker, displays the sent image and uses the existing current-turn image adapters; later messages do not resend its pixels. Hearts align with tokens/time, appear once per original text message and are removed from the long-press menu. Pending thought labels vary; actual returned thought text remains unchanged.

Notes uses compact tabs, a favorite-first companion avatar picker, a plain search field and one consistent original body under its speaker/time. Private annotations can be edited and saved directly below their saved original; sharing still excludes them. The home area below the date and above music swipes between pages; only the first page has the companion card, and later pages accept apps across the freed area. Settings → Home screen adds Floating frame and Background blur (0–40 px), applied immediately and stored locally.

`chat-appearance.js/css` owns conversation presentation/preferences and its editor; `companion-order.js` owns the five-column member interaction. Existing `messages-view.js`, `chat-images.js`, `notebook.js`, `app-layout.js` and `appearance.js` retain their respective rendering, current-image, notebook, home-placement and global-home responsibilities.

56 directed Node tests and 34 CLI/visual checks covered 390/320 layouts, desktop, group drag/actual order, photo transport through a mock provider, private annotations, cross-page app placement and refresh restoration. Native Android picker/WebView effects and real providers remain for device testing. **No APK or version change.** [Scope and evidence](docs/2026-11-23-ui-personalization.md). Preview: <http://localhost:4181/>.

## 0.7.15-test · both Android editions

The in-chat note selector and one-tap message hearts are now packaged at Yueyue's request: [Personal](.tmp/android/IF-0.7.15-personal-test.apk) · [General](.tmp/android/IF-0.7.15-general-test.apk). Version code 25; original package IDs and signing certificates retained. This delivery supersedes the source-only status of the in-chat notes section below; 0.7.14 remains the older package.

Offline builds, exact current-source assets (142 Personal / 133 General), entry dependencies, General private-asset exclusion and certificate equality against 0.7.14 passed. Prior 30 related tests and 390/320 UI evidence are retained without repeating them. Android gestures/upgrade and real API behavior still need device testing. [Package evidence](docs/2026-11-22-package-0.7.15.md).

## In-chat notes and little hearts · source preview

Make a note now selects messages directly in the conversation. Empty circles appear beside each visible message; tap a circle or message to check it. Select all includes earlier, unloaded originals; Recent selects since the last valid automatic compression boundary; Clear starts again. The line at the top of the message scroll area selects from the first visible message through the latest, and individual messages can still be unchecked. Summarize sends only selected text in original order. Groups choose their summary companion in the same toolbar. Paging keeps selection, Cancel restores the unsent draft, and Stop/failure keeps selection for adjustment. No range dialog is opened.

Companion text messages have a little heart at the bubble's bottom right, beside the time. Tap to save the original text privately; tap again to remove it from Saved. Existing single-message collections are recognized and restored without duplication. Private annotations/revisions are kept when unhearted and remain in My notes with an explicit collection-state label; empty unhearted entries stay out of My/Saved lists without deleting their snapshots. Long-press uses the same heart action, including for user text. Multi-message collections already saved remain intact. The + → Saved picker never offers unhearted entries; model notebook privacy remains unchanged.

30 related Node tests and isolated 390/320 Chromium flows passed, including discrete selected-only requests, paging/range selection, hearts and failed writes, private annotation preservation, group choice, Stop and a background note completing while another chat is selecting. The source includes this UI; the previously delivered 0.7.14 APKs still contain the earlier range sheet. No new APK/version change in this task. [Scope and evidence](docs/2026-11-22-inline-note-selection.md).

## 0.7.14-test · both Android editions

At Yueyue's request, the previously unpackaged Notes/collections refinements and Settings API manager are now included in both test APKs: [Personal](.tmp/android/IF-0.7.14-personal-test.apk) · [General](.tmp/android/IF-0.7.14-general-test.apk). Version code 24; existing package IDs and signing certificates retained. Offline build and exact runtime-asset checks passed (139 Personal / 130 General), including General private-asset exclusion. These packaging results supersede the earlier source-only status below. Real provider/CORS, Android interaction and long-storage limits still need device testing. [Package evidence](docs/2026-11-22-package-0.7.14.md).

## API connections in Settings · source preview (not packaged)

Settings → API connections now manages named chat connections. Add a name, API type, base URL and key, click Fetch models, search/select a returned model and Save connection. OpenRouter and Anthropic have URL shortcuts; DeepSeek uses Compatible API with its existing URL/key, and Gemini remains supported. Model directory availability and browser access depend on the platform; the manual Model ID fallback stays collapsed. Fetch models only retrieves the directory and sends no chat or connection-test message.

Contacts → API connection → Saved API connection applies the selected URL/model/key and hides the original manual fields and Check connection. Save the contact directly; no repeat setup or automatic Check is needed. Choose Enter connection manually to use the original form. Connections are copied to each contact as before; editing/deleting a Settings preset does not automatically change existing contacts. Managed accounts with the same URL/model keep distinct names and keys. Profile auto-save cannot overwrite a named connection. Keys remain separate from metadata and conversation exports. Delete profile remains available from the contact card, introduced in 0.7.12.

14 focused Node tests and isolated 390/320 Chromium flows passed, covering searchable model selection, Contacts reuse without a network Check, stale request cancellation, edit/delete and storage failure handling. Provider requests were mocked; real keys/CORS and Android remain unverified. No APK/version change. [Scope, official directory references and evidence](docs/2026-11-22-api-settings.md).

## Notes and saved moments · source preview (not packaged)

This section supersedes the Notes behavior described for the installed 0.7.13 test package below. Notes now has bottom Companion / My notes tabs. Companion notebooks stay scoped to their author; My notes includes private notes and saved original excerpts from all private chats and groups. Long-press a message → Save to collection to choose a continuous range and add a private annotation. Human notes are excluded from model notebook search/read and automatic excerpts, including existing human notes.

Messages → + offers Files (the original TXT/MD picker) and Saved. Selected saved excerpts appear in the draft and are sent only with Send. The attributed message contains original speaker/time/text, without private titles, annotations or other saved items. A collection holds up to 100 messages / 60,000 text characters; a message can attach four excerpts within 60,000 characters total. Saved snapshots remain available if the original message is removed.

Make a note uses a separate plain-text request, without chat tools, sticker images or file inputs; it works independently of sticker and Notebook tool permissions. Blank range fields mean the last valid automatic compression boundary through the latest message. Groups first choose a summary companion, defaulting to the earliest-created current group member; that choice also governs one shared automatic summary per group round. Manual notes save the selected range without treating an arbitrary middle range as a compressed context prefix.

Automatic compression retains the five-user-turn grace period and at least twenty recent originals, with early compression near a configured model window. At a known compressed boundary, another independent upward-history gesture loads the preceding originals incrementally, twenty at a time, preserving the scroll position; the Earlier button also works. Old checkpoints retain their one known boundary. Full originals remain stored locally. This improves rendering, not localStorage capacity or backup limits.

56 directed tests passed; isolated Chromium flows and 390/320 screenshots checked, including range selection, private group collections, explicit attachments, Files, and touch/wheel boundary gestures. Provider 400 errors still require a real-provider retest; no paid API request, Android build or version change was made. [Scope and evidence](docs/2026-11-22-notes-collections-refinement.md).

## Notes and compact history · 0.7.13-test

Notes uses the selected Apple Journal icon with IF's existing page style. Each companion has Companion notes and My notes, source links to original messages, and retained earlier versions for user edits. Deleted profiles leave read-only archived notebooks. Notebook permissions govern the companion's own add/search/read tool; Make a note requests a real note and reports whether one was saved. Compression can keep a separate worthwhile note. Future context includes up to three recent notes within 2,400 characters. This is local IF storage, separate from HOME Continuum and the system Journal app.

Chats initially render the latest 20 original messages. Earlier conversation loads 20 more; Back to latest folds them away. Source links open a bounded original-message page with correct Quote/Delete indices. Model compression waits five extra user turns after the configured threshold, retaining at least 20 recent messages. It can trigger early at 90% of a configured model window; 0 means unknown. If recent messages still exceed that configured window, IF stops the request and keeps the originals. Estimates differ from provider tokenizers.

Originals still use localStorage: this reduces initial rendering but does not remove storage quotas, deep-copy costs or current JSON export limits. Notes use IndexedDB. Real providers and phone updates/playback remain unverified. [Scope and evidence](docs/2026-11-22-notes-and-compact-history.md). APKs: [personal](.tmp/android/IF-0.7.13-personal-test.apk), [general](.tmp/android/IF-0.7.13-general-test.apk).

## General preview visibility · 0.7.11-test

按月月要求补打[通用版0.7.11](.tmp/android/IF-0.7.11-general-test.apk)。general的Messages隐藏内置两人聊天和共享群样例，Phone隐藏内置两人电话预览；只改前端版本显示，不删除记录。自建联系人、群、收藏照常，Settings → Our profiles及主屏双头像资料卡仍可用。personal显示保持，原[personal安装包](.tmp/android/IF-0.7.11-personal-test.apk)不重打。范围与验证见[本轮计划](docs/2026-11-21-general-preview-visibility.md)。

## Favorites and task timer controls · 0.7.11-test (current)

当前测试包：[月月版 0.7.11](.tmp/android/IF-0.7.11-personal-test.apk)，默认只构建personal，沿原包名/签名覆盖安装。

Messages每行时间左边的小爱心可收藏群和小机：空心点击变实心，再点取消；Favorites同时列出已收藏的群/私聊，保留搜索和进入对话。`contacts-store.js`在既有本机状态单独保存favorite映射，不混进Profile提示词或导出，不增加模型工具；改联系人资料不会丢收藏，保存失败回滚并在列表说明。`messages-view.js`采用同层会话按钮/收藏按钮，避免点收藏误进聊天。

Tomato Clock移除THIS SESSION及独立标题输入框，标题只读同步Little plan所选任务；任务仍只在A little plan新增/删除。运行与暂停期间锁定任务增删/勾选/选择、模式和时长，使用Pause/Resume、Reset控制；Reset或自然完成后解锁。删除空闲选中任务时清除对应标题。旧记录与正在运行的deadline保留，原工具计时合同不扩展。范围与验收见[本轮计划](docs/2026-11-21-favorites-timer-lock.md)。

## Contact usage and Phone previews · 0.7.10-test

当前测试包：[月月版 0.7.10](.tmp/android/IF-0.7.10-personal-test.apk)，仅构建personal，保留原包名/签名。

Contact Profile的Connection下新增独立Usage卡：累计每只联系人的输入、输出和缓存命中token，从本版首次完成API请求开始，显示Tracked since。缓存是输入的一部分，不重复相加。包括聊天、群聊中该成员、工具续轮、摘要和已保存联系人的连接检查；只用服务商实际报告值，缺失显示Unavailable，部分缺失标为reported。删除消息、导入历史不会增减累计。统计只保存在本机独立键，不放入联系人提示词、模型工具、聊天上下文或对话导出；`contact-usage.js`负责存储与卡片，`chat-api.js`每次完整响应登记，`chat-stream.js`归一化各服务商计数。统计存储失败不会阻断聊天，损坏记录保留原值。

Phone的Your people直接列出两个内置预览和全部联系人，点谁都进入通话预览，保留最小化电话球、还原和结束；头像/名字分别跟随Our Profiles或Contacts。Profile小卡片移入默认折叠的Profiles，展开后仍直接打开该人的Voice API设置。当前均为无连接、无音频的预览。范围与验证见[本轮计划](docs/2026-11-21-contact-usage-phone-previews.md)。

## Shared sticker files and reply tokens · 0.7.9-test

当前测试包：[月月版 0.7.9](.tmp/android/IF-0.7.9-personal-test.apk)，只构建personal，沿原包名/签名覆盖安装。

从Stickers发出的图片现在也登记为当前聊天可读取的文件，`chat_files.list`可查真实file ID，再由`stickers.add`复用目录项、`edit`改名称/描述；不会为同一底层图片重复建表情。纯表情仍不触发回复。小机显式查文件时，从当前聊天已保存的用户表情消息补齐旧版漏登记权限；其他聊天不因此获权。缺图或旧记录没有消息ID/有效日期时不伪造来源，重发表情即可登记。Files应用继续只显示文本和语音，图片仍在Photo/Stickers管理；此处修的是小机的聊天文件工具列表。

小机消息时间左边显示本次回复实际`N tokens`，点击或悬停可看Input/Output。它合计本回复及工具续轮成功模型请求的实际用量，包含服务商报告的思考/缓存相关计数，不是价格，不混入后台摘要等其他请求；服务商未给完整用量时不显示估算数字。完成后保存、重开和JSON往返保留，自动历史/摘要不带计数。联系人卡片累计统计仍为讨论建议，本版未加入。范围与验证见[本轮计划](docs/2026-11-21-sticker-file-sharing.md)。

## Import destination choice · 0.7.8-test (current)

当前测试包：[月月版 0.7.8](.tmp/android/IF-0.7.8-personal-test.apk)。以后默认只打包personal；general在月月明确要求时才打。现有`android/build-test.ps1`默认personal，可按明确需求传`-Audience general`或`-Audience both`，原工具链/包名/签名保持。

Contacts → Import conversations选文件后，每段对话都有**Import into**选择框：默认**New companion**，也可选择已有小机。同名不会自动关联；选择已有小机后追加消息，保留原历史、头像、提示词、API/Voice/工具配置、草稿与Key。确认前不写入，取消保持原记录。

仅同消息ID且完整内容一致时跳过重复；引用随追加/跳过位置调整。旧记录没有消息ID时按原顺序追加，不根据相同文字猜测重复。同ID内容冲突会保留原记录并提示整批未导入，保存失败同样回滚；目标小机仍在回复时先结束或Stop再导入。文件和表情继续只带原引用，不额外迁移实体。JSON格式与旧版兼容，详见[本轮计划](docs/2026-11-21-import-contact-choice.md)。

## Streaming and current stickers · 0.7.7-test (current)

当前测试包：[月月版 0.7.7](.tmp/android/IF-0.7.7-personal-test.apk) · [通用版 0.7.7](.tmp/android/IF-0.7.7-general-test.apk)。沿各自原包名/签名覆盖安装，旧包保留；下方为历史版本说明。

本次用户消息与文字同发的表情以真实图片传给所配置的模型，后续自动历史/摘要不再带入表情图片或名称描述。群聊各成员读取同一个用户消息附件；工具续轮保留本次图片。纯表情仍按原选择保存发送、不触发回复。图片本机缺失或接口明确拒绝图片时，仅本次改传名称描述和真实不可见状态，让小机自然回应；拒图仅降级一次，不更换模型，不重试认证/额度/网络错误。

正文和API实际返回的thinking使用同一条流接收，正文逐步显示；thinking为浅灰流光文字，默认收起、点击或键盘展开，完成后保存在本机供重开查看。历史自动上下文/摘要不带thinking，JSON导入导出保留该字段；服务商不返回思考时不会伪造内容，也不强制开启模型思考。系统减少动态效果时停用流光。Stop、删除或断流不保存半成品；已完成的工具动作保持原行为。

`chat-images.js`负责本次图片输入与拒图降级，`chat-stream.js`负责三协议SSE及工具/思考签名组装，`chat-response-view.js/css`负责临时回复与thinking展示。验证和边界见[本轮计划](docs/2026-11-21-streaming-and-current-stickers.md)。

## Quote and delete messages · 0.7.6-test (current)

当前测试包：[月月版 0.7.6](.tmp/android/IF-0.7.6-personal-test.apk) · [通用版 0.7.6](.tmp/android/IF-0.7.6-general-test.apk)。沿原包名和签名覆盖安装，旧包保留；下方为历史版本说明。

长按消息约半秒可选Quote/Delete/Cancel，桌面也可右键或聚焦后按Enter。引用在输入框上方预览，可点×取消；发送后气泡显示原话，模型上下文也包含引用。引用只关联当前聊天的原消息；删除原消息后关联卡片随之移除，对话JSON保留有效引用，旧版无ID记录兼容。删除同时更新本机记录、前端和后续上下文，清除此聊天所有派生摘要并停止在途回复。已经发往服务商的内容无法撤回，已完成工具动作与附件实体保留。

8项新功能定向检查与一次390px合并页面冒烟通过，覆盖引用发送、删除重开和在途取消；仅合成记录与模拟API。职责与范围见[message actions](docs/2026-11-21-message-actions.md)。

## Clear tools and ordinary text · 0.7.5-test (current)

当前测试包：[月月版 0.7.5](.tmp/android/IF-0.7.5-personal-test.apk) · [通用版 0.7.5](.tmp/android/IF-0.7.5-general-test.apk)。沿原包名/签名覆盖安装，旧包保留。

普通文字直接回复，表情统一使用`stickers`的list/send动作，原read/add/edit/remove保留。运行时撤下send_message及其终结分支和重复提示，改在工具schema内说明动作、参数条件与分页单位，按动作校验必填项。默认五项工具完整JSON为3,649字符（不含可选语音或远程MCP）；思考和自动工具选择保持，不增加格式化全文、退回或自动重试。

`chat-context.js`仅负责模型输入的文字投影：不再把表情附件资料合成到聊天正文，并去掉assistant旧历史副本中的已知错误标记。手机保存/显示/导出不改，用户原话不改；摘要采用同一投影，显式conversation_search读取仍忠实返回原始记录。表情图片的本机发送/显示保留，本轮未新增真实像素的识图传输。月月选择仅发表情时照常保存、这次不请求回复；带文字时正常回复。

36项定向Node、CLI实际点击图文发送/重开图片及纯表情无新增API请求通过。模型仍自行选择工具；未使用真实Key或调用付费API，DeepSeek实际选用效果待试用。旧message-submission.js仅保留历史源码，入口不加载。范围与证据见[tool clarity](docs/2026-11-21-tool-clarity.md)。

## Complete message submission · 0.7.4-test (current)

当前测试包：[月月版 0.7.4](.tmp/android/IF-0.7.4-personal-test.apk) · [通用版 0.7.4](.tmp/android/IF-0.7.4-general-test.apk)。沿各自原包名/签名覆盖安装，旧包保留；下方版本段落为历史。

自建联系人私聊/群聊的首次工具清单提供`send_message(text, sticker_ids)`：小机把完整答复放入text（最多30,000字符），用实际目录ID选择至多8张表情。此前工具暂存的表情/语音/文件保留；完成其它工具后单独提交。APP核验活动目录、权限、参数和取消状态，原样显示并保存最终答复，成功后不再请求模型改写。多工具批次混入最终提交时明确停止，不执行该批次动作；非法ID或提交失败不会保存伪成功。

月月选择保留思考模式、先不强制工具：不设置required/any/ANY，不改变模型/思考参数/Key，不增加自动重试；普通文字回复仍兼容。模型仍可能不选用该通道，不能保证每次都会发表情。连接检查和上下文摘要保持原文字路径。

`message-submission.js`负责完整消息的schema、核验与暂存；`chat-tools.js`负责白名单/执行/保存，`chat-api.js`在成功提交后结束，三服务商沿既有协议传递。39项定向Node检查及真实浏览器模拟图文发送/原文和图片重开保留通过；未调用真实服务商或使用用户Key，DeepSeek实际表现待月月试用。范围和证据见[message submission](docs/2026-11-21-message-submission.md)。

## Sticker reply guidance · 0.7.3-test (current)

当前测试包：[月月版 0.7.3](.tmp/android/IF-0.7.3-personal-test.apk) · [通用版 0.7.3](.tmp/android/IF-0.7.3-general-test.apk)。沿各自原包名和签名覆盖安装，旧包保留；下方版本说明为历史。

针对DeepSeek把表情写成`[sticker:xxx]`文字的反馈，补清楚表情工具的“查目录→按ID发送”步骤；历史表情明确标为附件元数据，启用表情时提醒模型通过原生工具发送。正文标记不会被解析执行，不增加自动重试或强制调用。现有工具、权限、聊天和素材存储保持。18项定向Node检查通过，含三服务商的请求提示/关闭权限/list→send→保存附件模拟；未调用真实服务商或使用用户Key，实际DeepSeek表现仍待手机试用。

## Free placement and task focus · 0.7.2-test (current)

当前测试包：[月月版 0.7.2](.tmp/android/IF-0.7.2-personal-test.apk) · [通用版 0.7.2](.tmp/android/IF-0.7.2-general-test.apk)。沿各自原包名/签名覆盖安装，旧包保留；下方0.7.1及更早版本说明作为历史。

- 长按APP后自由拖动。拖进/拖出底栏直接改变数量（1–4个）；底栏已满时拖入替换目标位置，最后一个底栏APP可与上方APP交换。移除右上角Dock数量选择器。
- 拖动到屏幕左右边缘或页码上停留约0.65秒换页，可放到下一页的空位；编辑时末尾提供空页。空位和跨页位置会保存，图标不会自动挤回上一页。当前页空出的图标行释放高度，卡片可往下拉，最后一档贴到可用边界；播放器仍可见。中屏每页八位，矮屏每页四位，切换页面按该页占用重新计算卡片上限。
- general隐藏PlayTogether主屏入口，程序、房间和现有实现保留；personal入口保持。没有删除原素材或私人版功能。
- Tomato Clock点待办文字即同步事件标题并启动Focus；勾选框只标完成。重复点正在专注的同一事项不重置时间，暂停的同一事项可点回继续；换另一事项前先Reset，避免无意覆盖。标题、当前事项和剩余时间重开保留。

30项Node与CLI真实拖动/跨页/底栏增减/卡片边界、general隐藏/personal保留入口、待办启动/自动标题/重开/继续计时通过。Key补充反馈为0.6升级0.7.1，旧版Key只存在内存；依月月“先改UI”，本版未另改凭据实现。

## Time lookup · 0.7.1-test (current)

当前包：[月月版 0.7.1](.tmp/android/IF-0.7.1-personal-test.apk) · [通用版 0.7.1](.tmp/android/IF-0.7.1-general-test.apk)。分别沿各自原包名和签名覆盖安装；以下0.7及更早包说明为历史。

新增内置工具 `current_time`，小机可查当前日期、时分秒、星期、时区、UTC偏移及UTC/Unix时间。默认使用手机/浏览器时区，可选IANA时区（如`Asia/Seoul`）；读的是设备时钟，不联网、不需额外Key。默认开放，在Contacts → Profile → Tools & Memory的Current time开关可按小机关闭，Tools内置能力列表也可查看。私聊和群聊都沿现有工具注册和权限复查。

26项Node检查、CLI真实浏览器调用/Tools清单/Profile开关、双APK离线构建和118/109资源校验通过；没有调用付费API。0.7的真机Key保留和后台休息提醒仍待月月试用反馈。

## UI feedback · 0.7-test (current)

浏览器验收固定复用项目名会话 `RPphone-IF`；下方旧 `rp-phone` 会话名说明已由全局浏览器规则取代。

当前两份测试包：[月月版 IF-0.7-personal-test.apk](.tmp/android/IF-0.7-personal-test.apk) 与 [通用版 IF-0.7-general-test.apk](.tmp/android/IF-0.7-general-test.apk)。月月版沿原包名和签名覆盖安装；通用版独立包名 `com.yueyue.ifphone.public`，可与月月版共存。以下旧版本说明作为历史保留，本节为当前行为。

- 主屏中号卡片下面两排八位，超出分页；高度不超过680px的矮屏四位/页。上下图标同尺寸，底栏更宽。长按图标 → **Dock** 选择1–4个，再拖动替换/排序，点Done保存；数量和顺序重开保留。
- 月月版保留原头像、封面与默认纪念日。通用版使用指定的单图背景/封面、中性You/Companion头像、空纪念日；默认相册与PlayTogether也不使用个人头像/角色cutout。通用APK排除九份个人头像、封面与角色素材；共用无人物的房间建筑图。浏览器默认通用外观。
- 聊天输入旁只有 **＋**（直接系统选择TXT/MD）与 **Stickers** 两个附件入口，文件/表情先预览再Send；不再打开附件功能菜单。Files只列文本和语音文件，图片继续在Photo/表情管理。Sources包括全部已保存小机、群与设备；文件转发后可按分享过的小机筛选，保留最初来源。
- Chat、Voice和MCP凭据保存在设备，Android用Keystore AES-GCM加密，浏览器使用本地存储；不进入对话导出。旧版只存内存的Key无法从已关闭的旧页面恢复，升级这次需填写保存一次，之后同签名同包名升级/重开保留。卸载或清除应用数据仍会丢失；通用版与月月版不共享凭据。
- Tools改为顶部全宽MCP区，服务器和其他能力卡片收起时固定高度，点击展开；标题缩小。原连接/授权/Profile绑定流程保持。
- Tomato Clock可写事件标题、添加/完成/移除待办，重开保留。棕色环按本次实际时长从空到满，暂停保持；休息结束弹窗可回专注或IF锁屏。Android首次启用休息提醒会请求通知权限，后台以非精确通知提示回APP专注或自行锁手机屏幕；系统睡眠可能延迟，重启/强制停止后不保证提醒。IF锁屏按钮不操控系统锁屏。

验证：24项Node检查通过；Playwright CLI验证390/320布局、Dock 1–4与八位/第二页、Key重载、文本picker、表情预览、Files来源、Tools展开、标题/待办保存、半圈/满圈和休息弹窗两动作；两个离线APK的118/109资源与源码逐字节核对、签名及九份私人素材排除通过。没有调用付费API；电脑未连接Android设备，真机覆盖升级、Keystore和系统后台通知仍待试用。详见[本轮计划与证据](docs/2026-11-21-ui-feedback.md)。

## Phone follows Contacts · 0.6.1-test

最新测试包：[IF-0.6.1-test.apk](.tmp/android/IF-0.6.1-test.apk)，保持包名和签名覆盖安装，0.6包保留。Phone现在直接读取全部真实Contacts，显示同一份名字/头像及`Voice configured`/`Voice not configured`，临时Key缺失不隐藏联系人。声音配置状态依据保存的服务商、地址与Voice ID，不代表服务联通验收；真实电话统一标为`Calls coming later`。点联系人进入他自己的Profile编辑页并展开Voice API；在Contacts保存改名或声音配置后，重新打开Phone即可看到更新，无第二份通讯录或同步按钮。

原两位内置联系人归入折叠的`Call previews · 2 samples`，预览、电话球收起/还原/结束保持，麦克风不启动。Phone本轮不产生模型/声音/MCP请求，也不修改文件隔离或工具权限。390/320页面、空列表、有/无声音配置、无Key、头像、正确Profile跳转、改名/声音更新、刷新与预览生命周期已通过隔离浏览器验收。计划与APK核对见[Phone contacts](docs/2026-11-20-phone-contacts.md)。

## Tools and session memory · 0.6-test

测试包：[IF-0.6-test.apk](.tmp/android/IF-0.6-test.apk)。保持原包名与测试签名，可覆盖安装；0.5包保留。没有嵌入DSH/Node，也没有安装新依赖或修改HOME服务。

- **Tools** 使用Apple App Store图标，展示内置能力、管理MCP服务器、连接测试、工具目录授权和本次会话最近调用的名字/结果。新图标进入主屏，底栏仍四格；既有排序保留底栏位置。每只小机的开关、MCP绑定与压缩设置在 **Contacts → Profile → Edit → Tools & Memory**。默认开放计时、表情、文件读取和当前聊天检索，语音生成需单独勾选并配置Voice API Key，开启意味着允许小机调用付费声音服务。
- **内置工具**：`tomato_clock`查看/启动/取消已有单一计时，不覆盖正在进行或暂停的计时；`stickers`列举/读取/发送/从本聊天已分享图片新增/改名描述/移除，移除只归档目录项，原图和历史消息保留；`chat_files`分页列举/读取本聊天分享的TXT/MD，不修改文件；`conversation_search`在当前聊天原文中做文字匹配搜索、分页精读，可取回被摘要隐藏的内容；`voice_message`用此小机配置的声音服务生成一条WAV/MP3/Ogg附件，保存Files并在气泡显示播放条，不自动播放，每次回复最多一条、正文最多2000字符。群聊保留本群工具范围和独立成员摘要，远程MCP本版仅私聊启用。
- **MCP接入**：Tools → Add server → 填HTTPS Streamable HTTP完整地址 → 可选Bearer Token → Connect / Refresh tools → 勾选允许的工具；再去对应Profile勾选这个服务器。每条服务器配置只能绑定一只小机，避免共用身份凭据；同一地址需要不同身份时另建配置并使用相应凭据。支持JSON/SSE POST响应、初始化、会话头、目录分页及工具调用；单响应1 MiB/请求30秒，单服务器发现最多200工具、勾选最多59，单小机总计最多64。Token仅页面内存，重开需重填。不支持stdio命令、旧SSE独立入口、网页OAuth登录或服务器主动请求/采样；401/403有明确提示。Android采用只供MCP的HTTPS原生传输，拒绝重定向、无通用Shell/系统文件访问，未新增权限；浏览器版仍需服务器支持CORS。模型工具schema兼容性也取决于选定API。未打包家中地址或凭据，正式Continuum尚未连接验收。
- **上下文**：默认25万估算tokens自动压缩，可关闭或设为4000–100万；20万时显示建议压缩。估算采用UTF-8字节数/3，并计入提示词、工具定义与回复余量，不等于模型实际token计数。必须按模型真实窗口调低阈值，默认值不会让小窗口模型获得25万容量。压缩通过当前Chat API分批维护摘要并保留近期至少四条消息；失败、取消、截断或没有缩减时不发布新摘要，原文始终保留。关闭仅停止后续自动压缩，已有有效摘要继续用于上下文；原文导出不含派生摘要，可重新生成。群聊摘要按群和成员隔离。当前历史仍沿用设备localStorage，受容量限制；重要原文请从Contacts导出，文件实体仍无独立备份/云同步。
- **调用与泄露控制**：服务商原生工具字段→统一注册表→已授权执行器，工具结果不作为聊天消息显示；执行前重查权限，Stop/聊天超时会取消进行中的网络工具。已知工具XML、实体编码及DeepSeek DSML标签在保存回复前拦截，不解释执行XML；这不能保证识别所有模型异常文本。每条回复仍最多5次模型请求、每次最多8个调用。已完成的计时/素材操作不会因后续模型报错或停止自动撤回，重试前可查看Tools活动与实际状态。
- **以后做**：电话、屏幕使用时间、查看前台App、专注时禁止切去其他手机App。当前不限制退出IF；以后需Android原生能力和系统授权，不要求为此迁移到Node。

职责：`tool-settings.js`保存服务器目录和Profile默认策略；`tools-app.js/css`为Tools页面；`profile-tools.js`为Profile设置；`chat-tools.js`统一注册/授权/回复附件提交，`builtin-tools.js`复用本机执行器；`mcp-client.js`处理有限的远端协议，Android `McpTransport.java`仅承载HTTPS POST；`session-memory.js`维护派生摘要、原文检索及校验。既有三类API协议、计时、文件与声音模块继续复用。

验证与边界见[本轮计划](docs/2026-11-20-tools-and-session-memory.md)。26项Node检查及Playwright CLI隔离页面联动通过，390/320主屏/Tools/Profile与语音气泡截图已检查；使用模拟MCP和模型、合成WAV，真实付费API调用0。真机原生MCP网络、真实服务商工具选择/摘要质量、正式记忆身份配置及手机体验仍待试用。

## Files, voice messages and Tomato Clock · 0.5-test

当前版本：[IF-0.5-test.apk](.tmp/android/IF-0.5-test.apk)，沿原包名和签名覆盖安装，保留旧包。以下各旧版本说明为历史记录，本节为本轮功能的当前说明。

- **Files** 使用 Apple Files 图标，管理主动导入的 PNG/JPEG/WebP/GIF/TXT/MD，以及 IF 录制的语音；按名字、描述、类型和初始来源筛选，预览/改名/描述。TXT/MD按纯文本显示，不执行HTML。图片10 MiB/1600万像素、文字1 MiB。来源显示聊天名、发送者与本地完整时间，内部用聊天/消息ID；转发保留初始来源，文件详情列出各次分享。文件仅在当前设备，没有云同步或独立文件备份；对话JSON保留引用/来源、不含实体，跨设备缺文件明确提示。
- **Photo / Stickers** 共用Files图片；相册重开保留照片，Add photos导入、Add to stickers打开照片详情填写名称/描述后收藏。原0.4表情升级只增加引用，原图与ID保持。表情移出仍保留历史图片；本轮不提供实体彻底删除。
- **聊天加号** 提供照片/文档导入、选择Files、Stickers、Voice message。附件可单独发送，待发项按聊天隔离。`chat_files`工具只列举/读取当前聊天明确分享的文件，TXT/MD按页读取；图片可由小机取名描述后收藏成表情。原图像素和录音二进制不发送给聊天模型，语音转写作为待发文字；不自动读取其他私聊或整个Files。群成员只获得本群文件范围，原表情目录仍是双方共用目录。
- **Voice API** 在Contacts → 编辑对应小机 → Voice API配置ElevenLabs/DeepSeek、Base URL、Voice ID与模型（后两个模型字段仅ElevenLabs使用）。提供默认地址；DeepSeek的Voice ID可填`tide`/`stella`。Voice Key与Chat Key独立，仅本次页面内存，重开需重填；配置字段保存在本机，不随对话JSON导出。
- **语音消息** 在加号里点Voice message：Record首次请求麦克风权限，最多60秒，Stop后可试听；Transcribe · API才把音频送到选定声音服务，转写成功后与音频一起放进待发区，用户确认Send才交给聊天模型。群聊可明确选择某位成员的声音服务进行转写。小机回复可点Play voice · API生成播放，再点停止；不自动生成付费音频，不保存合成音频备份。离开聊天、隐藏App或取消会停止录音/当前语音请求及播放。实时通话按月月选择留下一轮，Phone仍是原预览。
- **Tomato Clock** 实际专注/短休息/长休息，各1–180分钟，开始/暂停/继续/重置与结束提示；切换IF内页、刷新后按截止时间恢复，专注完成数只计一次。系统挂起/杀进程时不保证准点后台响铃，返回时核算到点；不含任务系统或手机监督。

代码职责：`file-store.js`复用既有IndexedDB，`files.js/css`负责Files，`chat-attachments.js`负责加号；`sticker-catalog.js`与`album.js`引用同一文件；`voice-api.js`、`voice-recorder.js`/worklet、`chat-voice.js`分别负责服务协议、PCM16 WAV录制、语音交互；`pomodoro.js/css`负责计时。Android新增RECORD_AUDIO且仅为包内页面授予音频录制，无相机/文件遍历权限。

定向23项Node检查、文件/计时/语音浏览器隔离流程及旧表情升级检查通过，320px主屏/390px文件、语音配置和计时截图已看；102资源字节核对和离线APK签名通过。语音UI使用合成WAV与模拟ASR/TTS，未录真实麦克风、未调用付费服务；真机麦克风/选文件/服务商CORS与播放由月月试用。范围与证据见[本轮计划](docs/2026-11-20-files-voice-and-timer.md)。

## Android test app

当前版本为 **0.4.2-test**：[IF-0.4.2-test.apk](.tmp/android/IF-0.4.2-test.apk)。Messages右上角建群加号与Contacts图标并排靠拢，间距6px；沿原签名覆盖安装，其余功能沿0.4.1。

最新补充版为 **0.4.1-test**：[IF-0.4.1-test.apk](.tmp/android/IF-0.4.1-test.apk)。Messages右上角加号打开Create group，填写群名并选择2–8位已保存联系人；用户自动计为一位成员，回复顺序沿选择列表的联系人顺序。原底部Chats/Contacts重复导航撤下，页首联系人图标直接进入真实Contacts管理页。

每条用户消息触发群内小机依次轮到一次，成员只收到本群上下文及自己的提示词，不读取各自私聊。每位可以回复或通过group_silence选择安静；安静不保存空消息、不自动催答。后面的成员可看到前面已发送的回复，Stop取消剩余成员；单个失败显示原因后继续，Retry显式开始新一轮成员遍历，不重复保存用户消息。各成员需在Contacts配置自己的API并在本次打开App后填入Key；群聊的安静动作需要服务商支持工具调用。

群目录和历史保存在当前设备，刷新后保留；目前不含群编辑/成员调整或群配置导出，原联系人对话JSON流程保持。`group-composer.js`负责建群表单，`group-chat.js`负责有界的成员回复流程；范围与证据见[Messages groups](docs/2026-11-19-messages-groups.md)。以下0.4及更早说明保留作历史。

最新版本为 **0.4-test**：[IF-0.4-test.apk](.tmp/android/IF-0.4-test.apk)，沿原包名与测试签名覆盖升级，不必卸载。Messages 聊天输入框旁的笑脸按钮打开 Stickers：展开 Add or edit stickers，添加 PNG/JPEG/WebP/GIF（单张最多10 MiB、1600万像素），填写 Name 和 Description；点一张表情加入待发消息，再点发送。可编辑描述或移出素材库，旧消息的图片保留。

自建联系人可启用 Companion can send stickers；模型通过工具按素材名称/描述选择，原始图片不会因此发送给服务商。Compatible、Anthropic、Gemini沿原直连API接工具往返，具体服务商和模型仍须支持工具调用；失败可在表情面板关闭该开关继续文字聊天，不自动换服务商或借用家中Key。工具每条回复最多5次API请求、8张表情，总等待仍受原60秒/Stop约束。

表情目录与图片在本机IndexedDB，消息保存表情ID和描述，不依赖Mac/VPS。对话JSON仍兼容version1，包含表情引用和说明，不包含图片素材；在别的设备导入缺图时显示明确占位说明。卸载或清除应用数据会丢失本机素材，当前没有独立素材备份/云同步。

`assets/sticker-tool.json`复用Home Hub表情工具schema快照，`chat-tools.js`仅做本机执行适配，`chat-tool-protocol.js`处理三类服务商协议；没有把Python Hub、主机凭据或私人资料打入APK，也没有新增Android权限。图片存储在`sticker-catalog.js`，面板与显示由`sticker-picker.js/css`负责，聊天仍沿原联系人和历史存储。范围与检查见[stickers and tools](docs/2026-11-19-stickers-and-tools.md)。

以下0.3及更早版本说明保留作历史记录。

最新版本为 **0.3-test**：`.tmp/android/IF-0.3-test.apk`，继续沿原包名/签名覆盖安装。Settings → Our profiles可分别编辑You/Your companion的名字与头像；Change photo先预览，Save profile保存到当前手机，Restore default photo后再保存可恢复该角色内置头像，名字保持。未保存就离开Settings会丢弃编辑；保存失败会提示并保留之前资料。

主屏、默认Messages、Phone与电话球共用这两份资料，其他联系人继续在Contacts管理，同名也不会自动绑定。资料只在本机，不随对话JSON导出、不含API设置；`our-profiles.js`负责资料/Settings编辑，`profiles.css`负责对应界面，`avatar-images.js`由本页和Contacts共用192px中心头像处理。支持PNG/JPEG/WebP、8MB上限；具体范围与验收见[Our profiles](docs/2026-11-16-our-profiles.md)。下方0.2/0.1的版本说明保留为此前记录。

当前版本 **0.2-test**：`.tmp/android/IF-0.2-test.apk`。沿原包名和签名直接覆盖安装，无需卸载；安装升级不主动清空本机记录。卡片封面现为约75%高度渐变底图，头像随卡片高度调整且在主屏/Messages/Phone共用两个独立打包头像。聊天移除560px最小页面高度，缩小视口时顶栏和输入区保持可见；真机键盘效果仍需月月复验。

主屏播放器现轮播月月指定的英文引句与“自由就是活在有你的世界里--TLZY”：点击Play quotes开始，Pause quotes停住，每4.2秒换行并循环；两行同样大小的细小白色斜体衬线，旧行上移变淡。无音频，打开其他App、回锁屏或页面隐藏时暂停换行，回主屏继续；减少动态效果时只换文字。`quote-player.js`单独负责此交互，仍使用原两排播放器空间。完整范围与验收见[phone feedback](docs/2026-11-16-phone-feedback.md)。以下0.1包说明保留为上一版本记录。

Android测试包为`.tmp/android/IF-0.1-test.apk`，应用名IF，Android 8.0及以上。将APK传到安卓手机后点开安装；若系统询问，只为实际打开该文件的应用允许此次来源安装。它是本机测试签名版本，后续覆盖升级须保持同一签名，不是商店发布包。

界面、封面、相册模型和小屋随包携带，不依赖家里的电脑开机。API仍需联网，使用Contacts里的个人服务商设置；Key仅当前页面内存，重开应用后需要重填。网络请求沿原浏览器fetch，服务商仍须允许跨域；本包未新增原生网络代理，也不保证所有服务商均已联通。

APK与电脑浏览器各有独立本机记录；安装包不包含私人聊天、提示词、备份或参考照片。已有对话可通过Contacts导出JSON再在手机导入，提示词/API配置需另填。手机选图与JSON导入调用系统文件选择，JSON导出由系统选择保存位置；只申请网络权限，关闭系统自动备份。清除应用数据或卸载会丢失本机记录，请先导出需要的对话。

`android/`是原生WebView薄壳：`MainActivity.java`管理页面/生命周期，`LocalAssets.java`读取包内HTTPS资源，`ConversationFiles.java`处理选文件和JSON保存。`android/app/build.gradle`列出运行素材，保持根目录前端为唯一源码；构建时才生成`.tmp/android/web-assets`，不维护第二份前端。

复用现有Windows工具链，不安装依赖：运行`powershell -File android/build-test.ps1`；它使用已有JDK/SDK/Gradle缓存、offline构建并验签，中间文件在`.tmp/android`，测试签名在`.local/android`，不改系统PATH。核对包内容使用`python -B android/verify-apk.py`。具体范围与验收见[Android test APK](docs/2026-11-15-android-test-apk.md)。目前构建、签名、76份资源字节核对和13项Node检查通过；安装、键盘、选图/导入导出、重启保存及具体API联通仍待月月真机试用。

## 项目定位与开发约束

IF 是给月月和少量朋友试用的小范围项目，当前不按正式商业产品建设。以简单、好用、少维护为准，采用能满足实际需求的最轻实现，不提前堆架构。

- 目标是在手机上独立运行，家里电脑关机也能使用；联网调用用户自行配置、自己付费的 API，支持多家服务商。Key 不内置于 APK、源码或日志。
- 优先复用现成能力，主要做 IF 前端与交互适配。先核对 DeepSeek Harness 等现成方案的手机适用性；不能轻量复用时，换更简单的现成方案，不因此自建完整 Agent 后端、工具平台或复制 HOME Hub。
- 只补实际试用必需、现成方案又缺少的小部分代码。工具能力按手机条件和明确需求逐项接入，不默认把整个 Hub 打包进手机。
- 先跑通核心聊天，再做测试 APK 验证手机体验；不必等所有设想功能齐全。多家 API、工具和其他功能按试用反馈逐步增加，不为假想规模增加复杂度。

以上是后续设计与开发的约束，不代表相关功能已经实现，也不构成安装依赖、部署或扩展功能的自动授权。

## 外观与对话文件

当前对话文件入口已移到Contacts：列表页Import conversations先预览名字/消息条数，Confirm import才新建联系人，同名也不覆盖；联系人详情Export conversation只导出这一人的名字与消息。旧JSON version 1仍可导入，Settings旧入口已撤下。详见[contact conversation files](docs/2026-11-14-contact-conversation-files.md)；下文Settings导入导出说明保留为此前版本记录。

封面照片现以透明渐变融入卡片底色，Settings隐藏滚动条但保留滚动。手动选图/导入时应先detach接管该窗口的Playwright CLI，避免文件选择请求被自动化接收；检查记录见[cover upload and fade](docs/2026-11-14-cover-upload-and-fade.md)。

Settings标题和操作控件的视觉修订见[Settings polish](docs/2026-11-14-settings-polish.md)，保留原Theme color四色卡片与功能。

Settings可选择Sage、Rose、Sky、Lilac或自选主题色；Sage保留原来的绿色，Restore default color一键恢复绿色并保留封面。Cover photos可选单图/双图、更换两张封面照片，Restore original cover恢复原封面；头像、纪念日和卡片高度沿原设置。颜色与封面仅保存在当前浏览器，照片/图标/3D素材不会被整页染色。

Settings → Conversation files只使用一种JSON格式：Export JSON导出自建联系人的名字与消息；Import JSON会新增联系人保存对话，不覆盖原记录。文件不包含API Key、API连接配置、提示词或头像；导入后需要为新联系人单独设置API和提示词。文件上限8MB，版本与消息结构先整份校验再导入。完整浏览器资料备份与此对话文件用途不同，原私人备份保留在.local。

本轮计划：[appearance and chat files](docs/2026-11-14-appearance-and-chat-files.md)。10项Node检查与21项隔离浏览器检查通过，月月已手动确认JSON可下载；短屏与夜间截图已检查，手机真机待验。

## 当前文字聊天

Contacts → 创建或编辑联系人 → API connection：选择Compatible API、Anthropic或Gemini，填写Base URL、Model ID与自己的API Key。Base URL填写API根路径，例如Compatible/Anthropic的`https://服务商/v1`、Gemini的`https://generativelanguage.googleapis.com/v1beta`，不要填写完整生成接口路径或查询参数。Compatible服务商的实际根路径以其文档为准。

Check connection会发送一条短测试请求，可能消耗少量API额度，不发送联系人提示词或聊天历史。Save后点Message即可发送文字；每个联系人只使用自己的历史，以及启用的全局提示词和个人提示词。等待时可Stop，失败或未收到回复可Retry；重试不重复添加用户消息。原有样例会话仍是预览，不发送API请求。

联系人和历史沿用本机存储；Key仅在当前页面内存中，刷新后需重新填写。浏览器直连需要服务商允许跨域请求，CORS/网络失败会明确提示，不自动借用代理或家里的后端。本轮只完成网页文字聊天接线：7项Node与14项浏览器fixture检查通过，未使用真实Key/付费API、未打APK，手机真机和具体服务商联通待实测。当前计划：[direct API chat](docs/2026-11-14-direct-api-chat.md)。下文各版本的“离线预览”说明保留作历史记录，本节为自建联系人文字聊天的当前行为。

`index.html` 为入口；`room.css` 为房间与移门；`phone.css` 为透明磨砂主屏、双星底栏与 CD 模块；`app-panels.css` 为浅绿实底应用页；`phone.js` 为手势、时钟、天空和应用预览。

`assets/` 包含最终背景、历史候选、木门及实拍天空；完整生成提示词与图源见 `assets/ART.md`。已有 `reference.jpg` 保持原样，不进入 Git 快照。

预览地址：<http://127.0.0.1:4181/>。使用现有服务管理入口启动，端口占用时不会重复启动：

```powershell
& D:\conda_envs\ai_api_env\python.exe -X utf8 D:\mydsproject\scripts\home_services.py serve 4181 D:\RPphone-IF
```

启动器沿用已有家中工具，网页和素材均从本目录提供，不需要安装依赖。浏览器固定预览会话为 `rp-phone`。

后续 IF 计划入口：`docs/2026-10-09-rp-phone-pomodoro.md`。其中旧目录、早期视觉与家庭番茄钟内容为原始讨论记录，当前 IF 源码路径以本页和计划的迁移说明为准。

`verification/` 保留专属检查脚本、截图和迁移指纹。最终验收脚本 `verification/verify-if-1-final.js` 可用现有 Playwright CLI 运行；旧辅助脚本只是历史记录，含旧路径时不直接执行。

前端 1.0 视觉完成：双移门、方形美式格子窗、实拍天空、薄荷绿柜与黑台面、透明磨砂深度凝实、五个应用预览、白透明 CD 模块、双星底栏。应用后台、真实音乐、设置存储、原生 APP 和 Safari 真机验收仍未完成。

迁移后的版本保存在本目录本地 Git，不配置远端。迁移前历史仍可在家里仓库查到：`417fa31`、`c851982`、`6f41d52`、`a473feb`；不把家中完整仓库或资料带入独立项目。


## 2026-10-21 lock screen and icon themes

锁屏新增真实本机时间与英文日期，沿用个人网站IF例图的居中衬线排版；双移门与原解锁手势、主屏磨砂保持。Settings → App icons 可选择Classic / Clear，立即生效并保存在浏览器localStorage；存储不可用时本次仍可切换。Classic用Apple官方指南图标，Clear是透明玻璃衍生版，来源与素材边界见assets/icons/SOURCES.md。

脚本继续原生defer顺序，不需构建或安装。可直接在浏览器打开本目录index.html；不同浏览器对file地址存储的处理可能不同。原4181启动命令保持不变。本轮尝试启动被自动审批拒绝，未绕过或另启服务；浏览器验收通过隔离的静态资源路由完成，不代表4181服务在线。详细结果见本轮plan。


## 2026-10-21 companion home preview

当前主屏计划：docs/2026-10-21-home-companion-card.md。保留原问候/中文日期，新增双头像卡片、单排四App、无外框长条CD播放器、底部Settings。home-layout.css负责布局；播放器仍是状态预览。两张封面照片和来源在assets/profile/，私人头像原图仅.local/profile-reference.jpg（Git忽略，取源weddingsuit.jpg第二行正面两人），用户参考截图也保持本机。当前可见rp-phone仍采用浏览器本地静态资源路由展示，原4181未启动。

2026-10-21 主屏尺度继续调整：App与底部Settings统一52–64px，全宽底栏，卡片加长，播放器取消自动推底的大空白。矮屏可滚动而不缩小图标，打开内页会保存/恢复主页滚动位置。纪念日可点击卡片日期修改，anniversary.js按本地日历天计时、在浏览器保存；初始日为月月指定的暂定日期，不作为已核实相识史。56项浏览器检查及短屏日期边界补查通过，当前plan仍docs/2026-10-21-home-companion-card.md。


2026-10-21 主屏底栏修订：图标统一48–58px，Settings与回锁屏横条固定在主屏底部；home-scroll只滚动中间内容，四App和音乐之间预留一整行App高度。应用返回恢复中间层滚动位置，卡片标签为Yueyue / Yan。103项五尺寸Chromium隔离检查通过；当前可见rp-phone已刷新，本地服务未启动。


2026-10-21 主屏一屏显示更正：home-content不再上下滚动，卡片和矮屏间距按可用高度适配，四App/整行留位/播放器/固定底栏全部可见；矮屏图标最低40px，Settings一致。应用内原panel-content仍独立滚动。181项九尺寸检查及3项触屏/内页滚动检查通过，可见rp-phone已刷新。前面的主屏滚动说明为历史设计。


## 2026-10-21 Messages preview

Messages包含会话目录（Chats / Groups / Favorites）、Contacts和聊天详情。问候按本机时间显示早上/中午/下午/晚上好，Yueyue；搜索、群组、联系人打开会话、草稿和输入栏可交互。聊天记录单独滚动，顶栏/输入栏固定，返回后主屏仍一屏不滚。

messages.css负责视觉和内部滚动；messages-view.js负责安全模板与线条图标；messages.js负责本页状态和交互，phone.js只挂载/退出并沿原时钟更新问候。全部对话为明确标记的样例；发送只添加本页预览气泡，不联网、不生成回复、不持久保存，刷新恢复样例。真实聊天与Phone新版另做。143项五尺寸检查及相邻/短屏补查通过，当前rp-phone已更新，无后台服务启动。计划docs/2026-10-21-messages-preview.md。

## 2026-10-22 Phone, Photo and soft daylight

Phone目录复用Messages的Yan/Yueyue与原头像。点击联系人进入通话外观：花体姓名、向上淡出的样例原句、音量滑条、红色挂断键；点击头像或Home可收成电话球，在主屏/其他App点击球还原，挂断回目录，回锁屏结束预览。calls.js/css负责本页状态/视觉；无真实通话、麦克风、声音或计时假连接。

Photo是Blender建模的浅粉丝绸蕾丝相册。点书本/Open album展开，左右滑动、箭头按钮或聚焦书本后按左右键翻照片，Close album合上。Add moments选择JPG/PNG/WebP/GIF，日期显示本次加入时间；图片仅本页临时预览，退出即释放，不上传或持久保存。原有玫瑰/雾林仅为明确标记的样例，没有编造保存日期。

album.js/css负责页面与照片，album-scene.js负责Three.js渲染、封面铰链、翻页、隐藏暂停/减少动画和资源释放。WebGL不可用或丢失时使用可继续翻看的平面相册。模型751308字节，107个节点/84个蕾丝线圈；assets/album/create_album.py为可重复生成的Blender源码，silk-album.glb为运行资产。现有Three.js 0.186.1必需文件与MIT许可证精确复用到assets/vendor/three，不需npm安装或外部CDN。

建模工具入口：D:/tools/blender-5.2.3-windows-x64/blender.exe。修改模型后可用该程序 --background --factory-startup --python-exit-code 1 --python assets/album/create_album.py 重新导出。网页模块需要HTTP上下文；当前rp-phone沿用隔离静态路由预览，未启动4181/新后台。

门后房间换为assets/mint-room-soft-v5.png，参考用户style.jpg只调整珍珠奶白柔光；原v4与私人参考图保留，四张天空、door.svg和窗外叠层/门样式不变。生成方式/完整提示词见assets/ART.md。

133项Chromium检查通过，含四尺寸主流程、375短屏/横屏、电话球跨App/还原/结束、3D开合/滑动/键盘/导入日期、WebGL降级、隐藏/减少动画/快速退出释放、Chat/Settings相邻检查；0页面异常、0网络写入。已查看关键截图，Safari/手机实机未验。当前计划docs/2026-10-22-album-phone-soft-light.md。

## 2026-10-23 Album correction (current)

按月月album.jpg参考重做软相册：珍珠白软垫缎面、真实表面起伏褶皱/荷叶边、薄荷刺绣，内含细织纹normal map；闭合时绕立体轴缓慢转动。模型2753728字节/68节点，封面厚度起伏约0.472模型单位，25张弧形书页；D:/tools原Blender重新生成，参考图只读保留在家中.local，不作为模型贴图或提交。

点击相册后，中间单独显示收藏照片本体（object-fit:contain，保持完整比例），相册横放在内容最底部，书脊在下方，纸页向上拱成半圆。展开态不显示翻页箭头/Close album/Add moments等额外按钮；照片左右滑动切换，聚焦书本后左右键也可切换，点底部书本本身或按Enter合上。闭合态保留Add moments；导入后自动展开，仍为本页临时预览与实际加入日期，退出释放。

WebGL降级也保留中间照片/底部半圆书脊轮廓和点书收回。Three.js额外精确复用同版本RoomEnvironment.js，缎面反射与normal map/环境纹理/位图在退出时释放。Phone/房间柔光/门/天空没有改动。最新验证为62项四尺寸布局/交互/触屏/导图/降级检查及10项转动/暂停/键盘/快速退出检查，共72项；此前66/12以及旧版133项记录为历史版本，不作为最新展开形状验收。

2026-10-23 大本本页进一步精简（当前）：闭合页只保留3D本本和Little things, softly kept.，其余本页标题/日期/顶栏/Open/Add/说明及封面文字隐藏或撤下；点击本本展开后沿原半圆书脊/独立照片交互。花边改96组六瓣镂空小花、花心与细连接线/双边细波浪，合成同一FineFloralLace网格；粗缎褶边宽度降至原约四成，刺绣线变细。模型当前5445960字节/66节点，25拱页/软垫/正常3D转动保持。320/390十项定向检查通过，闭合可见文字精确等于指定句，开合后恢复亦一致；截图已看，可见预览更新。


## 2026-10-25 Contacts and offline home

Contacts是独立的本机小机通讯录：创建/编辑名字、介绍、中心裁切头像、全局提示词及每人独立提示词，可关闭全局词并预览实际顺序。API类型/地址/模型仅存配置；Key仅本次页面会话保留、不写localStorage，Check connection明确离线且不发请求。Agent/真实API留待APK前单独确定。

contacts-store.js负责本机资料/提示词及按UUID隔离的历史和草稿；contacts-view.js负责安全模板；contacts.js负责表单、头像和导航；contacts.css负责简洁奶白/鼠尾草绿页面。Contacts点Message进入原Messages，新联系人独立窗口，明确模拟回复；自建联系人历史/草稿可刷新恢复，旧样例保持。编辑草稿离开App后保留，Save/Cancel明确生效；存储失败显示警告并保留当次数据。头像支持PNG/JPEG/WebP、8MB上限并中心裁切到192px。

主屏原留白第二行加入Contacts与PlayTogether，Classic/Clear及Settings预览一致。Contacts Classic采用Apple官方图标，其余新图标来源见assets/icons/SOURCES.md。PlayTogether只搬原客厅/卧室，见assets/playtogether/README.md及来源指纹；没有新游戏/后端/公网房间或聊天接线。

房间改用mint-room-soft-v6.png，并在room.css增加静态散射光与轻微天空降饱和/对比度；夜间光层较弱。原门/四张天空/窗格几何/相册保持。参考.local/style.jpg保持私有，完整内置imagegen提示词追加assets/ART.md。

68项有效Chromium定向检查通过（25流程、31布局/相邻/小屋、12边界）；320/390/375短屏与1440、两套主题及昼/暮/夜截图已检查。0页面异常/网络写入/真实模型请求。补光后另核原窗掩模/夜间光层和截图。可见rp-phone沿既有https://if-preview.test/静态路由展示；4181未启动，无安装/服务改动/部署/APK。手机Safari及Android实机未验。计划docs/2026-10-25-contacts-and-home.md。


## 2026-10-25 Home arrangement and card height

主屏默认上排Phone / Photo / Tomato Clock / PlayTogether，底部Messages / Settings / Contacts，两侧小星星恢复。播放器上方保留两排完整App高度的空白，用于后续歌词；歌词抓取/播放和更多App第二页仍未实现。

长按任意App约半秒进入整理模式，图标轻晃；拖到上四格或底三格吸附，同区排序、跨区互换，点Done退出。顺序以if.appOrder保存在本机，重载恢复；存储不可用仍可当次调整并有提示。键盘聚焦App后Shift+F10进入、方向键换格、Esc退出；减少动态效果不晃动。app-layout.js仅负责这一交互，不改各App内部。

卡片不换位置。拖动双头像卡片下沿的小横条，按一排完整App（图标+标签）高度收放；card-height.js将档位存在if.cardRows。缩小后内部紧凑显示头像和纪念日；可调范围以不遮挡两排歌词/播放器/固定底栏为准，矮屏可能没有额外档位，此时明确提示。聚焦横条可用上下键，Home/End到当前边界。

37项本轮定向检查通过（24布局/拖放/卡片与13真实触摸/错误路径），正常动画四尺寸截图已看；包含取消拖动后松手不误开App、刷新恢复、存储失败可见提示和减少动画。原rp-phone用户文件选择窗口保持不动，另开if-layout可见预览验收并停390×844默认布局。API/后端/图像/既有本机联系人数据不改；Safari/Android实机未验。


## 2026-10-25 Player footprint correction (current)

月月更正：播放器连同歌词总共占两排完整App高度，不能在播放器上方额外留两排空白。现在music-area统一容纳lyrics-space和music-widget，两者合计固定两排；歌词只使用播放器上方剩余部分。前述“上方两排空白”是历史误解，以本节为准。

释放的空间让双头像卡片能够向下扩一整排：390×844实际拖动由220px变299px，刷新保持，也能向上收回。卡片仍只改高度、不改位置；具体可用档位随屏幕实际空间计算。原图标排序/底栏星星/联系人资料不变。

13项本轮定向检查通过：真实向下拖/刷新/收回，320×568、375×667、390×844、1440×900播放器与歌词合计两排及无覆盖；截图已看，0页面异常。未增加歌词联网、后台或API。


## 2026-10-25 Fixed player position

播放器与歌词仍合计两排App高度，整体锚在固定底栏上方；双头像卡片上下调高时，播放器和歌词区域的位置保持不动。卡片可用档位按音乐区上沿计算，保留图标空间。14项定向检查通过：实际上下拖动、刷新、四尺寸最小/最大高度下坐标不变、总两排及无覆盖；本机排序/资料未变，高度测试后恢复原偏好。
# 0.7.12 user feedback

General now keeps the original room, window, cabinet and time-based sky. Settings → Background changes the room image independently from Cover photos; restoring the background restores the original room and sky.

Contacts → contact card → Delete profile reminds you to export conversation JSON first. Deletion removes that private conversation and leaves group history and files intact; the contact leaves its groups. Active replies must finish or stop first. Saved model connections appear as Model presets in API connection, including existing configured contacts. Saving a profile keeps a reusable connection; applying a preset copies provider, URL, model and the device-local key without personality or tool permissions. Fetch models lists available IDs using the entered URL/key; manual Model ID remains available when a provider cannot list models or permits no browser access.

Saved voice attachments appear as a voice bar inside the message bubble. New incoming audio plays once after the reply/round completes while that conversation is visible; history does not autoplay on reopen. Tap to replay, or to start playback when autoplay is blocked. Existing optional Play voice · API stays an explicit paid synthesis action.

Long conversation audit: summaries retain original messages and conversation_search can read them, but current whole-history localStorage writes and DOM rendering do not establish reliable unlimited chat. Proposed next work is incremental message storage, paged history/search/export, then an isolated local Notebook. Music follows this work. Scope, evidence and limitations: [user feedback plan](docs/2026-11-22-user-feedback.md).


## 0.7.17-test Personal

Message action labels now use consistent dark text. A conversation photo covers the full Messages chat and matching Phone call viewport; leaving detail restores the list background. Hold either app photo card for 500ms to restore its default forest; tap still changes the photo. Includes the Mind/Voice connection entries, reserved Image entry, and native backgrounds with Shared background & glass off. Liquid Glass refinement is deferred. Personal APK only, code 27.

## Native keyboard avoidance · latest source preview

`KeyboardLayout.java` now keeps the main WebView above the keyboard using actual IME overlap, with a visible-window fallback for older/OEM systems. It accounts for space already removed by `adjustResize` and prevents WebView from applying the same keyboard space twice. `MainActivity` mounts this container; `keyboard-viewport.js` retains browser input visibility handling. Existing status-bar layout, focus and drafts are preserved.

Java compilation, 18 native geometry assertions using Android API fixtures, and eight 390/320 chat layout simulations passed. This addresses a general gap associated with the DVD-AN80 report; **source only, no APK or real-device confirmation**. [Scope and verification](docs/2026-11-29-keyboard-avoidance.md).


## November 30 UI and background replies · source preview

Chat uses a small wrench and expandable Used N tools log; new tool history survives JSON export/import. Chatty preserves complete and unfinished fenced code blocks with SVG Copy controls. HTML cards follow their own content height, without the extra interactive-preview text line. Browsers retain opaque sandbox frames; Android now uses independent inline WebViews with no host bridges, clipped to the chat and released on navigation. Files previews use a circular top-right close control with no toolbar.

Appearance uses Music-sized segmented options and flat switches. The header follows the measured status bar when the keyboard opens, and Home remeasures the companion card after returning from an app. Music search uses a theme-colored outline magnifier; Tomato Clock draws its leaves above the clock. Home and Music CDs are about ten percent smaller, retaining the 84% cover and translucent rim.

Android source now keeps user-started private/group replies running with a bounded dataSync foreground service while the task stays in the background, then posts a notification after a reply is saved. The service ends on completion, failure or Stop; returning to the Android desktop does not finish the Activity. Notifications omit message content. Focus and break deadlines both use the existing native reminder. Notifications require device permission; force-stop, process loss and system alarm delays remain outside this guarantee. No APK/version update or real-device validation in this delivery. [Scope and evidence](docs/2026-11-30-ui-and-notifications.md).


## Whole-song Home waveform · source preview

The Home Music strip now shows 48 static vertical bars derived from the selected song's actual audio, with the elapsed portion gradually highlighted. The shape does not bounce or change on pause; the Music app keeps its existing seek control. Favorite words retain their original progress display.

`music-waveform.js` reads the current stream independently in the background and uses OfflineAudioContext to compute a compact stereo RMS envelope. Playback does not wait for or pass through this decoder. Only the current song's amplitude values are retained; no audio file is saved. This requires the stream to allow CORS reads and may transfer the song once more for analysis. Denied/unsupported/large/long reads fall back to the ordinary progress line without affecting playback. Current limits are 32 MiB, 15 minutes and a 20-second analysis timeout. Browser fixture validation passed; real provider and Android decoding remain for device trials. No new APK. [Scope and evidence](docs/2026-11-30-home-music-waveform.md).


Home quote correction: Favorite words again retains the preceding phrase in a faded line above the current phrase, starting with the second phrase. The two-line lyrics/quote area is 6px higher to slightly reduce its gap from the apps. The whole-song waveform remains unchanged. Twelve targeted browser checks passed; source-only, no APK. [Scope](docs/2026-11-30-home-lyrics-spacing.md).

## Compression Notes correction · source preview

For the newer eight-update source preview (system music tools, compact import times, smaller CDs, Appearance backgrounds, inline tool chronology, HTML sizing, tighter chat spacing and confirmed Files deletion), see [scope and evidence](docs/2026-11-30-eight-updates.md). System media commands use explicit `source=system` and existing Android notification access; older messages without tool positions keep their historical layout. CDs now use a 60% cover rather than the earlier 84%. Source checks passed; no new APK or real-device confirmation.

Every successful conversation compression now saves its actual summary in the summarizing companion's Notes, independently of the Notebook tool switch. This replaces the older optional-note behavior described above. Companion-initiated notes and Make a note remain available. Failed Notes writes keep a pending checkpoint for retry when preparing a reply or opening Notes, without generating the summary again or duplicating it. Pending copies are preserved before another compression; replies can continue within the configured model window.

Opening Notes can also recover the device's latest valid legacy checkpoint, labelled Recovered conversation summary. Earlier checkpoints already overwritten by an old version cannot be recovered this way. Group summaries retain their actual author's notebook and source conversation; old group checkpoints without an author use the group's current summary companion. Originals remain stored locally. Forty-four related Node tests and thirteen browser checks passed, including 390/320 layouts. Source only; no APK or device update. [Scope and evidence](docs/2026-11-30-compression-notes.md).

## Native call audio foundation

The native `CallTurnState`, `CallUtteranceBuffer`, `CallAudioCapture`, `CallPcmPlayback` and `CallWaveAudio` classes own reply revisions, retained interrupted text, speech pre-roll, single-recorder capture and streamed PCM playback contracts. Source attribution is in `android/THIRD_PARTY_NOTICES.md`. These modules are not yet connected to a call service or the Phone UI; Phone remains a preview. Integration scope and verification are tracked in [the realtime voice plan](docs/2026-12-04-realtime-voice.md).

`CallService` now supplies the foreground microphone lifetime and explicit hangup action. `CallHttpRequest` and `CallVoiceConfiguration`/`CallVoiceTransport` handle cancellable native Voice requests; `CallSpeechChunks`/`CallSpeechQueue` preserve text offsets and serialize synthesis/playback. The complete audio/model session and Phone UI are not connected yet, so this remains an implementation foundation rather than usable calls.

`AppRuntime` owns the single WebView and existing model/tool/store instance while a call, reply or pending save retains it. `MainActivity` attaches a screen; `RuntimeUiBindings` keeps stable JavaScript bridges while recreating screen-only file pickers and isolated HTML views. Closing a screen releases its Activity references without destroying a retained runtime. Device lifecycle behavior and the complete Phone connection are still awaiting integration and verification.

`CallModelBridge` and `call-runtime.js` connect native call commands to `call-replies.js` and the existing companion model/tool loop. Save and close acknowledgements follow actual conversation persistence; failed saves keep the runtime and original message for retry. Phone activation and the complete microphone/playback session remain pending.

`CallSession` now composes capture, ordered ASR, the existing companion model bridge and streamed speech. `CallTranscriptionQueue` bounds recognition backlog; audio focus pauses/resumes the session and a real microphone/model readiness callback controls the connected notification. The VAD implementation, Phone activation and device lifecycle verification are still pending.

`CallWebRtcVad` uses Android VAD WebRTC 2.0.9 from the shared `D:/tools/android-libraries/webrtc/2.0.9/` directory. Override its root with `-PifAndroidLibraries=...` or `IF_ANDROID_LIBRARIES`; `-PifKotlinRuntime=...` can identify an existing Kotlin 2.2.0 jar instead of the existing Gradle cache. No second AAR copy is kept in IF. Third-party notices are included by the future assets stage; Phone activation and real-device voice/background verification remain pending.

`NativeCallBridge` and `call-client.js` now connect saved companions in Phone to explicit native Call/End/Retry actions, microphone permission, per-call volume and observable session/save state. This supersedes the integration-pending statements above: the source path is connected, while actual Android voice/background behavior remains unverified. Calls reuse the saved Mind/Voice connections; recognized pending input and interrupted generated text follow the existing conversation save/retry contract. Scheduled ringing and background music remain separate unfinished work; see the realtime voice plan.

`CallInvitation`, `CallRingerService` and `CallInvitationBridge` own one persistent scheduled call and native timed ringing without opening the microphone. Phone and the opt-in `companion_call` tool share it through `scheduled-calls.js`; answering validates the invitation again before starting the existing call session. Notification/exact-alarm permissions are granted from Phone. Alarm delivery, ringtone output, lock-screen behavior and restart recovery still require Android device verification.

`MusicPlaybackBridge`, `MusicPlaybackService` and `music-playback.js` route Android music through native media playback, a media session and notification controls while retaining the existing provider/playlist/lyrics queue. Screen detachment preserves the playback runtime; explicit notification Stop releases it. Browsers and older shells keep the Audio backend. Actual background audio, lock-screen controls and call-focus recovery still require device verification.

## 0.9.2-test · Personal voice test package

[Personal APK](.tmp/android/IF-0.9.2-personal-test.apk), versionCode 64, 17,394,513 bytes. This package includes the native call, companion-call tool, ringing and music playback source described above. Original package ID/signing certificate are retained; the previous APK is kept. Offline build, v2 signature and 197 packaged runtime assets passed verification, including VAD JNI/runtime and bundled notices. Android voice, background/lock-screen behavior and provider audio still await device acceptance. Hashes and scope: [realtime voice plan](docs/2026-12-04-realtime-voice.md).

Phone source now starts an outgoing call when a saved companion is tapped; incoming calls still need Answer, and restoring an active call never redials. The directory’s top-right settings button opens flat voice-profile and scheduled-call settings. `voice-models.js` supplies shared speech/transcription selectors for API connections and Contacts, automatic model-directory loading, manual fallback and retained inputs; compatible voice-message output defaults to MP3, while native calls keep their own streaming format. This source feedback update is newer than the 0.9.2 APK. [Scope and checks](docs/2026-12-04-realtime-voice.md).

Latest authorized Personal package: [IF 0.9.3-test](.tmp/android/IF-0.9.3-personal-test.apk), code65, 17,398,589 bytes. Includes the Phone and Voice form feedback above; 198 runtime assets match source and APK, original package/signature retained. Offline build and package verification passed; actual provider audio and Android background/lock-screen calls remain for device acceptance. [Package evidence](docs/2026-12-04-realtime-voice.md).


Personal package 0.9.4-test (code66): [download APK](.tmp/android/IF-0.9.4-personal-test.apk), 17,408,287 bytes. Includes the current UI/connection/reading updates, group avatars, independent speaker appearance, themed Tools/common app titles and latest composer SVG offsets. Offline build, original signing identity, 203 source/staged/APK assets and local download checks passed; actual Android/provider behavior awaits device acceptance. No General APK or Photo/Notes expansion. [Package evidence](docs/2026-12-05-package-0.9.4.md).


## Photo books and My Notes categories · source preview

Photo keeps the existing book model, with adjacent-book swipe transitions and PHOTO / STICKERS live collections. + Add creates a book while closed, or imports/selects photos while open. Custom books keep shared file references; an optional linked notebook opens its My Notes category without copying content. New stickers use the imported filename as an initial name/description and remain editable through the existing sticker controls.

My Notes opens a two-column life / meal / chat / work category grid, with rename pens, + category and clothing-icon cover selection. Existing private notes appear in chat through a read-time default; companion notes remain separate. Category pages retain paper cards/search/editing, and chat retains its conversation filter. Category covers share the existing Files image store. Each user note can Start Tomato using its current title, with active timers protected; later note edits affect the next start only.

20 focused Node checks passed. Isolated 390px CLI checks exercised category creation/rename/cover, note save/edit/reopen, save-failure draft retention and retry, category/conversation filters, book creation/swipe, photo/sticker references, linked-category navigation, Tomato title and reload persistence. No APK/version update or phone acceptance. Scope: [Photo/Notes plan](docs/2026-12-05-photo-notes-collections.md).


## 0.9.5-test · Personal and General

Both editions package the latest Photo books, My Notes categories/shaped covers/navigation, enlarged book titles and centered Contacts Delete. Personal: .tmp/android/IF-0.9.5-personal-test.apk (17,416,019 bytes); General: .tmp/android/IF-0.9.5-general-test.apk (10,680,447 bytes). Offline build succeeded; built-in v2 signing checks passed. At Yueyue’s request no additional package checks were run. No device acceptance is claimed. [Package scope](docs/2026-12-05-package-0.9.5.md).
