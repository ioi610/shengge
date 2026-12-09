# 2026-12-09 多平台候选版本

## 范围

以本机可用的 Mac 独立应用为参照，为 Windows x64、Linux amd64 装配同一 Electron 播放器和训练核心；重写 iOS 入口，并新增 Android 11+ 的独立应用。手机端共用界面及练习状态，不依赖外部浏览器窗口。版本为 0.5.0 / build 41。

本机 `/Applications/Shengge.app` 保持现有 0.4.24，本次未替换它或删除学习数据。公开 0.3.7 下载也没有被候选包覆盖。

## 已执行的验证

- `4186277`：`npm run check` 通过，`npm test` **780 / 780** 通过；`npm run build:ios`、手机页面构建通过。
- 本机 macOS Apple 芯片：使用临时配置启动已安装应用，两次验证创建合集、退出、再次启动恢复；用户配置未参与测试。
- Windows Server 2022 x64 / Ubuntu 22.04 x64：[f68736a 安装检查](https://github.com/ioi610/shengge/actions/runs/48231206510)通过。执行安装器 / apt 安装，运行已安装程序，验证沙箱及合集重开恢复。后续自动化超时日志显示首页已加载，Playwright 在首屏导航中途接入而漏掉 frameNavigated 事件。已为隔离测试进程增加接入等待，正常用户启动不受影响；本机克隆包验证修正后的两次启动通过。
- Android 15 x86_64 模拟器：ca8e949 的 `collectionSurvivesRestart` 通过；35 秒日语 JNI 转写未在取消前完成，不计通过。Debug 原生识别加入优化编译，继续对实际随包模型测试。
- iOS 18.5 / iPhone 16 Pro 模拟器：[4186277 检查](https://github.com/ioi610/shengge/actions/runs/48234452220/job/148066559350)通过，真实启动应用、创建合集、结束进程后重新打开恢复；1 项 XCUITest，0 失败。真机归档也完成编译。
- 手机界面：`npm run build:mobile && node tests/mobile-ui.mjs` 用模拟原生消息桥验证跟读播放/留白/进入下一句、跳过计入掌握、接话提示/答案揭晓、自评困难句与重练、字幕关闭、全屏退出、合集保存。它不验证网站音轨或原生识别服务。

## 修复依据

- Linux：打包暂存目录原为 0700，系统安装后普通用户无法进入。DEB 将目录规范为 0755、保留可执行文件权限，安装后设置 Chromium 沙箱权限；没有加入 `--no-sandbox`。
- Android：补齐运行时音轨权限处理和 AndroidX 返回手势；后台停止采集。按自身 UID 过滤音轨，不以麦克风代替网站音轨。
- iOS：旧模拟器启动崩溃为 DYLD 缺少 `libswiftWebKit.dylib`。对应 [Apple WebKit 293831](https://bugs.webkit.org/show_bug.cgi?id=293831)，仅模拟器构建设最低 iOS 18.4，设备归档仍为 iOS 16。另修正后台识别停止与字幕最后一句提交。
- 手机练习：继续识别后续对白、按视频恢复、单句加练不修改其他句子的完成标准、已揭晓答案保留、重播提示时字幕对应提示视频、关闭字幕/译文立即隐藏。

## 尚需真实设备验收

安装/界面/离线音频转写测试不能替代 YouTube、B 站实际声音、音轨授权、字幕逐句准确率、中文模型首次下载、跟读/接话时序、全屏及后台恢复。Windows/Linux 的图形驱动和音频设备、Android 厂商 WebView 与捕获限制、iOS ReplayKit/Speech 语言包都需要单独记录。

iOS 没有可用的签名 Team / 分发配置，因此归档不是可直接安装的 IPA。项目可由拥有 Xcode 和 Apple ID 的用户签到自己的设备；没有宣称已经通过 App Store 或 TestFlight。Android 正式更新必须使用本机持久签名身份，不用 CI 临时 Debug 证书替代。
