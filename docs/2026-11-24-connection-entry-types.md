按月月要求将 Settings 连接页分为 Add mind connection、Add voice connection 和预留的 Add image connection 三个入口；Mind 与 Voice 分别进入对应表单，保留现有连接及小机绑定；修复未勾选 Shared background & glass 时 Phone、Messages／聊天页原底色丢失；本轮源码预览，不延续上一轮 APK 打包授权。

## Scope

- Reuse api-settings.js / api-settings.css and existing connection storage. New Mind records enable only chat; new Voice records enable only voice and never require a chat model or an enable/disable Chat switch. Image is a visibly disabled Coming soon entry, with no storage/API implementation.
- List each existing account's actual capabilities. Existing shared Mind+Voice accounts keep both capabilities, models, key and companion references when edited; no automatic splitting or copying credentials.
- Label companion chat selectors Mind connection consistently. Preserve per-companion models, voices, Usage and all runtime adapters.
- Yueyue reports that ordinary Phone and Messages/chat page backgrounds disappeared. Restore their original page fills in calls.css/messages.css; only shared-glass mode clears them. Keep the already-corrected parent filter boundary and shared controls. Verify both directories and an actual conversation with the toggle off/on.
- Verify the three list actions, distinct Mind/Voice forms, successful saves and reload/legacy shared edit in the existing RPphone-IF browser at 390/320. Include Personal preview in this round because the previous UI checks omitted it. Use synthetic data only, no live API, dependencies, APK/version change or user-data edits.
- Update README, this evidence and HOME DEVLOG; exact local main commit, no remote, leave docs/chatdiscribtion.txt untouched.

## Result

- Connection list now has ordered Add mind / Add voice / Add image actions. Image is disabled and marked Coming soon. Mind forms hide speech controls; Voice forms hide chat models, platform shortcuts and the Chat enabled switch, and save without a mind model. Existing shared accounts retain both editors and references. Contacts labels use Mind connection.
- Restored Phone's original opaque page gradient and Messages/chat's native color gradient; Messages is fully opaque to prevent faint room geometry leaking through. Shared mode's existing transparent override remains unchanged. Both directions of the toggle were verified against directories and a real Yan preview thread.
- 13 existing api-settings/shared-connections Node tests passed. Existing RPphone-IF CLI on an isolated origin: 13 entry-type/Personal checks, eight off/on page/chat checks and a final opaque native-background check passed. Personal Messages and Phone retain both Yan and Yueyue default previews; new Mind and Voice saves, reload, legacy shared key/model/reference preservation and capability labels passed.
- Inspected .tmp/connections-three-320.png, native-phone-false-390.png, native-chat-false-390.png and native-messages-opaque-320.png. Native chat/phone have their paper backgrounds; three buttons fit the small viewport. No main-flow page errors. Syntax/diff checks passed.
- No APK rebuilt/version changed, no dependencies or real APIs. The delivered 0.7.16 APK predates these entry and native-background fixes. Unrelated docs/chatdiscribtion.txt remains untouched; IF local main has no remote.
