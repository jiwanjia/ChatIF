按月月对 IF 0.7.17 的真机反馈，移除锁屏 UI PREVIEW，让全屏首页顶部复用 Android 系统状态栏时间，聊天背景默认拉伸到详情页全屏，并把 Files/My notes 来源改为默认 ALL 的头像选择器，同时说明私人笔记用途并用细格线标出输入范围；本轮只改源码预览，不打包。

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
