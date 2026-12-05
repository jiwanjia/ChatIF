只将聊天输入栏笑脸向左、Send 向右各移动一点，输入框位置与宽度不动。

Scope: chat-enhancements.css uses relative positioning on the existing sticker button (left -2px) and submit Send button (left 2px). Their layout footprints, composer gap/padding and input stay unchanged. Stop/retry controls are excluded. No other features, dependencies or APK. Verify targeted CSS/diff only; exact commit/push main and short HOME DEVLOG.

User refinement: file/plus, sticker/smile and submit Send SVGs follow --if-theme-ink-rgb instead of day-black/night-white. Scope the color override to these three SVGs so textarea/stop/retry keep their existing styles. Send moves another 3px right (5px total), retaining relative positioning and the unchanged input. Check exact CSS/diff, commit/push and append short log only.

Latest refinement: move the smile button another 2px left (from -2px to -4px total), preserving every other position and color. CSS/diff check only, exact commit/push and short log.
