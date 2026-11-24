按月月对 IF 0.7.17 的真机反馈，移除锁屏 UI PREVIEW，让全屏首页顶部复用 Android 系统状态栏时间，聊天背景默认拉伸到详情页全屏，并把 Files/My notes 来源改为默认 ALL 的头像选择器，同时说明私人笔记用途并用细格线标出输入范围；已交付 Personal 0.7.18-test（28），本轮仅补关闭 Shared background & glass 时让纯色应用背景铺满系统时间栏，并让 Settings 主背景图拉伸铺满，交付 Personal 与 General 0.7.19-test（29）。

## Scope

- Remove the lock-screen `UI PREVIEW` caption.
- In the Android app, render under a transparent system status bar. Only in the non-floating full-screen home state, hide IF's duplicate web clock and let the real system clock occupy the top-left status row.
- Stretch a selected conversation background across the whole Messages/Phone detail viewport by default.
- Replace Files `All sources` and My notes conversation selects with the existing avatar-orbit interaction. The first and default choice is visibly `ALL`; keep device, contacts, groups and archived sources selectable.
- Rename the vague My notes action to `New private note`, explain that these notes are visible only to the user, and add a subtle SVG grid to note text areas.
- Touch only the relevant existing HTML/CSS/JS/Android activity, this plan and HOME DEVLOG. Keep `docs/chatdiscribtion.txt` untouched. No dependency, data migration, provider call or APK build.

## Verification

- Run relevant existing Node tests and syntax checks for changed JavaScript.
- Reuse the single `RPphone-IF` Playwright CLI session to inspect Personal 390/320 layouts, full-screen status-row behavior, stretched chat background, Files source picker, My notes ALL/contact filtering and private-note editor.
- Review screenshots and the exact diff; commit locally on `main` with no remote push.

## Result

- 33 relevant existing Node tests passed; all changed JavaScript parsed, and `git diff --check` passed.
- The existing `RPphone-IF` CLI session verified Personal at 390×844 and 320×700: no `UI PREVIEW`, simulated native full-screen hides the duplicate web time at top 0, Files and My notes default to pressed `ALL` avatar choices, contact filtering works, and the private-note explanation/grid remain visible without horizontal overflow.
- An asymmetric test image rendered as two equal full-height halves with `background-size: 100% 100%`, confirming whole-detail stretching; browser console reported zero errors/warnings. Android status-bar overlap still needs Yueyue's next installed build for physical-device confirmation.
- No APK was built. `docs/chatdiscribtion.txt` remained untouched.

## Authorized Personal package

- Yueyue subsequently asked to package the completed source. This authorization supersedes the source-phase `No APK` boundary only for one Personal test build: `0.7.18-test` / versionCode `28`.
- Reuse `android/build-test.ps1 -Audience personal`, the existing offline D-drive Android toolchain, package ID and signing certificate. Update only the current version/delivery filenames and README package entry. Keep the General edition, old APKs, device installation, dependencies and `docs/chatdiscribtion.txt` untouched.
- Verify the Personal staged/runtime source and APK byte-for-byte, HTML dependencies, edition configuration, version/package metadata and certificate continuity against 0.7.17. Record the artifact size/hash and local download response before the exact local `main` commit; IF has no remote.

## Package result

- Existing offline build completed successfully; Android Java compilation included the transparent status-bar change. Output: `.tmp/android/IF-0.7.18-personal-test.apk`, 16,013,548 bytes, SHA256 `aa70f81516ce44dfba7f544b53d27cc2740b7f676e8918334223ff34db083dc6`.
- `verify-apk.py` confirmed all 148 staged runtime assets match both the current source and APK byte-for-byte, with the Personal edition configuration and required entry dependencies present.
- `aapt2` confirmed `com.yueyue.ifphone`, `versionName=0.7.18-test`, `versionCode=28`, minSdk 26 and targetSdk 34. `apksigner` verified the package and the SHA256 certificate matches 0.7.17: `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`.
- The existing local download server returned HTTP 200 and exact Content-Length 16,013,548. No General build, dependency installation or device installation occurred; old APKs and `docs/chatdiscribtion.txt` remain untouched.

## Authorized 0.7.19 follow-up

- When `Shared background & glass` is off and an app is open, extend the opaque panel color across the whole phone viewport so the transparent Android status-bar area has the same solid background.
- Stretch the Settings-selected room background image to the whole viewport instead of cropping it with `cover`.
- Yueyue explicitly authorized both Personal and General test packages. Deliver `0.7.19-test` / versionCode `29` with the existing offline toolchain, package IDs and signing certificate; do not install either APK.
- Reuse the single `RPphone-IF` Playwright CLI session at 390×844 and 320×700, verify the two CSS behaviors and console, then verify both staged/runtime asset sets, APK contents, metadata, certificates, artifact hashes and local download responses.
- Keep dependencies, old APKs and `docs/chatdiscribtion.txt` untouched. Update README and HOME DEVLOG, then commit only the exact IF task files locally on `main`; IF has no remote.

## 0.7.19 result

- With shared glass off, the app-open phone root now uses the same opaque panel color from viewport y=0 through the Android status-bar area. The Settings-selected room image uses `object-fit: fill`, and its open-room camera no longer scales beyond the viewport and crops the edges.
- The existing `RPphone-IF` browser session verified the solid Settings screen at 390×844 and an asymmetric full-viewport image at 320×700. The phone and image bounds matched their viewports exactly; console reported zero errors/warnings. All 19 relevant Node tests and `git diff --check` passed.
- The first General verification exposed `forest-mist.jpg` entering General and stopped delivery. Staging is now isolated under versionCode 29, and the image is included only for Personal; both editions were rebuilt without deleting prior packages or staging directories.
- Final Personal: 148 runtime assets, 16,013,596 bytes, SHA256 `4e12d20ab7cc7aebe6c2ed8d74133763d55b7a466406216cca10bc19750d5608`. Final General: 139 runtime assets, 9,711,916 bytes, SHA256 `efb50f3f68f8eba48f04bc33b4cc5be321ada830234f9472573c6c6e2092327c`. Both passed exact staged/source/APK checks; General passed private-file and renamed-hash exclusion.
- `aapt2` confirmed the Personal package `com.yueyue.ifphone` and General package `com.yueyue.ifphone.public`, both `0.7.19-test` / code 29, minSdk 26 and targetSdk 34. Both certificates match the prior editions: SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`. Both local downloads returned HTTP 200 and exact lengths. Neither package was installed; `docs/chatdiscribtion.txt` remained untouched.
