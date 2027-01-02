# whalefall · Quantumult X 版

和 Loon 版**分开**，别混：

- **Loon 版**：仓库根目录 `*.plugin`（如 `CMCCSign.plugin`、`Unicom.plugin`）
- **QuanX 版**：本目录 `quanx/*.conf`（远程重写）+ `quanx/scripts/*.js`（带 QuanX 兼容垫片的脚本）+ `quanx/tasks.json`（定时任务画廊）

## 导入

1. 重写：Quantumult X → 重写 → 引用 → 添加 `quanx/<名字>.conf` 的 raw 链接（站点 https://emby77.github.io/whalefall/ 切到 Quantumult X 区可一键导入）。
2. 定时任务：导入任务画廊 `quanx/tasks.json`，或在站点详情里复制定时任务粘贴。每条任务带对应 App 官方图标（`img-url`）。
3. 按各插件说明进 App 抓参，之后定时自动运行。开关默认与 Loon 版一致（写死在参数包装器里，要改开关改 `quanx/scripts/<名字>-<模式>.js` 里的 `$argument`）。

## 说明

- 脚本由 Loon 版同源转换：加了 `$persistentStore/$notification/$httpClient` 垫片（基于 QuanX 的 `$prefs/$notify/$task.fetch`，含 `auto-redirect:false` → `opts.redirection=false`）。
- 汽水音乐净化的复合 AND 规则 QuanX 无等价语法，未转换的以重写+脚本过滤为主；最好卸载重装汽水音乐。
- Sub-Store / Script Hub / BoxJs 的 QuanX 版指向各自上游脚本或仓库内同源 bundle。
- 未经 QuanX 真机验证，导入后先手动跑一次定时任务看通知。
