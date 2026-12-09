# 开发与构建

所有命令从声格仓库根目录执行。Node.js 22+，首次运行 `npm ci`。修改 TS 不需要重新编译原生 ASR。

## 日常命令

```sh
npm ci
npm run check
npm test
npm run build
```

`check` 包含文档/目录检查和 TypeScript 检查。扩展输出 `dist/extension/`，可在 Chrome 扩展页加载该目录；源码变更后重新构建并重载扩展与视频页。`npm run dev` 当前只是一次构建，不是持续监听服务器。

```sh
npm run package
python3 distribution/package-extension.py
```

第一条生成并检查版本化扩展 ZIP 与体积报告；第二条生成首页下载所用的 `release/Shengge-Chrome.zip`，包含中文安装说明。首次识别需要网络下载模型，打包扩展不包含完整权重。

## 桌面

先只验证共享训练页面：

```sh
npm run build:training
```

输出 `dist/desktop-training/`，不是独立安装包。完整 Mac app 需要 Apple 芯片 Mac、macOS 13+、Apple 命令行工具和 Python 3：

```sh
npm run desktop:build
python3 desktop/mac-source/package.py
```

完整构建可能下载浏览器运行时与模型。已有模型可用 `SHENGGE_MODEL_PATH` 指向通过校验的权重。没有 Developer ID 时，构建采用本机 ad-hoc 签名，不能宣称完成 Apple 分发公证；用户安装路线见[首页](../../README.md)。

旧 Windows / Linux 启动器需 Go、Python 3.9+、curl；仅保留为历史构建入口：

```sh
python3 desktop/portable/package.py win64
# 或
python3 desktop/portable/package.py linux64
```

Windows 安装向导另用 Inno Setup 6 编译 `desktop/portable/windows.iss`。发布验收必须在对应操作系统运行，不能用交叉编译代替安装测试。

## 独立 Windows / Linux 桌面

当前平台入口是 `desktop/standalone`，与 Mac 共用 Electron 主进程、播放器和练习模块。目标系统上执行 `npm run desktop:standalone`；Windows 用 Inno Setup 6 编译 `desktop/standalone/windows.iss`，Linux 执行 `node desktop/standalone/package-linux.mjs`。构建需要 Python 3 下载并校验固定模型与翻译运行时。

持续构建及安装后启动验证见 [跨平台工作流](../../.github/workflows/cross-platform.yml)。安装测试通过后还需验收真实网站音轨、字幕、翻译与练习。不要将包存在当作验收结论。

## Android

JDK 21 + Android SDK 36 / NDK 28.2.13676358。运行 `node android/prepare.mjs` 装配模型和共用界面，然后 `cd android && ./gradlew assembleDebug assembleRelease lintDebug`。模型可用 `SHENGGE_MODEL_PATH` 指定，始终校验哈希。签名及设备要求见 [Android 模块](../../android/README.md)。

## iOS

```sh
npm run build:ios
```

该命令只生成共享播放器脚本和资源。用 Xcode 打开 `ios/Shengge.xcodeproj`；模拟器选择可用 iPhone/iPad，真机选择自己的 Team 和签名。原生构建及 UI 测试命令以 [跨平台工作流](../../.github/workflows/cross-platform.yml)为可执行参考。未签名设备归档不能直接安装。

## 维护推理运行时

修改 C++ 桥接时阅读 [native/browser-asr](../../native/browser-asr/README.md)，保留固定上游版本、编译工具链、许可证和 `assets/recognition/build-info.json` 来源哈希。源码目录迁移不需要重建 WASM 或重新训练模型。
