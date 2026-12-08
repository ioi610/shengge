# 构建与检查脚本

从仓库根目录调用，不从 scripts 内运行。

| 脚本 | 输入 → 输出 |
| --- | --- |
| `check-structure.mjs` | 当前源码/Markdown → 模块边界、文档链接与迁移完整性检查 |
| `build.mjs` | 共享源码、public、assets、版本/公开密钥 → dist/extension；桌面模式 → dist/desktop-training |
| `vad-assets.mjs` | 已安装 VAD/ONNX 依赖与说话人模型 → 输出目录资源及许可 |
| `package.mjs` | dist/extension → 版本化 ZIP 与 release/size-report.json |
| `verify-package.mjs` | 构建图、ZIP、报告 → 权限/资源/哈希/体积校验 |

`build.mjs` 显式维护源码入口与输出名；移动源码时只改输入位置，不改 HTML 引用、worker 名称或 ASR 相对资源 URL。`SHENGGE_OUTPUT` 限制为 dist 下单层输出名；仅 `dist/desktop-training` 开启桌面构建。日常命令见[开发指南](../docs/development/setup.md)。
