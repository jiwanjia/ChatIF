目的与需求：在Settings新增统一API连接管理，保存一次后Contacts直接预选使用；保留原手动配置，优先拉取并选择模型列表，界面疏朗适配手机。

## Scope and authorization
- 月月本轮明确要求Settings加一次API后Contacts预选、不重复填写URL/model/Check；随后强调模型列表优先、正常使用不手动输入，UI好看且不拥挤。
- IF唯一工作区D:/RPphone-IF，main，本地Git无remote，承接f357c0b。原未跟踪docs/chatdiscribtion.txt保留；不安装依赖、不改系统、不接音乐/电话/记忆、不打包或改版本，不请求真实付费生成，不读取用户现有Key。
- 复用model-presets.js与credential-store的model凭据空间，不另建连接存储；新增api-settings.js/CSS负责Settings独立列表/编辑页面，接线icon-theme/phone/index；Contacts view/controller仅补预选成功隐藏原字段、切回手动可用。原Profile删除保留，不扩展。

## Behavior
- Settings → API connections：命名新增/编辑/删除连接。每个连接保存API类型、基础URL、已选模型及单独凭据；旧自动保存预设仍可见可编辑，不把Key放列表、导出或正文。支持同平台/模型的不同命名账号；Profile自动保存不得覆盖手动命名记录。存储失败保留旧连接/凭据并报告，不无声报成功。
- 独立管理页按平台/连接/模型三段垂直布局；OpenRouter、Anthropic快捷填入基础URL/API类型，另保留Compatible/Anthropic/Gemini选择。输入URL+Key后明确点击Fetch models，只有GET模型目录，无自动聊天/收费Check；返回列表可搜索选择，正常不输入模型ID。原手动ID仅作为折叠后备。选定模型后Save connection即可，不要求Check。
- 复用已有三平台GET模型目录、鉴权、超时/取消和分页。官方参考：OpenRouter https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties （https://openrouter.ai/api/v1/models；无分页参数默认全表）；Anthropic https://platform.claude.com/docs/en/api/models/list （GET /v1/models、after_id/has_more）。保持现有API版本适配，不扩新协议；模型列表显示平台目录，不承诺当前Key可生成每个模型，CORS/认证失败明确提示。
- Contacts的API connection先选保存的连接，填充一份URL/model/key到该小机并显示简洁摘要，隐藏原手填/Fetch/Check区域；选择手动后恢复原字段。保存不自动发送Check。沿现有复制语义，Settings编辑/删除不自动改已保存小机；不引入运行时绑定、共享权限或改聊天发送链。选择只在当前编辑草稿保留，旧小机原连接和Key照常。
- Settings管理页Back返回Settings，离开/改连接中止目录请求；迟到响应不得覆盖新输入。Keys只到当前用户明确指定的URL；不输出真实Key，不写调试截图/日志。仅隔离fixture凭据验证。

## Verification and closeout
- 有意义定向测试：命名连接增改删/旧预设兼容/独立账号、自动保存不覆盖命名项、凭据分离与写失败回滚；官方OR/Anthropic目录地址与鉴权/分页/失败取消。Contacts不填原字段可保存并用到准确连接，手动模式保留、无重复Check或网络请求。
- Playwright CLI复用RPphone-IF既有窗口，先list/tab-list；隔离localStorage/IndexedDB与假模型目录，检查Settings→Add→Fetch→Search/select→Save→Contacts预选保存、取消/迟到请求、390/320截图与无溢出；不改真实资料。复用现有相关测试，不过度全量回归。
- README保留正文追加新入口/语义与本计划证据，HOME忽略DEVLOG加一短条，Memo IF原反馈保留追加结果；无需改HOME/Continuum地图。精确本地Git提交，核对仅原未跟踪文档遗留；不打APK。

## Implementation and evidence
- Implemented api-settings.js/CSS with a distinct Settings list/editor, three spaced sections, platform shortcuts, explicit GET model retrieval, searchable selection and collapsed manual fallback. icon-theme adds the entry; phone mounts/unmounts and supports Escape/back; index loads the module/style. New UI module remains below 200 lines with one responsibility. Existing Contacts remains its form coordinator, with only selection/copy/manual visibility changes.
- model-presets continues the same metadata/credential storage. Managed records have stable IDs/names and independent accounts; automatic presets remain compatible and cannot overwrite managed records. Named writes validate URL/model/name/key; key-write failure leaves metadata unchanged, metadata failure attempts credential rollback and reports an actual rollback failure accurately. Failed metadata deletion preserves the record/key; cleanup failures after deletion are reported. No real key was read or sent in acceptance.
- Contacts snapshots selected settings into the existing per-contact fields/key on Save. Manual fields/Fetch/Check are hidden for the current selected preset, available again in manual mode; saving a selection performs no generation request and creates no duplicate preset. Profile deletion unchanged.
- 月月追加询问DeepSeek：已有Compatible适配可复用，不增加新协议。官方模型目录 https://api-docs.deepseek.com/zh-cn/api/list-models/ （GET https://api.deepseek.com/models）；已加入该确切地址的模拟合同检查。并非所有兼容中转站都提供目录或允许CORS，不能承诺所有平台均能拉取。
- `node --test api-settings.test.cjs user-feedback.test.cjs`: 14/14 passed. Covers separate named accounts, edit identity, auto-save protection, legacy preset naming, contact snapshot/key/export isolation, named metadata/credential failure rollback, deletion failure, invalid input, documented OR/Anthropic/DeepSeek model directory URLs/auth/Anthropic pagination, and cancelled/failed directory responses without saved mutation.
- Playwright CLI reused RPphone-IF's existing localhost tab with isolated in-memory localStorage, unique IndexedDB and fixture credentials. `.tmp/verify-api-settings.cjs` passed complete Settings add/fetch/search/select/save, OR and Anthropic directory headers, delayed response after URL change, Cancel/Back, Contacts selection/Save without hand-entered URL/model or a network Check, manual fallback, manager edit/delete preserving contact copies, and Delete profile visibility. Three intercepted directory GETs (one cancelled); no real provider traffic; zero page exceptions. Initial real confirm appeared; final deterministic fixture overrides only that isolated page's confirm, and all own routes were removed before reloading.
- Visual inspection: `.tmp/api-settings-entry-390.png`, `.tmp/api-editor-top-390.png`, `.tmp/api-model-list-{390,320}.png`, `.tmp/api-connections-{390,320}.png`, `.tmp/contact-api-preset-320.png`. Separate platform/connection/model cards, padded fields/buttons, native model chooser with search and safe 320px widths; no horizontal overflow in list/editor. Screenshots contain fixture keys only, masked.
- `git diff --check` passed. Original untracked docs/chatdiscribtion.txt preserved. IF has no remote, so closeout is an exact local main commit. No version/APK/dependency/system change. Real platform permissions/CORS, Android and previously reported real Make a note 400 remain separate unverified items.
