目的与需求：完成月月试用 IF 后提出的七项 UI 优化：主屏分页、月月/通用双版本隐私素材、聊天仅加文本与表情两入口、更新保留 API Key、Files 排除图片且可选所有小机、Tools 顶部 MCP 与固定卡片展开、番茄钟标题/待办/深棕进度/休息结束提醒。 追加需求：给 IF 小机增加当前时间查询工具。

## 范围与动作

1. `app-layout.js`、`home-layout.css` 与必要的卡片高度联动：固定四个 dock，主屏四图标一页，左右滑动/页码切换，保持排序及键盘操作。
2. 复用同一前端与 Android 构建，增加打包版本配置；月月版沿旧包名、签名与存储，通用版独立包名，默认中性头像及用户指定 image-1.jpg 单封面。通用 APK 排除月月/砚头像、私人封面与相关个人素材；原文件保留。浏览器默认通用外观。构建阶段只生成配置，不养源码副本。
3. `messages-view.js`、`messages.js`、`chat-attachments.js`：输入旁仅 ＋（直接选择 TXT/MD）与表情入口，继续预览待发表情与文件；保留既有语音模块，不在此入口堆叠功能。
4. 复用联系人/语音 API 与 MCP 凭据入口，统一设备本地凭据保存；Android 使用 Keystore AES-GCM 加密私有配置，浏览器设备本地存储。密钥不进入导出、源码、APK默认值或日志。原包升级保持 applicationId、签名、固定本地 HTTPS origin，不清存储；增加明确保存失败提示。
5. `files.js`：列表与导入只含文本/音频文件，图片由 Photo/表情继续管理；来源选项包含全部已保存小机与群、设备，按最初来源或分享记录筛选，不删旧素材。
6. `tools-app.js/css`：MCP 放最上且全宽，各服务器与其它卡片折叠时固定高度，点击展开；减小标题字体，保留连接、授权、编辑等原行为。
7. `pomodoro.js/css` 与 Android 薄提醒适配：可持久保存事件标题和轻量待办；进度随实际时长填满棕色环（工具自定义时长同样正确）；专注/休息完成不重复计数。休息结束显示独立弹窗，提供进入专注或 IF 锁屏；后台通过非精确 Android 通知提醒回 APP 或锁屏，系统限制如实注明，不新增手机管控。

## 验证与交付

- 现有 Node 检查，补必要的凭据持久化/计时状态/包素材隔离检查。
- 使用现有 Playwright CLI；先 list，当前项目固定 `RPphone-IF` 同名窗口，复用页面；390/320px 页面及交互验收，隔离测试数据，不读取用户 Key、不调用付费 API。
- 复用既有工具链离线构建两个 APK，校验签名/版本/素材、通用包私人文件排除，核对月月版升级身份保持。
- README 追加当前行为/下载入口与边界；本计划记录逐项证据，HOME DEVLOG 只加短结果；精确提交本轮文件。IF 独立本地 Git 无远端，不新增远端。不处理 `docs/chatdiscribtion.txt`（进入时即有的未跟踪文字参考）。
- 真机系统通知准点性/覆盖升级/系统锁屏行为需要手机实测；不能用浏览器通过冒充原生通过。

## 当前证据

- 进入时 IF 为 main，唯一未跟踪项 `docs/chatdiscribtion.txt`；前端及 Android 均 0.6.1，versionCode 9，Key 只保存在 Map。
- 工具目录与 memory_handbook/Memo 已实际读取；现有 .tools Android 链可复用，未安装依赖。

## 月月追加的布局要求

- 中号卡片下面提供两排共 8 个 APP 位置，超出可分页；底栏加宽，图标与上方同等大小。
- 长按编辑时可选择底栏 1–4 个 APP，数量和排序保存在设备；减少底栏名额时其余 APP 回到上方，增加时从上方移入，仍可拖动替换。
- 该要求覆盖上文原“四图标一页、固定四 dock”的初步动作。

## 实施细化与设备边界

- 390×844 中屏两排八位；高度不超过 680px 的矮屏改四位/页，已分别验第二页与播放器边界。底栏图标与上方同尺寸，宽度增加 24px；数量在长按编辑的 Dock 选择器中保存。
- 通用版同时使用指定单图作主屏背景与默认封面；PlayTogether 保留原房间交互，以中性 SVG 头像替换个人 cutout，通用包排除全部九个个人头像/封面/角色素材。房间建筑背景没有人物，继续共用。
- Native Keystore 保存独立 Chat/Voice/MCP key；浏览器 localStorage 设备本地保存，程序不提供跨设备密钥同步。Android applicationId 与稳定 appassets HTTPS origin 保持，清除数据/卸载仍会失去配置。
- ADB 现场设备目录为空，未安装/覆盖任何真机；Android 通知权限、系统睡眠通知与覆盖升级必须实机确认。使用非精确 AlarmManager，不要求精确闹钟/设备管理权限；锁屏按钮回 IF 锁屏，提示中建议用户自行锁手机屏幕。

## 验证结果（2026-11-21）

- Node：`node --test ui-feedback.test.cjs mcp-client.test.cjs tools-memory.test.cjs` 24/24；凭据重载/角色隔离/原生保存失败、计时重开/自定义总时长/重复计数、休息提醒桥接均覆盖。旧MCP测试按新持久凭据合同修订，目录配置仍不含凭据。
- Playwright CLI RPphone-IF，独立新窗口内localhost测试数据，用户原mydsproject窗口未改。分段UI验收返回failures=[]/errors=[]；包括Dock1/2/3/4、八位同尺寸、转发来源与无文件联系人、direct TXT/MD chooser、表情预览、等高MCP展开、任务/标题重开、50%/100%棕圈、两种弹窗动作、320第二页及无播放器交叠。验收截图均在`.tmp/ui-*.png`且已实际查看。
- 双版本实际渲染：私版原头像/双封面/纪念日保持，通用单封面/中性头像；通用嵌入小屋进入客厅及卧室时未请求个人cutout，建筑房间继续共用。
- 离线双APK构建及verify-apk：personal118、general109运行资源逐字节匹配源码（仅audience配置为校验过的生成值）；general九份个人素材文件名与内容hash均不存在。提供的公开封面未加工。
- 原0.6.1及两份0.7 APK证书SHA256相同：2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。personal applicationId保持com.yueyue.ifphone、versionCode从9增至10；general为独立com.yueyue.ifphone.public；LocalAssets稳定HTTPS origin未变。
- APK SHA256：personal `234e8b72410a96147f5a4a477f00c69a3b3a22d281e05ae0c3614b5fe04f1a21`；general `ae7533b776882ff9bf2abdf9dcb59fc7a7706e3d8e621a1c3d1c9bf8dc962393`。
- 未完成的验收仅为真实Android：覆盖旧包/重开后Keystore Key保持、通知允许/拒绝、离开APP后休息通知及手机睡眠；ADB devices现场为空。没有用浏览器或签名核对冒充真机通过，goal保持active。

## 月月追加：当前时间工具

- 在现有builtin-tools增加current_time，默认返回设备当前日期、时间、星期、IANA时区、UTC偏移和UTC/Unix时间；可选timezone参数，仅使用浏览器Intl校验与转换。不联网、不读取Key、不安装依赖。
- tool-settings默认启用time，Profile可单独关闭；Tools沿现有labels展示。私聊/群聊共用注册与运行前权限复查。
- 在既有tools-memory测试验证固定时刻、默认时区、首尔/夏令时、错误参数、权限撤销；CLI验Tools/Profile与真实浏览器Intl执行，不调用付费API。
- 双版版本升级0.7.1、versionCode11；原0.7包保留，新包沿各自包名/签名，复用既有离线构建和资源校验。README/本plan/DEVLOG追加结果，精确提交；旧真机验收仍待月月反馈。

### 时间工具交付证据

- current_time已在原registry实现；Profile默认启用time且可关闭，调用前复查权限，群聊共用同一实现。默认时区缺参兼容旧Profile，返回source=device_clock。
- Node合计26/26，新增固定UTC瞬间、设备默认时区、首尔、纽约DST、UTC偏移、错误时区/参数与私聊/群聊权限撤销检查；CLI当前RPphone-IF同窗口localhost隔离资料调用成功，采样Unix时间落在调用前后范围，首尔偏移+09:00，Tools清单和实际Profile表单开关可见/默认开启。
- 0.7.1双APK已离线构建、验签及118/109资源字节/隐私排除核对，versionCode11，旧0.7包原位保留。旧真机验收仍待月月试用反馈；本次时间工具不依赖Android原生桥接。
