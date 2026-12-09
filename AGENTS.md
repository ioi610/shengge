# 声格维护约定

- 项目导航：[docs/README.md](docs/README.md)；命令与技术栈：[项目速查](docs/development/project-profile.md)。修改前阅读对应模块 README。
- 保持同一播放器里的复读、跟读、视频接话；字幕透明、已揭晓内容可见、自动语言与手动覆盖兼容。产品约定见 docs/product/behavior.md。
- 共享代码放 src 的职责目录，平台入口放 desktop/、ios/、android/ 或 mobile/。core 不反向依赖业务模块，src 不导入平台目录。运行时资源 URL 与源码位置不同。
- 不在目录整理中修改扩展 ID、协议、数据库名称、视频键或模型。数据迁移、识别算法与发布行为分别说明。
- 先运行 npm run check；按实际改动运行测试与构建。不可把 JS 构建或模拟器通过报告为所有系统安装通过。
- 变更可复现的识别问题时保留样本与前后对照；调参不称为训练，不保证所有视频无漏句。
- 持续规则放这里或模块 README，当前缺口放 docs/maintenance，带环境与范围的验证结论放 docs/evidence；临时产物放 .qa。
