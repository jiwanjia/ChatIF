按月月反馈加深长按消息菜单文字，将对应小机的聊天背景铺满 Messages 聊天页和 Phone 通话页整页且不影响列表，增加两页顶部照片卡片长按恢复默认森林图；Liquid Glass 留待下次，本轮不改；按月月最新要求仅打包 Personal 0.7.17-test（27）。

## Scope

- Quote/Delete/Cancel use a fixed dark text color and readable light menu surface, independent of shared-glass light ink.
- Reuse each conversation's existing saved appearance background. Apply it to the whole phone app viewport (including common top status/header and bottom composer area) only while that conversation/detail call is open. The same companion ID uses the same image in Phone call detail. Lists, home and other companions remain independent; restore/default and leaving/minimizing must clear the detail image. Keep native page backgrounds when no custom detail image exists and shared mode off.
- Reuse appearance.js appCovers. A 500ms stationary hold on either app's top photo card restores only that card's default forest, cancels pending image completion and suppresses the following picker click. Movement/scroll/cancel should not reset. Preserve tap-to-change and add right-click / keyboard context-menu access, with a short discoverable title. Verify reload and independent cover restoration.
- Only relevant existing JS/CSS/view files, README, this plan and HOME DEVLOG; no Liquid algorithm, API, model/Usage/data changes, dependency install or real-provider call. Keep docs/chatdiscribtion.txt untouched. Exact local main commit, no remote.
- Verify Personal previews, shared on/off, whole chat/call backgrounds and list cleanup at 390/320 with existing RPphone-IF CLI synthetic origin; real file input and pointer holds; relevant existing tests, syntax and diff checks. Inspect rendered screenshots before delivery.

- Delivery: Personal only, version 0.7.17-test / code 27, retaining the existing application ID and signing certificate. Includes the previously committed connection entries and native background fix.

## Verification and delivery

- Existing Node suites: 13/13 passed; changed JS syntax and git diff whitespace checks passed.
- Existing RPphone-IF CLI: 21 checks passed on a synthetic Personal origin, with shared mode on/off and 390/320 screenshots visually inspected. Checked full-page photo placement, list/Home cleanup, matching call/minimize/restore/end, other companion independence, reset propagation, fixed dark menu labels, stationary hold, movement cancellation, independent covers and reload persistence. No page exceptions. One transient mcp-client resource request failed; its current HTTP HEAD is 200.
- Offline Personal build succeeded. APK: .tmp/android/IF-0.7.17-personal-test.apk, 16,012,428 bytes, version 0.7.17-test / code 27, application ID com.yueyue.ifphone.
- 148 staged/runtime assets match current source and APK bytes; Personal edition configuration verified. Existing signing certificate SHA256: 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538. Download HEAD returned 200 and the exact APK length.
- General build deferred per latest user instruction. Android device installation/gestures remain for Yueyue to try; browser verification is not a device installation result. Liquid Glass algorithm remains unchanged.
