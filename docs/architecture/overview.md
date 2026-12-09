# 系统结构

## 仓库边界

```text
src/             共享 TypeScript：core、extension、recognition、captions、playback、practice、records、translation、ui
desktop/         桌面首页、平台启动器、Mac 本机安装与 Windows/Linux 打包
ios/             Swift 应用、WebKit 桥接、Xcode 工程与 UI 测试
android/         Java 单 Activity、WebView、MediaProjection、Whisper JNI、Gradle
mobile/          iOS/Android 共用界面、练习与合集编排
native/          Whisper C++ → WASM 桥接和可复现构建
assets/          已构建推理资源、模型说明、来源和许可证
public/          扩展静态页面与图标
scripts/         构建、打包、校验和目录检查
tests/           单元/集成测试、浏览器检查入口与固定样本
distribution/    面向安装用户的说明与扩展分发打包
docs/            产品、架构、开发、运行维护与验证记录
.github/         检查和平台发布工作流
```

`dist/`、`release/`、`build/`、`.qa/` 是生成或本地验证产物，不提交。`ios/PlayerAssets/` 是现有工程随包资源，保留受版本管理的方式，通过 `node ios/build.mjs` 生成脚本，不手改生成 JS。

## 三条主要调用链

1. **打开与绑定**：扩展 `background` 响应点击，`content` 绑定当前视频；桌面 `training-background` / `training-ready` 装配同一共享入口；`VideoAdapter` 核对视频身份、就绪状态与时间边界，`Workspace` 创建练习界面。
2. **识别与字幕**：音轨采集 / 网站字幕 / 视觉字幕提供证据 → `LiveSpeech` 协调说话人边界、待确认片段与 `StreamingSentences` → ASR 请求经后台转至 offscreen host → worker 内 WASM/WebGPU 推理 → 时间段、文本、语言和置信度回到工作区。普通播放的 `LivePlaybackCaptions` 只读取音轨，不接管 seek；其显示队列由 `PlaybackSubtitleTimeline` 管理。
3. **练习与持久化**：`Workspace` → `Engine` / `training-flow` → `VideoAdapter` 播放与停顿；进度经 `Client` 发送协议请求 → `Repository` 校验视频身份、会话租约、revision、epoch → IndexedDB 事务保存 → 首页查询记录恢复。

## 依赖规则

- `core` 不依赖业务目录。跨模块类型优先使用 `import type`。
- `src` 不导入平台目录；平台装配代码可以导入 `src`。`player-view` 中的桌面导航消息只在桌面模式启用，不能因此在普通扩展中增加桌面权限。
- `practice` 是编排层，依赖播放器、识别、字幕、记录、翻译和 UI；不要把编排继续塞回各平台入口。
- `recognition` 与 `captions` 的双向协作尚未拆成独立协议包；此次按职责归档，保留已验证的调用关系。
- `records/client` 的字幕类型依赖是类型引用；首页不应把模型或整个工作区打包两次，包校验已有相应检查。
- `desktop/media.ts` 被 iOS/Android 构建复用，仍是平台桥接例外。若未来拆独立 WebKit 适配层，需要同时验收 Swift 桥消息；本次不改消息协议。

## 独立桌面入口

`desktop/standalone` 用 Electron 承载声格自己的窗口与菜单，共用同一内部扩展和练习模块。识别使用隐藏宿主；中文译文通过无窗口的本机运行时和私有管道提供。旧学习记录只复制到新的应用目录，保留原数据。构建与平台范围见 [独立桌面模块](../../desktop/standalone/README.md)。

## 稳定契约

扩展 ID 由根目录 `extension-key.json` 的公开密钥计算。`core/config.ts` 的协议号、记录数据库名称、视频键规则和 manifest 输出路径均不因目录整理而改变。后台 worker 的哈希文件名按内容自动生成；WASM、模型和 VAD 的运行时相对 URL 必须基于构建输出，而不是源码目录。

具体字段与数据寿命见[数据与隐私边界](data-and-privacy.md)，旧路径见[迁移映射](path-migration.json)。

## 手机入口

`mobile/app.ts` 使用 `src/practice/mobile-session.ts` 管理句子进度、留白、接话揭晓与困难句复习；只向原生端发送固定 JSON 动作。原站 WebView 不接入本地存储桥。Android 用音轨采集和 JNI，iOS 用 ReplayKit 与系统 Speech；数据各自保存在应用私有目录，没有跨设备同步。
