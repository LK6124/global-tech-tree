# 交接说明 · Global Tech Tree

> 写于 2026-12-18。用途：把本项目从 IM 会话（cwd=`D:\DSH-Data\home\im`）交接给**默认工作区**（`D:\DSH-Data\workspace`）里的新会话。新会话读本文件即可继续，无需回看旧对话。

## 1. 一句话现状

「全球科技树」静态站已完成并上线：6 棵树 + 跨树边，全部下沉到「材料 / 零部件 / 设备 / 工艺」级节点，每个节点带代表公司、量化指标与来源；数据由 `tools/build.py` 合并校验，GitHub Actions 每日自动嗅探 + 构建 + 部署 Pages。

- 线上站点：<https://lk6124.github.io/global-tech-tree/>
- 仓库：<https://github.com/LK6124/global-tech-tree>（remote `origin`，分支 `main`）
- 本地目录：`D:\DSH-Data\workspace\global-tech-tree`（位于默认工作区 `D:\DSH-Data\workspace` 内）

## 2. 目录与关键文件

```
data/trees/          ai_l1.json ai_l2.json ai_l3l4.json energy.json space.json
                     quantum.json bci.json network.json _cross.json
data/events.json     人工事件流
data/sniff/          latest.json（每日嗅探候选，pending）、inbox.json
site/                index.html style.css app.js data.json companies.json site/trees/*
tools/               build.py（合并+校验，--check 只校验）
                     sniff.py（RSS/HN/arXiv 候选嗅探）
                     validate_file.py（单文件校验）
docs/dev/            SCHEMA.md NODE_IDS.md COMPANY_IDS.md API.md
docs/HANDOFF.md      本文件
.github/workflows/update.yml  每日 07:30 北京（23:30 UTC）嗅探→build→提交→Pages
```

顶层还有本地专用、已被 `.gitignore` 忽略的辅助物：`_cdp_*.js`（CDP 视口/交互检查）、`_measure.py`、`_gh_push.py`、`_edge_profile/`、`global-tech-tree.zip`、`screenshots/_*`。**不要提交它们**。

## 3. 当前数据规模（2026-12-18 实测）

- 节点：ai_l1 23、ai_l2 22、ai_l3l4 34、energy 31、space 28、quantum 21、bci 26、network 26（共 211 个节点定义）
- 各树文件 companies 合计（跨树同一公司复用 `co-*` id）：ai_l1 104、ai_l2 90、ai_l3l4 192、bci 82、energy 144、network 97、quantum 70、space 94
- 构建产物 `site/data.json`：trees 6、companies 779（全局去重）、crossEdges 9、events 46、sniff 6
- 最近提交：`b69f02f data: quality polish — summary<=120, focus years, strength>=60, add intl companies`（2026-12-18 晚，已推送到 origin/main）。之后是 CI 每日提交；**继续前先 `git pull --ff-only`**。

## 4. 常用命令

```powershell
# 注意：本机 PATH 里的 python 是 WindowsApps 占位符，直接调用会失败。
# 用捆绑 Python：
$py = 'D:\DSH-Data\home\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe'
cd D:\DSH-Data\workspace\global-tech-tree

# 校验单文件 / 全量
& $py -X utf8 tools/validate_file.py data/trees/ai_l3l4.json
& $py -X utf8 tools/build.py --check     # [build] OK (check mode)
& $py -X utf8 tools/build.py             # 重新生成 site/data.json 等

# 本地预览
cd site; & $py -m http.server 8123        # http://127.0.0.1:8123

# 每日嗅探候选（只产出 pending，不改节点）
& $py -X utf8 tools/sniff.py --days 2

# 推送到远端（每天 CI 会自己提交，推前先 fetch/pull，勿 force）
git fetch origin; git pull --ff-only; git push origin main
```

前端语法检查：`node --check site/app.js`（可用捆绑 node：`D:\DSH-Data\home\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`）。

## 5. 数据规范要点（详见 docs/dev/SCHEMA.md）

- `id` 全局唯一：节点前缀 `ai-` `en-` `sp-` `qt-` `bc-` `nt-`；公司 `co-<slug>`，跨树复用同 id。
- 节点必填：`id,name,layer,status,chokepoint(0-3),summary,why,sources`；`summary` 建议 60-120 字。
- 公司必填：`id,name,nameEn,role,strength(建议60-140字),focus(2025-2026动作),nodes,sources`；每节点 3-8 家，尽量「国际+中国」。
- `metrics` 3-5 条，估算须标「约/估/E」；`sources` 每节点/公司 ≥1 条真实 URL，带 `asOf`。
- 边：树内 `edges`（`from` 上游 → `to` 下游），跨树写 `_cross.json`；能源枢纽节点 `hub:true, hubFor:["ai"]`。
- 当前时间口径：2026 年 12 月。

## 6. 遗留项状态（2026-12-18 晚已全部处理）

**2026-12-18 晚打磨提交 `b69f02f` 后复测（`len(文本)` 字符数）：**

- summary 全部 ≤120 字（0 个超长）；company strength 全部在 60-140 字；company focus 全部含 2025/2026 年份。
- 211 个节点均有 ≥1 家国际公司（energy 新增 8 家、space 新增 3 家，并补充了部分节点的公司关联）；每节点公司数 ≥3。
- 以下为打磨前记录（仅作历史参考，状态已过期）：

1. **summary > 120 字**：ai_l2 7 个（ai-gpu 126、ai-asic 131、ai-optical 132、ai-server 121、ai-neocloud 137、ai-cooling 128、ai-power 122）；energy 29 个（最长 en-ppa 188、en-smr 183、en-superconductor 163）；space 9 个（最长 sp-satcom 198、sp-heavy-launch 188、sp-spacecompute 186）；network 12 个（最长 nt-xr-hmd 219、nt-xr-content 189、nt-ntn 186、nt-6g-ai 183）；quantum 7 个（qt-compute 161 等）。ai_l1、ai_l3l4、bci 无。
2. **公司 focus 未带 2025/2026 年份**：space 58、ai_l1 25、bci 13、network 8、energy 1；ai_l2、ai_l3l4、quantum 为 0。
3. **company strength < 60 字**：space 24、bci 3、energy 2；其余树为 0。
4. 早先子代理提到的 5 个不可达 source URL（schaeffler/wzxc/panasonic/dh-robotics/zf）**已替换**：现为 schaeffler.com.cn、quote.eastmoney.com、panasonic.cn、36kr/aiqicha、zf.com；其提到的 ai_l3l4 6 个超长 summary 当前实测也已全部 ≤119 字。
5. 节点「全中国公司 / 缺国际公司」：`ai-robot-hand`、`ai-robot-ctrl`、`ai-robot-struct`、`ai-ai-toy` 四节点目前全为中国公司；`ai-ai-glasses` 仅 1 家国际（Meta）。（**注：该条与本次实测不符且已无关**——四节点实际已有 Shadow Robot、SCHUNK、Beckhoff、Mitsubishi Electric、Toray、Teijin、Mattel、Hasbro 等国际公司，`ai-ai-glasses` 有 Meta、Snap、EssilorLuxottica。已作废。）

## 7. 页面能力（验证/回归时参考）

- 顶部切换 6 棵树；AI 树中能源枢纽以金色虚线槽位呈现，可跳转能源树。
- 点击节点看摘要/为什么收录/指标/公司/上下游/来源；点击公司看角色/壁垒/动作/产品/指标及所属节点（可跨树跳转）。
- 搜索 `/` 聚焦，`↑↓`、`Enter`、`Esc`；深链 `#tree=ai&node=ai-hbm`、`#co=co-nvidia`。
- 侧栏页签：事件流（可按树筛选）、每日嗅探、数据口径。
- 已修：`.graph-empty` 同时响应 `[hidden]`；数据拆分懒加载；1366 / 430 两视口适配。

## 8. 上一会话做过什么（避免重复踩坑）

- 已排查确认：DSH 没有「把已有会话移到另一工作区」的受支持能力——工作区归属由会话 header 的 `cwd` 决定（`dsh-workspace.attachSession` 强制校验 header.cwd === workspace.path），远程 API / UI 均无 move 入口，手改 `D:\DSH-Data\home\storages\workspace.json` 加 sessionId 会被按 cwd 重新过滤。**约定做法：在默认工作区新建会话，用本交接文档接手**（不迁移旧会话，不碰 workspace.json 和会话文件）。
- 不要 `git push --force`：远端每天有 CI 嗅探/构建提交，推前先 `git pull --ff-only`。
- 本机 `python` 不可直接用，用第 4 节的捆绑路径；`tests` 无单测，靠 `validate_file.py` + `build.py --check` + 浏览器/ CDP 检查。
- 网页直接打开本地 Office 产物在长会话中受限；网页侧已改为 GitHub Pages 静态站。
