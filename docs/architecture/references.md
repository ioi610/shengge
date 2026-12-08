# 公开项目参考与采用范围

2026-12-08 核对。用户最初指定的 `Nongfsq/rerime` 无法访问；后续授权改用公开项目。本次没有声称读到 ReRime 主程序的私有文档，也没有把官网功能介绍当作其源码结构。

## 固定参考版本

- [ftop](https://github.com/Nongfsq/ftop/tree/e81bb65eba519172d48e6635186e1c15a905f6ff)：源码按 FtopCore、FtopSensors、FtopUI、FtopApp、系统桥与启动器分工。借鉴的是职责边界，而不是它的 Swift 技术栈或系统监控功能。
- [frun](https://github.com/Nongfsq/frun/tree/8127c50aebdce79586864de44d647bd4fb5a182c)：较小的 Rust 应用，按扫描、索引、搜索、平台、视图、更新等功能文件组织；适合提醒声格避免为分层而增加多包发布成本。

## 阅读依据与落地

| 参考材料 | 声格的处理 |
| --- | --- |
| [ftop 项目速查](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/docs/agents/project-profile.md) | 建立自己的技术栈、常用命令、产物位置和限制入口 |
| [ftop AGENTS](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/AGENTS.md) 与 CLAUDE 入口 | 持久产品约定与临时进展分开；声格只保留一份维护约定 |
| [ftop 产品意图](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/docs/intent/2026-10-05-ftop-intent.md) | 记录声格已有的同窗口练习、视频接话、透明字幕与记录要求 |
| [ftop 架构蓝图](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/docs/architecture/2026-10-06-ftop-blueprint.md)的架构决策/模块边界部分 | 写清源目录、输入输出、平台装配和例外；本次目录决策单独记录 |
| [ftop 测量交接](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/docs/evidence/2026-10-28-gpu-usage/handoff.md)与 [11-14 进展](https://github.com/Nongfsq/ftop/blob/e81bb65eba519172d48e6635186e1c15a905f6ff/docs/progress/2026-11-14.md) | 区分证据、结论和未验证事项；识别性能要有同样本对照 |
| [frun README](https://github.com/Nongfsq/frun/blob/8127c50aebdce79586864de44d647bd4fb5a182c/README.md) | 首页保留直接下载和操作；开发内部细节移到文档入口 |
| 两项目的 CONTRIBUTING | 给声格补全可复现问题信息和改动验证要求，不照搬拒绝外部贡献政策 |
| [frun FONT-NOTICE](https://github.com/Nongfsq/frun/blob/8127c50aebdce79586864de44d647bd4fb5a182c/assets/FONT-NOTICE.md) | 资源说明紧邻资源，记录来源与许可，避免只留二进制 |

这些是本次实际采用的材料，不是对作者所有仓库、历史进展、媒体证据的逐份审计。参考项目没有可直接套用的声格功能模块 MD；这里的九份共享模块说明按声格真实代码重新撰写。未复制其签名身份、发布权限、平台要求或项目许可证。
