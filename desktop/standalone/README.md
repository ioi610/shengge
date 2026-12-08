# 独立桌面应用

Electron 拥有声格窗口、Dock 图标和原生菜单；视频网页仅在应用自己的窗口内加载。共享练习模块继续以稳定 ID 的内部扩展运行，不要求用户安装浏览器或手动加载扩展。

- `main.cjs`：窗口、菜单、导航、权限与内部服务。
- `translation-service.cjs`：通过私有进程管道调用随包的无窗口本机翻译引擎；不开放调试端口，不连接个人浏览器。
- `background.ts`：桌面后台装配与首页导航。
- `build.mjs`：装配 Mac 应用；保留旧启动器作为可回退方案。

页面不启用 Node，保持 contextIsolation、sandbox 和 webSecurity。内部服务要求私有令牌，并只处理固定动作及受限参数。学习记录迁入独立配置目录时只复制声格自己的数据，保留旧目录。

验收必须覆盖链接打开、声音、真实识别、中文翻译、复读、跟读、接话、全屏、记录恢复及退出重开；单纯窗口截图不代表功能迁移完成。

## 本机构建

当前装配目标为 macOS Apple 芯片，Electron 固定为 45.6.1。运行 `npm ci`，先按旧桌面构建准备 `release/声格.app` 的模型和已签名翻译运行时，再运行 `npm run desktop:standalone`，输出 `release/Shengge.app`。也可用 `SHENGGE_MODEL_PATH` 和 `SHENGGE_TRANSLATOR_APP` 指定这两个输入；模型有 SHA-256 校验。离线 Electron ZIP 可用 `SHENGGE_ELECTRON_ZIP_DIR` 指定。构建只对自有 Electron 外壳签名，保持翻译运行时原厂签名与相对符号链接。

这是本机 ad-hoc 签名构建，不能冒充 Apple 公证的公开下载包。当前 Windows/Linux/iOS 的发行装配未迁到这个入口。

## 存储与后台服务

新配置位于 `~/Library/Application Support/Shengge/Desktop`。首次启动前退出旧版；`data-migration.cjs` 从旧 `声格/练习/Default` 复制本扩展的 IndexedDB 与 Local Extension Settings，跳过已存在目标并写迁移标记。原目录不删除，网站登录凭据不复制，可能需要重新登录视频网站。

`https://shengge.invalid/` 由应用内部协议处理器截获，不发送网络请求。私有扩展资源中的随机构建令牌鉴权；视频页面只能经已校验的后台消息调用翻译。页面没有 Node 或任意本机命令入口。翻译运行时只运行固定内页，使用继承管道通信，独立配置位于 `Shengge/Translation`，首次开启中文译文可能下载本机模型。

Electron 不提供 Chrome offscreen API，因此识别宿主在隐藏的应用窗口中运行。原生全屏状态写入页面标记，由共享播放器同步视频布局；不能只依赖浏览器的 `display-mode` 媒体查询。原生菜单、按钮和 Esc 都需验收。

应用包实际路径、可执行文件及 Helper 使用 ASCII 名称 `Shengge`，显示名称仍为「声格」。本机 M1 对照中，同一份包在中文应用包路径下启动时 ANGLE 初始化失败、WebGPU 不可用；仅换成 ASCII 应用包路径后 GPU 恢复。因此安装到 `/Applications/Shengge.app`，不要将实际应用包重命名为中文；通过 CFBundleDisplayName 本地化显示名称。学习数据目录不变。不要用关闭沙箱来掩盖此故障。打包后必须实际验证 WebGPU 与模型转写。
