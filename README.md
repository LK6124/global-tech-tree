# 全球科技树 · Global Tech Tree

**在线预览（GitHub Pages）：<https://lk6124.github.io/global-tech-tree/>**
**仓库源码：<https://github.com/LK6124/global-tech-tree>**

把当前最具影响力的科技方向，按「上游 → 中游 → 下游」串成可追溯的科技树，并关联每个节点的代表公司；静态网页、开源数据、每日自动嗅探、人工审核更新。

> **主树是「人工智能」**：底层制造（EDA / 设备 / 材料 / 代工 / 先进封装 / HBM / 存储颗粒）→ 算力基础设施（GPU/ASIC/网络/光模块/服务器/数据中心/液冷/电力）→ 模型与软件 → 应用层（具身智能 / 人形机器人 / 自动驾驶 / AI4Science / AI 终端）。
> **能源**作为独立树存在，同时以「枢纽节点」虚线挂接到 AI 算力（数据中心用电、电网、核电/SMR、燃气发电、储能、绿电 PPA 等）；**商业航天、量子计算、脑机接口与生物科技、下一代通信与空间计算**各自独立成树。
> 2026-12 深化：6 棵树全部从「环节级」向下拆到「材料 / 零部件 / 设备 / 工艺」级——包含光刻机与光学系统、光刻胶、电子特气、CMP 材料、先进封装材料与载板、液冷 CDU 与冷却液、HVDC 电源、机器人减速器/丝杠/灵巧手、自动驾驶传感器/域控/线控底盘、终端 SoC 与通讯模组等节点，每节点均附代表公司、量化指标与来源。

## 目录

```
data/
  trees/            # 六棵树 + 跨树边
    ai_l1.json      # AI 主树 L1 底层制造
    ai_l2.json      # AI 主树 L2 算力基础设施
    ai_l3l4.json    # AI 主树 L3 模型软件 + L4 应用层
    energy.json     # 能源树（枢纽节点）
    space.json      # 商业航天树
    quantum.json    # 量子计算树
    bci.json        # 脑机接口与生物科技树
    network.json    # 下一代通信与空间计算树
    _cross.json     # 跨树枢纽边
  events.json       # 人工确认的事件流（可选）
  sniff/
    inbox.json      # 手工录入的候选（可选）
    latest.json     # 每日嗅探产物（待人工确认）
site/               # 静态前端（纯原生 JS + SVG，无 CDN）
  index.html
  style.css
  app.js
  data.json         # 构建产物
tools/
  build.py          # 合并 data/trees/*.json -> site/data.json（含校验）
  sniff.py          # 每日嗅探：RSS / HN / arXiv -> 候选事件
  validate_file.py  # 单个数据文件校验
docs/dev/           # Schema / 节点 ID / 公司 ID / 前端数据契约
```

## 本地预览

```bash
python tools/build.py                 # 生成 site/data.json
cd site && python -m http.server 8123 # 打开 http://127.0.0.1:8123
```

## 更新流程

1. **每日嗅探**：`python tools/sniff.py --days 2` 抓取候选事件 → `data/sniff/latest.json`。嗅探只产出候选（`pending: true`），不自动改写节点/公司/边。
2. **人工确认**：在页面侧栏「每日嗅探」里查看候选（已自动翻译成中文，保留英文原标题；列表带 `#编号`）。确认属于「重大方向革新 / 重要公司进入 / 新重要方向」的，运行 `python tools/confirm_sniff.py 1 3`（多个编号；`--all` 全部；`--drop 2` 丢弃）把候选合入 `data/events.json`（也可手工并入 `data/events.json` 或对应 `data/trees/*.json` 的 `events`）。网页是静态站，没有写回按钮。
3. **重建**：`python tools/build.py`。
4. **部署**：GitHub Actions 每日 07:30（北京）自动嗅探、构建、提交并部署到 GitHub Pages；`site/` 为发布目录。

## 数据口径

- 所有量化数据带 `asOf` 或年份；估算标注「约 / 估 / E」，不编造精确数字。
- 每个节点 / 公司至少 1 条真实来源 URL（官方 / 权威媒体 / 机构），页面可点击追溯。
- 节点 `status` 三档：`core` 核心瓶颈、`key` 重要、`watch` 前沿观察；`chokepoint` 0–3 表示卡点强度。
- 公司 `id` 全局唯一（`co-<slug>`），跨树同一公司复用同一 id；公司可同时挂多个节点 / 多棵树。

## 阅读指引（页面）

- 顶部切换六棵树；**AI 树**中能源枢纽以金色虚线槽位呈现，点击可跳转能源树。
- 节点：点击查看摘要、为什么收录、量化指标、关联公司、上下游邻居与来源。
- 公司：点击查看角色、壁垒、最新动作、产品与指标，以及所属节点（可跨树跳转）。
- 搜索：按 `/` 聚焦，支持节点 / 公司 / 事件；`↑↓` 选择、`Enter` 打开、`Esc` 关闭。
- 深链：`#tree=ai&node=ai-hbm`、`#co=co-nvidia`。
- 侧栏三个页签：事件流（可按树筛选）、每日嗅探、数据口径。

## 免责声明

本页面是公开信息整理，用于产业研究参考，不构成投资建议；数据可能滞后或有误，以原始来源为准。
