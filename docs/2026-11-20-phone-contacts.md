目的：Phone 同步全部真实 Contacts 的名字与头像，显示声音配置状态并进入对应 Profile 设置；真实电话明确尚未开放，保留原预览，不按临时 Key 隐藏联系人，交付覆盖安装测试包。

## Scope

- User approved the preceding recommendation. Only Phone directory/Profile navigation and required APK version/docs change; no actual calling, audio generation, network, new permissions, dependencies, file scope or memory changes.
- Real contacts come directly from IFContactsStore each time Phone opens; no second saved directory. A saved voice provider/base URL/voice ID determines `Voice configured`, independent of transient key presence. All others remain visible as `Voice not configured`; both show `Calls coming later`.
- Real contact rows enter that same contact's Profile editor with Voice API expanded; save/cancel follow existing editor behavior. Existing two built-in call previews remain in a clearly labelled separate section with preview/minimize/restore/end preserved.
- Touch calls.js/css, contacts.js and phone.js; version 0.6.1-test/code 9, build/verification filenames, README. Leave pre-existing docs/chatdiscribtion.txt and unrelated HOME source changes intact.
- Verify with existing Playwright CLI RPphone-IF only: configured/unconfigured/missing key, avatar/name updates, correct Profile target/save, refresh persistence, previews/ball/end, empty state, 390/320 screenshots. No new Node tests for this small UI change; existing core checks only if affected. Build existing offline toolchain, compare source assets and signing cert, exact local commit (no remote).
- Record result here, README, ignored HOME DEVLOG and existing IF Memo outcome. HOME navigation/architecture maps unchanged.

## Progress

- Implemented using the existing Contacts store and Phone preview module; no secondary contact state or API access. Existing two sample call entries are collapsed separately. Real row opens the matching Profile editor/Voice API section through existing Contacts navigation.
- Playwright CLI RPphone-IF isolated HTTPS fixture passed: empty directory; 3 real contacts; supported complete, missing and partial voice settings; no voice keys; custom avatar; precise Profile target; edited name/voice status reflected on reopen; persisted settings after reload; original preview/minimize/restore/end. 0 page errors and 0 external requests. Viewed `.tmp/phone-contacts-390.png` and `.tmp/phone-contacts-320.png`; no horizontal overflow. No extra low-impact Node tests added.
- Offline APK build passed; `android/verify-apk.py` verified 111 assets byte-for-byte against staged files and sources. `IF-0.6.1-test.apk` size 15,550,541 bytes; SHA256 `3f9ec826696fe3b66c7d141a4e00fb345ffc3f416fe74aab74df438b74cec7bd`; signing certificate matches 0.6/0.5 (`2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`). Version code 9 retains package and original Android permissions. Previous APKs kept.
- README/result, existing IF Memo outcome and ignored HOME DEVLOG updated; no HOME navigation/component map changes because sources remain in the existing independent IF project. Exact local commit on main; no remote configured. Earlier requirements note `docs/chatdiscribtion.txt` preserved; original HOME dirty source untouched. Owned browser closed, unrelated HOME browser kept. Real-device install still for Yueyue to try; no real calling or paid requests performed.
