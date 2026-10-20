为IF小手机更新锁屏时间日期，采用D:/Yueyue广告例图的细衬线居中排版；保留解锁后磨砂效果，换用网上找到的Apple电话/短信/相册/设置图标，并新增透明版和Settings内可保存的切换。

范围：仅D:/RPphone-IF本地前端。修改index.html、room.css、phone.js；新增icon-themes.css和icon-theme.js负责图标外观与设置；assets/icons保存四款图标及必要透明衍生/来源说明。锁屏用真实本机时间日期并保留IF标识、双移门和上滑/双击/键盘解锁。Classic使用四款Apple图标，Clear提供透明玻璃和单色图形，番茄钟也匹配透明样式。Settings选择即时生效并保存在本机浏览器，存储不可用时仍允许本次切换。仅修改本次涉及的设置标签为英文，不扩展其他应用。

不做：APK打包、依赖安装、系统设置、后台/模型/记忆/设备接线、VPS或公网部署、删除文件、改用户reference.jpg、修改个人网站。继续现有4181回环预览和独立本地Git无远端。

验证：320/390/430与桌面画幅；锁屏真实时间日期、上滑/双击/Enter解锁及返回、磨砂仍在；四图标加载；Classic/Clear切换/设置重开/刷新恢复/键盘选择/存储失败回退；五应用入口仍可用、日夜可读、无横溢出或脚本错误；查看锁屏、两版主屏及Settings截图。临时产物仅.tmp。补来源文档、README与本plan结果、HOME现有索引/任务清单的实际变化及共享DEVLOG，精确本机提交。

补充实施文件：.gitignore仅追加.tmp/与.local/忽略规则；透明版从公开SVG参考提取图形并保留来源，Classic四图使用Apple官方指南PNG。phone.js改为原生ES module以明确导入图标设置职责，继续零依赖。

执行更正：原4181未监听；沿原入口启动预览被工具自动审批拒绝（blocked by policy）。不另启服务。为了可直接双击本地HTML，脚本保留defer顺序，icon-theme.js用单一IFIconTheme命名空间封装，替代上条ES module实现选择；用file本地预览验证，不改系统/服务配置。


## 2026-10-21 completion

- 锁屏以Georgia细衬线时间和斜体英文日期呼应个人站IF例图，使用真实本机时间；IF标识和双移门保留。锁屏区域禁用文字选择，避免双击选中提示后后续拖动被浏览器变成原生拖拽。
- Classic四图使用Apple官方指南PNG；Clear使用白色透明图形+CSS玻璃底，番茄钟同步透明。Settings原生radio即时切换并保存if.iconTheme；存储读取失败默认Classic，写入失败仍本次生效并提示。图标来源见assets/icons/SOURCES.md。
- Chromium隔离静态资源路由验收79项通过：320×568、375×667、390×844、430×932、1440×1000均居中无横溢出、四图加载、五应用打开/返回、Settings选择布局正常；真实时钟/日期、日夜、磨砂、上滑/双击/Enter、正常/减少动态效果、键盘radio切换、刷新恢复、存储拒绝回退均通过。页面错误与失败资源为0；两个JS语法与git diff --check通过。
- 已查看锁屏日/夜、Classic/Clear主屏、390与320窄屏及Settings截图；截图和79项JSON在.tmp/，不进Git。曾用固定时钟做日夜测试，最终可见rp-phone浏览器使用真实时钟，留在锁屏供月月查看。
- 原4181无监听，沿原入口启动被自动审批拒绝（blocked by policy），未另启服务；CLI也不允许file协议，最终通过浏览器对明确21个本地静态文件的路由完成验收与可见预览，不开放端口或发外网请求。脚本支持普通浏览器直接打开index.html，file存储差异有回退；实际file协议/实体Android/Safari本轮未验。未安装/发布/APK/接后台。
- 本机独立Git精确提交本轮源码/素材/说明，无远端。HOME仅同步导航/文件职责/任务状态及共享DEVLOG。
