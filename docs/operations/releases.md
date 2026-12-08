# 构建、验证与发布

首页的下载文件名是外部契约，文档或目录重排不触发新版本发布。先对计划发布的同一提交完成验证，再使用对应工作流；本文件不表示本次已上传安装包。

## 发布前

1. 确认扩展 `package.json`、桌面 `desktop/version.mjs`、iOS 工程版本与实际改动一致。记录提交和平台构建环境。
2. 运行 `npm run package`，再生成分发扩展 ZIP；保留体积/资源校验结果。推理运行时变更需重新核对来源哈希。
3. 对平台包安装并完成声音、字幕、复读、跟读、接话、全屏、记录恢复验收。构建成功不能替代这一步。
4. 校对首页所有下载资产名和安装限制，尤其 DEB 文件名含版本号。确保待发布版本的资产齐全。

## 工作流职责

| 工作流 | 用途与触发 |
| --- | --- |
| [check.yml](../../.github/workflows/check.yml) | PR / 分支检查，读权限，不发布 |
| [extension.yml](../../.github/workflows/extension.yml) | 扩展打包、真实 Chromium 加载检查与上传；触发细节以 YAML 为准 |
| [distribute.yml](../../.github/workflows/distribute.yml) | 手动构建 Mac 安装源码包及 Windows/Linux 产物，带平台安装检查 |
| [mobile.yml](../../.github/workflows/mobile.yml) | iOS 归档、模拟器与界面测试，可指定源码 ref 和发布 tag |
| [iphone.yml](../../.github/workflows/iphone.yml) | 从指定 tag 生成未签名真机归档 |
| [platforms.yml](../../.github/workflows/platforms.yml) | 版本 tag / 手动的平台构建与部分验收 |

这些历史工作流的 checkout 规则不完全相同。尤其手动输入的 release tag 不一定就是源码 ref；运行前核对 YAML 与实际 checkout SHA，禁止把不同提交的产物混进同一发布。统一工作流属于[待完成事项](../maintenance/gaps.md)。

## 分发与回退

- Mac 当前提供源码安装包，声格自身没有 Developer ID 公证分发配置。包内浏览器运行时的签名与声格 app 的签名是两回事。
- iOS 真机归档需要使用者签名，不能作为人人可直接安装的 IPA 宣传。
- 发布后用未登录会话验证首页链接可下载，并核对文件名、大小和摘要。首次下载体验需单独验证。
- 出现安装或数据回归时保留旧发布和验证记录；不要覆盖旧产物后声称同一校验值仍有效。回退前检查新代码是否升级过数据格式，不能假定旧程序能读新数据。
