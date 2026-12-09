# 声格文档

下载安装和教程视频见[仓库首页](../README.md)。这里记录实现与维护方式，平台能力以代码和验证结果为准。

| 要做什么 | 入口 |
| --- | --- |
| 了解功能与平台差异 | [产品约定](product/behavior.md) |
| 找到某项功能的代码 | [源码导航](../src/README.md) · [系统结构](architecture/overview.md) |
| 配置开发环境、构建 | [开发指南](development/setup.md) |
| 修改模块或提交修复 | [贡献指南](../CONTRIBUTING.md) · [项目速查](development/project-profile.md) |
| 排查无声、漏句、全屏、记录问题 | [排查指南](operations/troubleshooting.md) |
| 理解存储、权限和联网 | [数据与隐私边界](architecture/data-and-privacy.md) |
| 验证与发布安装包 | [测试与验收](development/validation.md) · [发布指南](operations/releases.md) |
| 查找旧文件位置 | [目录迁移决策](architecture/adr-001-module-layout.md) · [完整路径映射](architecture/path-migration.json) |
| 查看参考依据与未完成事项 | [公开项目参考](architecture/references.md) · [维护缺口](maintenance/gaps.md) |
| 查看本次整理的实际验证 | [2026-12-08 目录整理](evidence/2026-12-08-structure.md) |
| 查看整理后的功能实测和修复 | [2026-12-08 功能回归](evidence/2026-12-08-functional-regression.md) |
| 查看本机更新范围和安装验证 | [2026-12-08 本机部署](evidence/2026-12-08-local-deployment.md) |

文档约定：产品行为放 `product/`，当前架构与决策放 `architecture/`，开发操作放 `development/`，使用故障与发行操作放 `operations/`，有环境和结果的检查放 `evidence/`，待完成事项放 `maintenance/`。模块 README 与代码放在一起。历史验证不替代当前平台验收；生成文件和临时日志不作为规范。

- [中文译文更新验证（2026-12-08）](evidence/2026-12-08-chinese-translation.md)

- [独立桌面应用验证（2026-12-08）](evidence/2026-12-08-standalone-desktop.md)

- [多平台候选与 Android 验证（2026-12-09）](evidence/2026-12-09-multiplatform.md)
