# 2026-12-09 合并复读与跟读

桌面播放器移除独立复读按钮，只保留跟读与接话。跟读沿用逐句播放、自动留白与重复次数；桌面 Workspace 与扩展统一启用已有 shadowOnly 兼容路径，恢复旧 listen 记录时保存为 shadow，不另建记录、不清空进度。

## 验证

- npm run check：结构和 TypeScript 检查通过。
- npm test：768 项通过，无失败或跳过，包含旧复读记录恢复后保留次数、自动留白、重复播放、接话等待与揭晓等状态机测试。
- npm run desktop:standalone：构建成功；本地应用深层严格签名验证通过。
- 安装 /Applications/Shengge.app，版本 0.4.23 (39)。旧包保留在 .qa/merged-practice/backup/Shengge.app。
- 本机原记录打开短片 I3MUX3V0aUE，播放器仅显示“跟读”“接话”；原记录已完成 4 / 4 句、接话 3 / 3 题状态仍在，没有重置用户练习。此轮未重新完成整套真人听说练习，不作为识别准确率的验收。
- 未发布 GitHub 安装包，未验收其他系统。

## 构建环境

默认 shell Node 16 不支持测试启动参数；测试改用本机 Node 24 后通过。打包使用已有 emsdk 附带 Node 24.19.0；ChatGPT 内置 Node 的库签名限制无法加载 Electron 打包原生模块，不修改系统保护设置。
