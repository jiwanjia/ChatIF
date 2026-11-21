目的与需求：Import conversations 可逐段选择新建小机或关联已有联系人；追加聊天并跳过可确认的重复消息，保留已有历史、联系人配置和Key；以后默认只打personal，general等月月明确要求再打。

## Scope
- 在既有Contacts导入预览的每段对话下面增加Import into选择框：New companion为默认，其余为现有真实Contacts；不自动按同名关联，不选择群组。保留名称/条数预览、Confirm/Cancel和迟到文件读取保护。
- contacts-store.importConversations接受逐段目标ID列表；省略保持旧的新建行为。只追加到指定联系人，保留原头像/提示词/API/Voice/工具配置/草稿/Key；所有目标检查完后单次保存，失败回滚本轮状态。只复制涉及的消息数组，不备份全库。
- 用非空消息ID及完整消息内容核对可确认重复，重复消息映射到已有位置，引用随映射重定位；同ID内容冲突拒绝整批，不覆盖。无ID旧消息按原顺序追加，不仅凭相同文字推测重复。保持原有消息/引用位置和JSON/thinking/附件引用契约，不迁移图片实体。
- 正在回复或保存消息的联系人不接受导入，提示先结束；messages.js仅暴露是否在忙的只读查询，不新增自动停止行为。
- 文件范围：conversation-files.js、contacts-store.js、contacts.css、messages.js、verification/conversation-files.test.cjs；Android版本0.7.8-test/code18及构建/验包脚本、README与此plan。android/build-test.ps1默认Audience=personal，可显式选general/both，不构建general。保留现有docs/chatdiscribtion.txt。
- 验证仅本导入合同的必要新增/既有定向检查与一次CLI合并冒烟（选择前不写、逐段选择/同名不误合并、取消、确认追加、重复跳过、原配置/原历史/引用保持、390/320）；复用现有离线personal构建，核对资源/签名/版本。无真实Key/付费API、新依赖或HOME服务变更。
- README追加本版与personal默认交付约定，DEVLOG追加本机短结果（现有Git忽略），Memo更新用户级试用项；HOME地图/架构/索引仅复核有无稳定导航变化。IF main精确本地提交（无remote），本轮无tracked遗留，原未跟踪文档保持。

## Evidence
- 当前IF main 5909ea2，唯一原未跟踪docs/chatdiscribtion.txt在前轮plan已有归属记录，本轮不改。
- 旧importConversations只新建，界面已提供逐段名称/条数与确认取消；本轮从此入口增加选择，不另建导入流程。
- 原导入直接修改state后persist，保存失败不会回滚；追加已有记录必须改为本轮一次提交/失败回滚，避免失败后内存表现为已导入。

## Verification
- `node --test verification/conversation-files.test.cjs` 8/8通过（原4项+新增4项）：原JSON/单人导出保持、新建与已有目标混选、多段同目标、重复与引用映射、无ID保留、原配置/草稿保持、同ID冲突/目标失效/正在回复阻止整批、写入失败回滚和重试。
- 一次CLI合并390/320页面冒烟通过：逐段选择/default New、同名不自动关联、选择与取消不写、确认仅创建选择的新联系人、已有小机追加且原资料/Key/草稿/历史保持、重复再导入跳过、刷新保留，failures=[]/errors=[]。最初fixture使用CLI不可用的Buffer失败于选文件前，已改复用浏览器DataTransfer/File完成同一冒烟。截图.tmp/import-choice-{390,320}.png已查看。
- 本轮仍为独立IF入口，README维护文件职责与使用变化；HOME_MAP/PROJECT_MAP/FILE_INDEX无稳定导航变化，不机械改写。DEVLOG沿当前忽略规则追加本机短结果，HOME其他任务dirty保持。
- personal默认离线构建成功，仅35个personal相关任务，无general构建/0.7.8 general产物；首轮单任务字符串被PowerShell按字符展开，已将任务显式包装为数组后重跑构建通过，不扩大验收。
- 0.7.8-test/code18，personal 15,934,951 bytes、127资源逐字节对应源码，v2验签及原证书SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538通过；APK SHA256 ea9aca184474913793bdfc3111f8902fb4cce736781ed04b22c3351e72cde910。交付.tmp/android/IF-0.7.8-personal-test.apk，手机覆盖安装/系统文件选择待月月试用。Memo已更新试用范围与personal默认偏好。
