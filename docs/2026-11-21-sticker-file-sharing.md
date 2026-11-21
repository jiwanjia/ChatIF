目的与需求：修复从Stickers发送的图片未登记当前聊天文件权限、导致小机chat_files.list看不到并无法收藏/管理的问题；复用已有表情、不重复创建并保留历史表情不进自动上下文；按月月追加要求在消息时间左边显示实际token用量。

## Scope
- 用户已确认图片来自聊天Stickers，不新增手机选图入口。messages.js发送时将表情底层文件与普通附件一起登记原IFFileStore.share收据，纯表情不触发模型回复规则保持；不向消息.files额外复制图片标记或实体。
- sticker-catalog.js提供表情→底层文件引用与共享方法，复用现有files/images与catalog映射，不复制blob。显式chat_files.list前，仅从当前聊天真实用户消息的表情引用补齐漏登记权限；已登记的不重复写，不扫描其他聊天/导入全库，图片缺失跳过，取消及时中止。旧无消息ID/有效时间的记录不伪造来源，需重发表情。
- builtin-tools.js仅files.list接入上述当前聊天回补，stickers.add说明同图复用已有条目，改名称描述用edit；现有权限隔离/目录/模型自主调用保持。不更改Files UI仅显示文本语音的既有选择。
- 只读审计证据：messages.js仅在files.length时share；用户Stickers在message.stickers；chat-images只加载像素；IFFileStore.list按shares过滤、stickers.add先allowed，故识图和可管理文件之间断开。
- 文件范围：sticker-catalog.js、messages.js、builtin-tools.js、新定向sticker-sharing.test.cjs，Android0.7.9-test/code19与打包/验包版本、README/此plan。原未跟踪docs/chatdiscribtion.txt不改。
- 月月追加token显示：chat-stream.js保留三服务商实际usage（compatible末尾无choices用量块、Anthropic累计usage、Gemini末尾usageMetadata），chat-api.js统计本回复成功模型请求及工具续轮的总量；不将压缩摘要等其他请求混入，不估算缺失数据。stream_options.include_usage按兼容协议请求。
- chat-response-view.js/css和messages-view.js在小机消息时间左侧显示N tokens，点击/悬停可看Input/Output，默认不展开；服务商没有完整用量时隐藏，不显示虚构0。chat-tools/contacts-store/conversation-files保存/导出/导入usage，旧记录无此字段兼容，自动上下文/摘要不带usage。新增必要用量定向检查并并入一次页面冒烟，不扩全量测试。
- 验证仅上述链路定向Node及一次CLI合并冒烟：发送→file list→add复用/edit→重新打开；旧漏登记当前聊天可查、另一聊天不越权、重复列表无重复写、缺图/取消，历史自动上下文仍无表情信息。沿现有模拟API不读真实Key、不调用付费服务。
- 默认只离线打personal，核对包内资源/版本/原签名；IF main精确本地提交（无remote）。README登记本版，HOME DEVLOG按现有忽略追加短结果，Memo更新试用；无HOME入口/架构/索引稳定变化，不机械改地图。不安装依赖/改系统/部署HOME/删除数据。

## Starting state
- IF main eb8c7fc，唯一原未跟踪docs/chatdiscribtion.txt在前轮plan已明确保留。本轮不带入其他任务。

## Verification
- 表情共享4项新Node定向通过：底层文件映射/list/add复用/edit、当前聊天真实用户引用回补/他聊无权限、幂等/缺图/旧无来源不造收据、取消与群聊隔离。只加载相关源码及内存IDB夹具，不安装依赖。
- token新增3项Node定向通过：三协议实际usage及末尾空choices/cumulative事件、工具续轮求和/缺失隐藏、JSON往返/非法计数拒绝/不进后续模型消息。未重跑原全量测试。
- 一次CLI 390/320合并冒烟通过：真实Stickers纯表情发送即登记文件且0模型请求；后续4次全模拟请求list→add→edit→正文可查本次/旧漏登记图片、复用原ID并保存改名，原文件/目录数量不增、历史自动输入无表情信息；实际usage4×12=48，Input40/Output8，显示时间左边、点击展开/重开保留、320无横向溢出，failures=[]/errors=[]。无真实Key/付费调用。截图.tmp/sticker-sharing-tokens-{390,320}.png。
- 协议参考：[DeepSeek Chat Completion](https://api-docs.deepseek.com/api/create-chat-completion/)、[Claude streaming](https://platform.claude.com/docs/en/build-with-claude/streaming)、[Claude cache usage](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)、[Gemini usageMetadata](https://ai.google.dev/api/generate-content#UsageMetadata)。
- 月月随后询问联系人卡片累计/周统计的取舍，已建议独立累计、自开始统计起、删除不减/导入不重计；尚无实施确认，本轮不扩加卡片统计。
- 0.7.9-test/code19 personal离线构建通过，仅personal35项任务；127资源逐字节对应源码、原包名与证书SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538保持。APK15,936,875 bytes，SHA256 7c819fd421d87a50f3eb4fcec4db3ecbbf12dace167a010912aea00b4b13253d。未生成本版general，旧包/图片/其他聊天保持。
- HOME导航/架构/索引复核无新稳定入口或职责归属变化，IF README维护本轮使用说明；仅HOME本机忽略DEVLOG追加短结果，HOME其他任务tracked dirty未动。本轮代码本地main精确提交，无remote；原未跟踪docs/chatdiscribtion.txt保留。
