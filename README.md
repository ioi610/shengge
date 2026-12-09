<p align="center">
  <img src="assets/showcase/hero.png" alt="声格：把看过的剧情，变成能接出的对白。逐句跟读、脱稿接话、重练难句。" width="100%">
</p>

<p align="center">
  <a href="#功能演示">观看演示</a> ·
  <a href="#下载安装">下载安装</a> ·
  <a href="#开始练习">开始练习</a> ·
  <a href="docs/README.md">开发文档</a>
</p>

**把喜欢的外语视频，变成自己的对白练习。** 粘贴哔哩哔哩或 YouTube 链接，在同一播放器里听一句、跟着说，再隐藏答案接下一句。从记住一句开始，朝着背下一整集剧情练习。

## 功能演示

[![点击观看：跟读、接话、原声核对与困难句重练的完整流程](assets/showcase/demo-preview.png)](https://github.com/ioi610/shengge/releases/latest/download/Shengge-Guide-zh-CN.mp4)

<p align="center">
  <a href="https://github.com/ioi610/shengge/releases/latest/download/Shengge-Guide-zh-CN.mp4"><b>▶ 观看 / 下载 67 秒功能介绍</b></a><br>
  <sub>真实桌面操作 · 鼠标点击提示 · 演示保留原声 · 仅片头片尾配乐</sub>
</p>

## 从听懂，到接得上

| 01 · 跟读记忆 | 02 · 隐藏答案接话 | 03 · 把难句练熟 |
| --- | --- | --- |
| 听一句原声，在留白时开口，按设定次数重复。 | 先看上一句视频提示，自己接出下一句，再听原声核对。 | 自评「能接出」或「卡住了」，集中重练不熟悉的句子。 |

- **在同一个播放器里练。** 跟读包含逐句播放、留白和重复；完成第一阶段后进入接话。
- **把电视剧整理成合集。** 自定义合集名称和每一集的名字，按顺序练习。
- **按视频保存进度。** 同一个视频继续原记录，下次打开接着练。
- **原文与中文译文一起看。** 字幕透明显示；接话答案及其译文在揭晓后出现。

## 下载安装

[查看稳定版发布文件 →](https://github.com/ioi610/shengge/releases/latest)

### 0.5.0 多平台体验版

[打开体验版下载页 →](https://github.com/ioi610/shengge/releases/tag/preview-0.5.0.1)

下载包固定于 `38ae0b2`。新增原生视频验收和启动修复正在开发分支验证，尚未覆盖这些下载包；完整结果见下方复测记录。

| 平台 | 新版文件 | 验证范围 |
| --- | --- | --- |
| Windows x64 | [安装程序](https://github.com/ioi610/shengge/releases/download/preview-0.5.0.1/Shengge-Windows-x64-Setup.exe) | 目标系统安装、启动、沙箱与合集恢复 |
| Ubuntu / Debian x64 | [DEB 安装包](https://github.com/ioi610/shengge/releases/download/preview-0.5.0.1/shengge_0.5.0_amd64.deb) | Ubuntu 22.04 安装、启动、沙箱与合集恢复 |
| Android 11+ | [APK 安装包](https://github.com/ioi610/shengge/releases/download/preview-0.5.0.1/Shengge-Android-0.5.0.apk) | arm64 / x86_64；Release 包模拟器安装、合集恢复、内置日语识别；真机待验收 |
| iPhone / iPad | [Xcode 工程](https://github.com/ioi610/shengge/releases/download/preview-0.5.0.1/Shengge-iOS-Xcode-0.5.0.zip) | 编译与合集通过；播放练习仍有定位超时，未完成验收；需 Apple 签名，不能直接安装 |

新版使用同一界面内的跟读、视频接话、透明字幕、中文译文和视频合集。网站音轨、识别速度与逐句准确率仍需真实设备验收，因此标为体验版。Mac 本机已完成版本保持不变；[安装验证](docs/evidence/2026-12-09-multiplatform.md) · [声音、字幕与练习复测及未通过项](docs/evidence/2026-12-09-platform-playback.md)。

### 旧稳定版下载

> **版本说明**：上方演示录自新版 macOS 桌面应用，当前主分支已合并跟读入口、视频合集等改动。公开安装包仍为 **0.3.7**，界面和功能可能与演示不同；0.5.0 新版见上方独立体验版入口，下方保留旧稳定版。

| 使用平台 | 下载入口 | 安装条件 |
| --- | --- | --- |
| **macOS · Apple 芯片** | [本机编译安装包 ZIP](https://github.com/ioi610/shengge/releases/latest/download/Shengge-macOS-arm64-source.zip) | macOS 13+；需 Apple 命令行工具，步骤见下方。 |
| **Windows · x64** | [安装程序 EXE](https://github.com/ioi610/shengge/releases/latest/download/Shengge-Windows-x64-Setup.exe) · [便携版 ZIP](https://github.com/ioi610/shengge/releases/latest/download/Shengge-Windows-x64.zip) | 安装后从开始菜单打开；便携版须完整解压。 |
| **Linux · x86-64** | [Debian / Ubuntu DEB](https://github.com/ioi610/shengge/releases/latest/download/shengge_0.3.7_amd64.deb) | 使用系统软件安装器或 `apt install` 安装。 |
| **Chrome 桌面扩展** | [扩展 ZIP](https://github.com/ioi610/shengge/releases/latest/download/Shengge-Chrome.zip) | Chrome 137+；解压后通过开发者模式加载。 |
| **iPhone / iPad** | [Xcode 工程](https://github.com/ioi610/shengge/releases/latest/download/Shengge-iOS-Xcode.zip) · [模拟器版](https://github.com/ioi610/shengge/releases/latest/download/Shengge-iOS-Simulator.zip) | iOS 16+；真机需 Mac、Xcode 与自行签名，非直接安装包。 |

<details>
<summary><b>macOS 安装步骤</b></summary>

1. 解压到「下载」，确认存在 `Shengge-Mac/install.py`，退出旧版声格。
2. 在终端运行 `xcode-select -p`。如果尚未安装开发工具，运行 `xcode-select --install` 并等待安装完成。
3. 运行以下命令，在本机编译并打开应用：

```sh
/usr/bin/python3 "$HOME/Downloads/Shengge-Mac/install.py" &&
open "$HOME/Applications/声格.app"
```

此公开安装包适用于 Apple 芯片 Mac，包含浏览器运行时与离线语音模型，继续使用当前用户的学习记录。声格尚未提供 Apple 公证的拖放安装包；浏览器运行时的签名不等同于声格本身的分发签名。

</details>

<details>
<summary><b>Chrome、Windows、Linux 与 iOS 安装步骤</b></summary>

**Chrome**：解压 ZIP → 打开 `chrome://extensions` → 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `extension` 文件夹。打开视频页面后点击声格扩展。

**Windows**：双击安装程序，按向导完成；便携版完整解压后运行 `Shengge.exe`。

**Linux**：在下载目录执行：

```sh
sudo apt install ./shengge_0.3.7_amd64.deb
```

**iOS**：在 Mac 上用 Xcode 打开工程，选择自己的 Team、Bundle Identifier 和已连接设备，然后运行。也提供[待签名的 iPhone 归档](https://github.com/ioi610/shengge/releases/latest/download/Shengge-iPhone-unsigned.xcarchive.zip)。

</details>

## 开始练习

1. **放入视频。** 在首页粘贴链接；一整套剧集可以先建合集，再为各集添加链接和名称。
2. **一句一句跟读。** 听原声、留白开口、重复巩固。已经掌握的句子可以跳过并计入完成进度。
3. **试着自己接话。** 进入接话后，看视频提示，在答案隐藏时回忆下一句；点击「听原声核对」后自评。
4. **把卡住的句子练熟。** 重练困难句，按视频保存进度，下次继续。

<details>
<summary><b>字幕、全屏与学习记录</b></summary>

- **字幕**：利用可读取的网站字幕与本机语音识别补充对白。识别准确率与等待时间受音轨、设备和网络影响；不保证每一句都能正确识别。桌面中文译文需要相应语言包。
- **全屏**：桌面使用「全屏」、双击或 F，Esc 退出；扩展使用练习工具栏的全屏按钮。iOS 使用视频右上角的全屏入口。
- **进度**：保存在当前设备，没有账号或跨设备同步。「能接出 / 卡住了」是用户自评，不是自动发音评分。
- **平台差异**：iOS 使用独立实现，安装和识别条件与桌面不同。详见[产品能力与边界](docs/product/behavior.md)。

遇到无声、无字幕、全屏或记录问题，请查看[故障排查](docs/operations/troubleshooting.md)，或[提交问题](https://github.com/ioi610/shengge/issues)。

</details>

## 开发与参与

Node.js 22+，在仓库根目录执行：

```sh
npm ci
npm run check
npm test
npm run build
```

[开发与平台构建](docs/development/setup.md) · [源码模块导航](src/README.md) · [数据与隐私](docs/architecture/data-and-privacy.md) · [贡献指南](CONTRIBUTING.md)

[平台验收与发布](docs/operations/releases.md) · [维护事项](docs/maintenance/gaps.md) · [全部文档](docs/README.md)

---

<p align="center"><sub>声格 · 从喜欢的剧情开始，一句一句练成自己的对白。</sub></p>
