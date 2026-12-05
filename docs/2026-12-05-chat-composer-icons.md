只调整 Messages 聊天输入栏左侧文件与表情包按钮：统一手绘 SVG，去方框，图标略放大且靠近，为输入框留更多宽度；完成后收工，不开始 Photo/Notes 大任务。

Evidence: messages-view.js currently uses text glyphs ＋ and ☺, not SVG. chat-enhancements.css gives all composer buttons a colored background and 5px gap; sticker-picker.css gives the left buttons 42px widths. Scope: add plus/smiley paths to the existing Messages icon map, keep existing button actions/labels, use them in the composer. In chat-enhancements.css only, make these two controls transparent without border/shadow/blur, use 28px SVG in 34px wide/42px high targets, narrow composer gap to 3px. Keep send/stop/retry styles, text color rules and all attachment/sticker behavior. No other apps or features, dependencies or APK.

Validation: source/syntax/diff checks only for this reversible markup/CSS change, no new tests or browser run. Exact commit/push main, concise HOME DEVLOG result, preserve unrelated dirty files.

User refinement: shift the whole composer row slightly left by changing horizontal padding from 10px/10px to 6px/14px. Total padding stays the same; input gains width from smaller button footprints and gaps.

Result: both text glyphs replaced by the existing plus SVG and matching smile SVG. Icons are 28px, button footprints 34×42px, no button fill/blur/shadow, row gap 3px and horizontal padding 6px/14px. The CSS layout budget leaves 22px more for the input (16px from buttons and 6px from three gaps). Existing event attributes/accessible labels and send controls remain. JS syntax and whitespace/diff checks passed; no browser/device validation or APK.
