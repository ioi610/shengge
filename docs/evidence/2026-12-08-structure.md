# 2026-12-08 目录整理验证

## 范围

源于本地基线提交 `2b64b9e`，扩展版本仍为 0.8.31。92 个平铺共享文件和 7 个 desktop 中的共用文件迁入九个模块。修改源路径、构建入口、测试导入和文档，不改变模型、数据库与识别阈值。

环境为本机 macOS / Apple 芯片，使用 Node v24.22.3 与锁定依赖；没有下载或升级工具链。原始日志暂存 `.qa/structure-reference/`，该目录不提交，以下结论可用所列命令复查。

## 结果

| 检查 | 实际结果 |
| --- | --- |
| `npm run check` | 结构与 TypeScript 检查通过 |
| `npm test` | 700 项通过；0 失败、0 跳过 |
| `npm run build` | 扩展构建通过，版本和 ID 保持不变 |
| `node scripts/package.mjs` + `node scripts/verify-package.mjs` | ZIP 资源、权限、worker 哈希与体积校验通过 |
| `npm run build:training` | 桌面训练页面构建通过 |
| `npm run build:ios` | iOS 共享脚本构建通过，受版本管理的生成 JS 无差异 |
| 迁移前后构建目录 SHA-256 对照 | 扩展全部 42 个输出文件逐字节一致，包括 manifest、worker、CSS 与运行资源 |
| 目录检查负例 | 临时注入核心层反向依赖及坏文档链接，检查器拒绝；临时文件已删除 |

结构检查发现一处动态字幕导入仍指向 desktop，已一并迁移为 captions/subtitle-file.ts。新增的资源开发 README 不进入运行时包，许可证继续随包保留。共享源码不再导入 desktop 或 ios。

## 范围限制

本次不发布版本，不重装用户扩展。未重新执行 macOS app 原生打包、Windows/Linux 安装、iOS 原生构建/设备安装，也未重新验收网站真实音轨和 WebGPU 识别、全屏及设备声音。这些不能由目录迁移的构建结果证明。逐字节一致只针对同环境下的扩展产物。

新增 CI 文件已写入本地，远端 GitHub Actions 尚未运行。后续发布仍需按[验收清单](../development/validation.md)检查各平台。
