# 项目速查

此页是开发导航，行为要求见[产品约定](../product/behavior.md)，命令细节见[开发指南](setup.md)。

- 技术：TypeScript、esbuild、IndexedDB；Whisper WASM/WebGPU 与 ONNX VAD/说话人模型；Electron 独立桌面；iOS Swift/WebKit；Android Java/WebView/JNI；mobile 共用手机界面。
- Node.js：22+；依赖由 `package-lock.json` 锁定，用 `npm ci` 安装。
- 日常门槛：`npm run check`、`npm test`、`npm run build`。改共享入口再构建桌面训练页面与 iOS JS。
- 扩展版本：根 `package.json`。桌面版本与 build：`desktop/version.mjs`。目录或文档整理本身不升版本。
- 输出：`dist/`、`release/`、`build/`；临时样本和原始日志：`.qa/`；可公开的验证结论：`docs/evidence/`。
- 文档语言：以中文说明产品与维护操作；代码标识符沿用现有英文命名。
- 基础约束：扩展 ID、运行时资源 URL、视频键与数据兼容性稳定；接话保留视频语境；字幕透明；记录按视频呈现的要求不能被回归破坏。
- 测试限制：Node 测试不能证明浏览器真实 WebGPU、网站 DOM、设备声音、全屏或跨系统安装成功。

参考材料的项目名称、作者签名、发行凭据与拒绝外部贡献等规则不适用于声格。参考范围见[来源说明](../architecture/references.md)。
