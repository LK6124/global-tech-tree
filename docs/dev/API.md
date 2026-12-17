# 前端数据契约（site/data.json，由 tools/build.py 生成）

`site/app.js` 只读取 `./data.json`。顶层结构：

```ts
{
  schema: "gtt-v1",
  generatedAt: string,                 // ISO time
  trees: Tree[],                       // 顺序: ai, energy, space, quantum, bci, network
  companies: Record<string, Company>,  // key = company id
  crossEdges: Edge[],                  // 跨树边；hub:true 表示源节点是上游枢纽
  events: Event[],                     // 事件流，旧->新 或 新->旧 自行排序（字段 date: YYYY-MM-DD）
  sniff: { date?: string, candidates?: Event-ish[], note?: string },
  stats: { trees, nodes, companies, edges, events }
}

Tree = {
  id: "ai"|"energy"|"space"|"quantum"|"bci"|"network",
  name: string, nameEn: string, tagline: string, summary: string, accent: "#hex",
  layers: [{ id: "L1", name: string, desc: string }],   // 自下而上（上游->下游或按层级）
  nodes: Node[],   // 每个 node 带 tree: treeId
  edges: [{ from: nodeId, to: nodeId, label: string, rel: "supply"|"feed"|"enables"|"depends"|"compete"|"demand"|"other", why?: string }]
}

Node = {
  id: string, name: string, nameEn?: string, tree: string, layer: string,
  status: "core"|"key"|"watch", chokepoint: 0|1|2|3,
  hub?: boolean, hubFor?: string[],        // 仅 energy 等枢纽节点
  summary: string, why: string,
  metrics?: [{ label, value }],
  sources: [{ title, url, asOf }],
  companies: string[]                      // 构建时注入：关联公司 id 列表
}

Company = {
  id: string, name: string, nameEn: string, ticker?: string, exchange?: string,
  hq?: string, founded?: string, website?: string,
  role: string, strength: string, focus: string,
  products?: string[], metrics?: [{ label, value }],
  nodes: string[], trees: string[],        // trees 由构建注入
  sources: [{ title, url, asOf }]
}

CrossEdge = { from, to, label, rel, hub?: boolean, why?: string }

Event = { date: "YYYY-MM-DD", title: string, summary: string, tree?: string, treeIds?: string[],
          nodeIds?: string[], companyIds?: string[], importance?: 1|2|3, tags?: string[], sources?: [{title,url}] }
```

## 交互需求（页面）

- 顶部：标题「全球科技树 GLOBAL TECH TREE」+ 一句定位；树切换 tab（6 棵树，AI 为主树）；全局搜索（节点/公司/事件）；图例（层级、卡点 0-3、枢纽虚线）；更新时间。
- 主视图：**深色科技感、神经网络风格**的节点图（自绘 SVG 或 Canvas）。节点为发光圆/神经元，边为带微动效或渐变的突触连线，上游->下游方向清晰；按 layer 分带排布；支持点击节点 → 右侧/侧滑抽屉显示节点详情（summary、why、metrics、关联公司列表、来源、相邻节点）；点击公司 → 公司详情卡（role/strength/focus/products/metrics/ticker/hq/website/所属节点与所属树，可跨树跳转）。
- AI 主树视图中：**能源枢纽节点**（energy 树中 hub:true 的节点）以虚线/不同色挂在 AI 树相应位置（通过 crossEdges 中 to 在 ai 树、from 在 energy 的边），点击可查看能源节点详情并提示「跳转能源树」。
- 侧栏/底部：事件流（按日期倒序，可按树筛选）、「每日嗅探」候选面板（sniff.candidates，标注待人工确认）、统计（节点数/公司数/事件数）、数据口径与免责声明、来源链接可点。
- 响应式：桌面优先，宽屏节点图；窄屏可折叠侧栏。无外部 CDN（ECharts 若用，需复制 `D:\DSH-Data\workspace\echarts.min.js` 到 site/vendor/ 本地引用；也可纯 SVG 自绘，更可控）。
- 视觉：深空底色（#05080f/#0a0f1c 渐变）、青蓝/紫/金高亮、细网格或星点、节点呼吸光晕（CSS animation 克制）、字色高对比；中文为主。
- 数据规模（2026-12 深化版）：6 棵树、约 200+ 节点、650+ 公司、450+ 条边；单树最大约 60+ 节点（AI 主树）。注意性能与布局不重叠：分层分列布局，同层节点按列排，节点中英文名自动按列宽折行为最多 2 行（超出截断加 `…`），行高随标签行数动态增加。

## 开发/预览

```
python tools/build.py           # 生成 site/data.json
cd site && python -m http.server 8123    # http://127.0.0.1:8123
```
交付前用无头 Edge 截图自查（`msedge --headless --screenshot=... --window-size=1600,1000 http://127.0.0.1:8123`）。
