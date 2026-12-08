# 分发材料

安装用户入口以[仓库首页](../README.md)为准，避免在此维护第二份下载链接和版本说明。`安装说明.html` 是扩展 ZIP 随附的离线安装说明；`package-extension.py` 把它和完整 `dist/extension` 打包成 `release/Shengge-Chrome.zip`。

从仓库根目录依次运行：

```sh
npm run package
python3 distribution/package-extension.py
```

先校验扩展包再制作带说明的分发包。平台发行与签名限制见[发布指南](../docs/operations/releases.md)。改变扩展加载目录时，要同步检查 HTML 安装步骤和打包脚本；不要把 dist 的散文件作为完整安装包提供。
