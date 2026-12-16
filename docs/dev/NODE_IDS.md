# 节点 ID 与层级规划（全局唯一，跨树引用必须使用此处 ID）

> 说明：同一棵树可由多个 JSON 文件共同提供（`"id"` 相同即可，构建脚本按 tree id 合并）。`layers` 只在一个文件里定义即可，或每个文件都写同一套 layers（构建会按 id 去重）。

## AI 主树（tree id: `ai`）
定位：全球人工智能全栈——从半导体制造到应用层。**只收与 AI 直接相关的环节**。
- **L1 底层制造**（芯片与半导体）：`ai-eda` EDA/IP、`ai-fab-equip` 前道晶圆设备、`ai-advpkg-equip` 先进封装与测试设备、`ai-materials` 半导体材料、`ai-foundry` 先进制程代工、`ai-advpkg` 先进封装（CoWoS/2.5D/3D）、`ai-hbm` HBM 高带宽内存、`ai-storage` AI 存储（企业级 SSD/DRAM/NAND）
- **L2 算力基础设施**：`ai-gpu` GPU/AI 加速器、`ai-asic` 云厂自研 ASIC、`ai-net-switch` 交换芯片与交换机、`ai-optical` 光模块/CPO/光互联、`ai-server` AI 服务器与 ODM、`ai-datacenter` AIDC 数据中心/云、`ai-neocloud` GPU 云/Neocloud、`ai-cooling` 液冷与散热、`ai-power` 数据中心供电架构（HVDC/BBU/电源）
- **L3 模型与软件**：`ai-llm` 基础大模型、`ai-inference` 推理与模型服务、`ai-agent` AI Agent 与协议（MCP/A2A 等）、`ai-data` 数据与评测、`ai-enterprise` 企业 AI 软件、`ai-consumer` 消费级 AI 应用
- **L4 应用层**：`ai-embodied-model` 具身智能大模型与仿真、`ai-robot-core` 具身核心零部件、`ai-humanoid` 人形机器人本体、`ai-autonomy` 自动驾驶/Robotaxi、`ai-ai4science` AI for Science、`ai-term` AI 终端（AI 手机/PC/眼镜/可穿戴）

AI 树内部边（建议，可按研究补充）：EDA→GPU/ASIC→foundry→advpkg→hbm→server→datacenter；net-switch/optical→datacenter；cooling/power→datacenter；asic→datacenter；datacenter→neocloud；server→datacenter→llm；llm→inference/agent/consumer/enterprise；llm→embodied-model→humanoid；robot-core→humanoid；inference→term；ai4science 由 llm→inference 支撑等。

## 能源树（tree id: `energy`）
定位：能源是 AI 算力的上游配套，不并入 AI 树。多个节点作为**上游枢纽**挂边到 AI 树。
- **L1 一次能源与发电设备**：`en-gas` 天然气/LNG、`en-gas-turbine` 重型燃气轮机、`en-nuclear` 核电（大型机组）、`en-smr` 小型模块化反应堆 SMR、`en-fusion` 核聚变、`en-solar` 光伏组件、`en-wind` 风电整机
- **L2 电网与输配电**：`en-grid` 输变电与电网设备（变压器/HVDC/开关）
- **L3 储能与电力交易**：`en-storage` 储能（电化学/长时储能）、`en-ppa` 绿电 PPA 与电力交易

枢纽标记：`en-gas` `en-gas-turbine` `en-nuclear` `en-smr` `en-solar` `en-wind` `en-grid` `en-storage` `en-ppa` 均设 `"hub": true, "hubFor": ["ai"]`；`en-fusion` 不设 hub。

跨树边（写入 `data/trees/_cross.json`，由 energy 负责 agent 写；`from`=能源节点，`to`=AI 节点，`hub: true`）：
- `en-grid` -> `ai-power` 「并网、变压与配电设备」
- `en-gas-turbine` -> `ai-power` 「燃气自备发电」
- `en-smr` -> `ai-power` 「SMR 直供数据中心」
- `en-gas` -> `ai-power` 「天然气/LNG 燃料」
- `en-nuclear` -> `ai-datacenter` 「核电基荷/PPA」
- `en-ppa` -> `ai-datacenter` 「绿电 PPA」
- `en-solar` -> `ai-datacenter` 「光伏绿电」
- `en-wind` -> `ai-datacenter` 「风电绿电」
- `en-storage` -> `ai-datacenter` 「储能调峰与备电」

## 商业航天（tree id: `space`）
- **L1 上游：发射与运载**：`sp-launch` 商业发射服务（可回收火箭）、`sp-heavy-launch` 重型运载/超重型火箭
- **L2 中游：卫星制造与载荷**：`sp-sat-mfg` 卫星整星制造、`sp-sat-parts` 卫星平台与核心载荷（相控阵天线/星载芯片/推进）、`sp-sat-iot` 卫星物联网与手机直连（D2D）
- **L3 下游：星座运营与数据服务**：`sp-satcom` 宽带星座与卫星通信运营、`sp-remote` 遥感与对地观测数据、`sp-ground` 地面站与用户终端
- **L4 前沿：在轨基础设施**：`sp-inorbit` 在轨服务与太空制造、`sp-spacecompute` 太空算力/轨道数据中心（watch）

## 量子计算（tree id: `quantum`）
- **L1 底层硬件**：`qt-hardware` 稀释制冷机/测控系统/低温电子学
- **L2 计算路线**：`qt-compute` 超导量子计算、`qt-ion` 离子阱/中性原子、`qt-photonic` 光量子计算、`qt-anneal` 量子退火
- **L3 软件与算法**：`qt-software` 量子软件/编译/算法/云平台
- **L4 通信、安全与传感**：`qt-comm` 量子通信/QKD、`qt-pqc` 后量子密码（PQC）、`qt-sensor` 量子传感

## 脑机接口与生物科技（tree id: `bci`）
- **L1 底层工具与器件**：`bc-bci-chip` 脑机芯片与电极/采集系统、`bc-bci-surgery` 神经外科手术机器人与植入装备、`bc-seq` 测序与多组学、`bc-gene-edit` 基因编辑（CRISPR/碱基编辑）、`bc-gene-therapy` 基因递送（AAV/LNP）、`bc-mrna` mRNA 平台
- **L2 系统与平台**：`bc-bci-invasive` 侵入式脑机接口、`bc-bci-noninvasive` 非侵入式/半侵入式脑机接口、`bc-cell-therapy` 细胞治疗（CAR-T/干细胞）、`bc-ai-drug` AI 制药与蛋白设计、`bc-synthbio` 合成生物与生物制造
- **L3 应用与临床**：`bc-bci-app` 神经调控与康复临床、`bc-bci-ai` 神经解码算法与 BCI 大模型

## 下一代通信与空间计算（tree id: `network`）
- **L1 网络基础设施**：`nt-fiber` 光通信与光纤（空分复用/硅光/相干）、`nt-6g-core` 6G 核心网与云原生网络、`nt-test` 通信测试测量与仪器
- **L2 无线接入与通信芯片**：`nt-6g-ran` 6G 无线接入网（RAN/基站）、`nt-6g-ai` AI 原生网络/AI-RAN、`nt-ntn` 非地面网络与 NTN 芯片、`nt-chips` 通信芯片（基带/RF/SerDes）
- **L3 空间计算硬件**：`nt-xr-hmd` XR 头显整机、`nt-xr-optics` 光学模组（Pancake/光波导/Micro-OLED）、`nt-xr-chip` XR 与空间计算芯片
- **L4 平台与应用**：`nt-xr-perception` 空间感知（SLAM/手势/眼动）、`nt-xr-content` 空间操作系统与内容平台

跨树边补充（`_cross.json`）：
- `sp-satcom` -> `nt-ntn` 「卫星互联网与 6G NTN 融合」
- `sp-satcom` -> `ai-datacenter` 「星地链路/偏远地区算力接入」（可选）
- `qt-compute` -> `ai-llm` 「量子-经典混合计算」（可选，rel: enables）
- `bc-ai-drug` -> `ai-ai4science` 「AI for Science 生物医药分支」（可选，rel: enables）
- `nt-xr-hmd` -> `ai-term` 「空间计算终端」/ `ai-term` -> `nt-xr-hmd` 「AI 眼镜与终端」（可选）
- `ai-llm` -> `bc-bci-ai` 「神经解码大模型」（可选）
- `ai-llm` -> `qt-software` 「AI 辅助量子编译」（可选）

> 跨树边文件 `data/trees/_cross.json` 由 lead 统一汇总；各树 agent 可在自己的文件里写 `crossEdges` 数组（构建脚本会读取文件名不以 `_` 开头文件的 `crossEdges`），但为避免重复，只有 energy agent 写跨树边，其余树可跳过。
