# 桌面平台装配

共享播放器、识别和练习在 [src](../src/README.md)。此目录保留平台入口和安装器，不再存放扩展共用的字幕时间线与播放器视图。

| 文件 / 目录 | 职责 |
| --- | --- |
| `home.ts`、`home.html`、`desktop.css` | 桌面首页和视频入口 |
| `collections.ts` | 首页合集封面、创建编辑、批量添加与按集播放；复用视频练习记录 |
| `training-background.ts`、`training-ready.ts` | 桌面导航、权限、媒体准备和共享扩展入口装配 |
| `bilibili-login.ts` | 关闭桌面播放器里的 B 站自动登录提示；主动登录、原站模式保留 |
| `training-demo.*` | 仅 QA 构建使用的示例与共享练习界面（正式包不携带示例视频） |
| `main.m`、`training-launch.html` | macOS 启动器与浏览器运行时启动 |
| `build.mjs`、`build-training.mjs`、`version.mjs` | Mac app 装配、模型与运行时校验、桌面版本 |
| [standalone](standalone/README.md) | 独立声格窗口、原生菜单、内部视频引擎及旧记录迁移（Mac 本机） |
| [mac-source](mac-source/README.md) | Apple 芯片本机编译安装包 |
| [portable](portable/README.md) | Windows/Linux 启动器、安装包与 smoke 检查 |
| `media.ts`、`shell.ts` | WebKit 媒体桥及原有 shell 逻辑；media 仍被 iOS 打包复用 |

输入为视频 URL、启动参数和持久配置；训练页面由共享模块处理。桌面浏览器配置与学习记录应跨更新保留；不要为打包验证清空用户配置。

构建：`npm run build:training` 检查共享页面，`npm run desktop:build` 在 Apple 芯片 Mac 装配 app。完整安装检查见[发布指南](../docs/operations/releases.md)。桌面代码变更要验证音量、全屏/退出、同窗口导航、切集及记录恢复。
