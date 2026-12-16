# 全球科技树 · 数据 Schema（v1）

每个子域一份文件：`data/trees/<id>.json`。构建脚本 `tools/build.py` 会把它们合并成 `site/data.json`。

## 文件结构

```json
{
  "id": "ai",
  "name": "人工智能",
  "nameEn": "Artificial Intelligence",
  "tagline": "一句话定位（≤30字）",
  "summary": "该树 150-300 字中文概览：主链逻辑、当前周期、关键卡点",
  "accent": "#4cc9f0",
  "layers": [
    { "id": "L1", "name": "底层制造", "desc": "本层是什么、为什么在此位置" }
  ],
  "nodes": [
    {
      "id": "ai-hbm",
      "name": "HBM 高带宽内存",
      "nameEn": "High Bandwidth Memory",
      "layer": "L2",
      "status": "core",
      "chokepoint": 3,
      "hub": false,
      "summary": "60-120 字：是什么、在链条中的位置",
      "why": "与 AI 的直接相关性 / 为什么收录",
      "metrics": [{ "label": "2025 市场规模", "value": "约 200 亿美元" }],
      "sources": [{ "title": "…", "url": "https://…", "asOf": "2026-12" }]
    }
  ],
  "companies": [
    {
      "id": "co-sk-hynix",
      "name": "SK海力士",
      "nameEn": "SK hynix",
      "ticker": "000660.KS",
      "exchange": "KRX",
      "hq": "韩国 利川/清州",
      "founded": "1983",
      "website": "https://www.skhynix.com",
      "role": "HBM 全球龙头",
      "strength": "60-140 字：技术/客户/产能壁垒，特点与侧重",
      "focus": "1-2 句：当前战略重心 / 最新动作（2025-2026）",
      "products": ["HBM3E 12-Hi", "HBM4"],
      "metrics": [{ "label": "HBM 份额", "value": "约 50%+（2025E）" }],
      "nodes": ["ai-hbm"],
      "sources": [{ "title": "…", "url": "https://…", "asOf": "2026-12" }]
    }
  ],
  "edges": [
    { "from": "ai-eda", "to": "ai-chip-design", "label": "设计工具", "rel": "supply", "why": "可选，30字内说明" }
  ]
}
```

## 约定

- **id 全局唯一**：节点 `id` 以树前缀开头（`ai-` `en-` `sp-` `qt-` `bc-` `nt-`）；公司 `id` 用 `co-<英文slug>`，跨树同一家公司必须复用同一 id 与名称，`nodes`/`trees` 由构建脚本合并。
- **layer**：必须是本文件 `layers[].id` 之一。
- **status**：`core`（核心瓶颈/必收）、`key`（重要）、`watch`（前沿观察）。
- **chokepoint**：0-3 整数，3 为最高卡点（全球少数公司掌握、短期不可替代）。
- **metrics**：3-5 条可量化信息（规模/份额/CAGR/出货/产能/参数）；估算必须写「约 / 估 / E」。禁止编造精确数字。
- **sources**：每个 node ≥1 条、每个 company ≥1 条；url 必须是实际访问/搜索中见到的链接，优先官方/权威媒体/机构。
- **edges**：仅写本树内上下游关系，`from` 为上游、`to` 为下游；可跨 layer 或同 layer。跨树边写入 `data/trees/_cross.json`：
  ```json
  { "edges": [ { "from": "en-dc-power", "to": "ai-datacenter", "label": "电力配套", "rel": "feed", "hub": true, "why": "…" } ] }
  ```
  其中 `hub:true` 表示源节点作为**上游枢纽**挂接（新能源树中对应节点需 `"hub": true` 并加 `"hubFor": ["ai"]`）。
- **公司要求**：每个环节节点列出全部核心代表公司（3-8 家，国际+中国），不要求穷尽长尾；`strength` 与 `focus` 必须体现各公司差异与侧重。
- **AI 树 L1 收录口径**：只收与 AI 直接相关的半导体环节（AI 芯片设计用 EDA/IP、先进制程代工、先进封装、关键设备/材料、HBM/存储等），纯消费电子等非 AI 需求不硬塞。
- **能源树**：不并入 AI 树，作为独立树；但至少 4-6 个节点标记 `"hub": true, "hubFor": ["ai"]`（如数据中心用电、电网/变压器、核电/SMR、燃气发电、储能、绿电/PPA）。
- **时间口径**：当前为 2026 年 12 月。趋势/份额以 2025-2026 为主，标注 asOf。
- **语言**：中文（公司/术语可带英文）。文风：投研简报，信息密度高，不写空话。
