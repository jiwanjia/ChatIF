修复新增 API connection 点 Save 时被误报为已有关联，并精简 Settings → API connections 的冗余说明。

Scope: model-presets.js only checks linked capabilities when editing an existing saved connection. Preserve existing edit/delete checks, credentials, saved selections and failure retention. Shorten API settings copy without changing fields or form events. Existing unrelated working-tree changes remain untouched. No APK, dependency installation or data migration.

Verification: reproduce creation with a legacy contact missing connection IDs; verify new Mind/Voice accounts save, keys read back and existing linked capability checks still work. Run the two existing connection test files and JavaScript syntax check. Review and commit only this task's files; normal push to the existing main branch.

Result: legacy-contact regression reproduced the exact error before the fix. After the fix, all 14 connection tests, api-settings.js syntax and whitespace checks passed. New Mind/Voice credentials read back; existing linked capability checks remain. Help is collapsed and voice hints/format labels are shortened. No browser/device acceptance or APK. Original unrelated changes remain. No stable navigation, architecture, file responsibility or active Memo changes.
