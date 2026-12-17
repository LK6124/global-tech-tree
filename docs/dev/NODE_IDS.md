# 节点 ID 与层级规划（全局唯一，跨树引用必须使用此处 ID）

> 说明：同一棵树可由多个 JSON 文件共同提供（`"id"` 相同即可，构建脚本按 tree id 合并）。`layers` 只在一个文件里定义即可，或每个文件都写同一套 layers（构建会按 id 去重）。
>
> **2026-12-17 深化版**：在原有 83 个节点基础上，每棵树向下拆到"材料 / 零部件 / 设备 / 工艺"级。**所有原有节点 id 保留、不得删除**；原有节点可补充 summary/metrics/companies，新节点按下表新增并补全 company 与 edge。表中 `[新]` 为本次新增节点。层级沿用各树既有 layer id（不新增 layer id），新节点归入对应 layer。

## AI 主树（tree id: `ai`）

定位：全球人工智能全栈——从半导体制造到应用层。**只收与 AI 直接相关的环节**。
文件分工：L1 -> `ai_l1.json`，L2 -> `ai_l2.json`，L3/L4 -> `ai_l3l4.json`。

### L1 底层制造（芯片与半导体）
已有：`ai-eda` EDA/IP、`ai-fab-equip` 前道晶圆设备、`ai-advpkg-equip` 先进封装与测试设备、`ai-materials` 半导体材料、`ai-foundry` 先进制程代工、`ai-advpkg` 先进封装（CoWoS/2.5D/3D）、`ai-hbm` HBM 高带宽内存、`ai-storage` AI 存储（企业级 SSD/DRAM/NAND）

新增（`[新]`，全部 layer=L1）：
- `ai-litho` 光刻设备与光学系统（EUV/DUV/光源/镜头）—— ASML、Cymer(ASML)、蔡司、尼康、佳能、上海微电子
- `ai-etch-depo` 刻蚀/薄膜沉积/清洗设备 —— 泛林、应用材料、东京电子、ASM International、中微公司、北方华创
- `ai-test-equip` 量测/测试设备与探针卡 —— KLA、爱德万、泰瑞达、FormFactor、华峰测控、中科飞测
- `ai-photoresist` 光刻胶与光刻材料 —— JSR、信越化学、东京应化、杜邦、彤程新材、晶瑞电材、南大光电
- `ai-specialty-gas` 电子特气与湿电子化学品 —— 林德、液化空气、大阳日酸、华特气体、金宏气体、雅克科技
- `ai-cmp-material` CMP 抛光液/抛光垫 —— 卡博特、Entegris、鼎龙股份、安集科技
- `ai-target-parts` 靶材与设备零部件 —— 霍尼韦尔、东曹、江丰电子、富创精密、新莱应材
- `ai-photomask` 掩膜版/光罩 —— Photronics、Toppan、大日本印刷、清溢光电、路维光电
- `ai-filler` 电子级硅微粉/球形填料（硅微粉、球形氧化铝、硅溶胶）—— 联瑞新材、雅克科技、壹石通、石英股份、Admatechs、Denka
- `ai-emc` 封装材料 EMC/GMC/底部填充/积层胶膜 —— 住友电木、Resonac、华海诚科、德邦科技、衡所华威
- `ai-substrate` IC 载板/ABF 载板 —— 揖斐电、新光电气、欣兴电子、景硕、深南电路、兴森科技
- `ai-tsv-bonding` TSV/混合键合/键合设备 —— 应用材料、EV Group、SUSS MicroTec、BESI、ASMPT、拓荆科技
- `ai-nand` NAND Flash 与存储颗粒 —— 三星、铠侠、美光、闪迪、长江存储
- `ai-hdd` 近线 HDD/温存储 —— 希捷、西部数据、东芝
- `ai-storage-ctrl` SSD 主控与存储接口芯片 —— 慧荣、群联、美满电子、联芸科技

### L2 算力基础设施
已有：`ai-gpu` GPU/AI 加速器、`ai-asic` 云厂自研 ASIC、`ai-net-switch` 交换芯片与交换机、`ai-optical` 光模块/CPO/光互联、`ai-server` AI 服务器与 ODM、`ai-datacenter` AIDC 数据中心/云、`ai-neocloud` GPU 云/Neocloud、`ai-cooling` 液冷与散热、`ai-power` 数据中心供电架构（HVDC/BBU/电源）

新增（全部 layer=L2）：
- `ai-cpu` 服务器 CPU —— 英特尔、AMD、Arm、海光信息、华为鲲鹏、飞腾
- `ai-infer-asic` 推理专用芯片/ASIC —— Groq、Cerebras、SambaNova、Graphcore、燧原科技、瀚博半导体
- `ai-switch-asic` 交换芯片（以太网/IB/PCIe Switch）—— 博通、美满电子、英伟达、思科、盛科通信
- `ai-switch-system` 交换机整机/白盒交换机 —— Arista、思科、智邦科技、广达、新华三、锐捷网络
- `ai-optical-chip` 光芯片/激光器（EML/VCSEL/DFB/硅光）—— Lumentum、Coherent、博通、源杰科技、长光华芯、光迅科技
- `ai-cpo` CPO/硅光互联/光引擎 —— 博通、英伟达、中际旭创、天孚通信、新易盛、Fabrinet
- `ai-pcb-ccl` AI 服务器 PCB/覆铜板/高速铜箔 —— 沪电股份、深南电路、生益科技、台光电子、建滔积层板、松下电工
- `ai-hvdc` 数据中心 HVDC/800V 电源架/BBU —— 维谛技术、台达电子、麦格米特、欧陆通、中恒电气、施耐德电气
- `ai-ups` UPS/柴发/备电 —— 伊顿、维谛技术、科士达、科华数据、康明斯、卡特彼勒
- `ai-cooling-equip` 冷板/CDU/快接头/Manifold —— 维谛技术、奇鋐科技、双鸿科技、英维克、申菱环境、高澜股份
- `ai-coolant` 氟化液/冷却液 —— 3M、科慕、新宙邦、巨化股份、永和股份
- `ai-thermal` 导热界面材料/均热板/VC —— 中石科技、飞荣达、思泉新材、莱尔德、信越化学
- `ai-idc` AIDC 机柜/预制模块化/数据中心建设 —— Equinix、万国数据、润泽科技、世纪互联、科华数据

### L3 模型与软件
已有：`ai-llm` 基础大模型、`ai-inference` 推理与模型服务、`ai-agent` AI Agent 与协议（MCP/A2A 等）、`ai-data` 数据与评测、`ai-enterprise` 企业 AI 软件、`ai-consumer` 消费级 AI 应用

新增（全部 layer=L3）：
- `ai-coding` AI 编程/代码智能体 —— Anysphere(Cursor)、Cognition、GitHub(微软)、字节跳动、阿里巴巴、腾讯
- `ai-aigc-media` 多模态生成（图像/视频/音频/3D）—— OpenAI、谷歌、Midjourney、快手可灵、字节跳动、生数科技
- `ai-data-label` 数据标注/合成数据/数据服务 —— Scale AI、Appen、海天瑞声、龙猫数据、Surge AI
- `ai-ai-infra` AI 基础设施软件（训练框架/向量数据库/MLOps/可观测）—— Databricks、MongoDB、Pinecone、智源研究院、星环科技

### L4 应用层
已有：`ai-embodied-model` 具身智能大模型与仿真、`ai-robot-core` 具身核心零部件、`ai-humanoid` 人形机器人本体、`ai-autonomy` 自动驾驶与 Robotaxi、`ai-ai4science` AI for Science、`ai-term` AI 终端（AI 手机/PC/眼镜/可穿戴）

新增（全部 layer=L4）：
- `ai-robot-reducer` 减速器（谐波/RV/行星）—— 哈默纳科、纳博特斯克、绿的谐波、双环传动、中大力德、来福谐波
- `ai-robot-screw` 丝杠/滚珠丝杠/行星滚柱丝杠/轴承 —— 舍弗勒、THK、NSK、恒立液压、贝斯特、五洲新春、北特科技
- `ai-robot-motor` 伺服电机/无框力矩电机/空心杯电机 —— 松下、安川、鸣志电器、步科股份、鼎智科技、伟创电气
- `ai-robot-sensor` 力矩/编码器/IMU/触觉/视觉传感器 —— 奥比中光、汉威科技、柯力传感、华依科技、基恩士、ATI
- `ai-robot-hand` 灵巧手/夹爪/腱绳执行器 —— 灵心巧手、因时机器人、傲意科技、兆威机电、大寰机器人
- `ai-robot-ctrl` 运动控制/控制器/伺服驱动器 —— 汇川技术、雷赛智能、固高科技、埃斯顿、新时达
- `ai-robot-struct` 轻量化结构件/壳体/材料 —— 镁铝合金/碳纤维/PEEK 相关公司（如 中复神鹰、光威复材、中研股份、旭升集团）
- `ai-collab-robot` 工业机器人与协作机器人 —— 发那科、ABB、库卡、安川电机、优傲机器人、越疆科技、节卡机器人
- `ai-ad-sensor` 自动驾驶传感器（摄像头/激光雷达/毫米波雷达/超声波）—— 索尼、Mobileye、禾赛科技、速腾聚创、舜宇光学、韦尔股份
- `ai-ad-compute` 自动驾驶域控/计算平台与芯片 —— 英伟达、高通、Mobileye、地平线、黑芝麻智能、德赛西威
- `ai-ad-chassis` 线控底盘（转向/制动/悬架/执行器）—— 博世、大陆集团、采埃孚、伯特利、拓普集团、耐世特
- `ai-term-soc` 终端 SoC（手机/PC/眼镜/AIoT）—— 高通、苹果、联发科、紫光展锐、瑞芯微、恒玄科技
- `ai-term-comm` 通讯模组/WiFi/蓝牙/UWB —— 村田制作所、博通、高通、移远通信、广和通、乐鑫科技
- `ai-term-ai-phone` AI 手机 —— 苹果、三星、华为、小米、OPPO、vivo
- `ai-term-ai-pc` AI PC —— 联想、惠普、戴尔、苹果、宏碁、华硕
- `ai-ai-glasses` AI 眼镜/AR 眼镜 —— Meta、 Rokid、XREAL、雷鸟创新、字节跳动(PICO)、华为
- `ai-ai-toy` AI 玩具/陪伴机器人 —— 泡泡玛特、跃然创新、萌友智能、火火兔、汤姆猫、奥飞娱乐
- `ai-wearable` AI 耳机/戒指/可穿戴 —— 苹果、三星、华为、小米、字节跳动(Oladance)、RingConn

**AI 树内部边建议**：保留现有全部边，为每个新节点补 1-3 条上下游边（上游→下游，`from` 上游、`to` 下游）。示例：`ai-filler`→`ai-hbm`/`ai-advpkg`；`ai-emc`→`ai-advpkg`/`ai-hbm`；`ai-substrate`→`ai-advpkg`；`ai-tsv-bonding`→`ai-hbm`/`ai-advpkg`；`ai-litho`/`ai-etch-depo`/`ai-test-equip`→`ai-foundry`；`ai-photoresist`/`ai-specialty-gas`/`ai-cmp-material`/`ai-target-parts`/`ai-photomask`→`ai-foundry`；`ai-nand`/`ai-hdd`/`ai-storage-ctrl`→`ai-storage`；`ai-cpu`/`ai-pcb-ccl`→`ai-server`；`ai-switch-asic`→`ai-switch-system`→`ai-net-switch`/`ai-datacenter`；`ai-optical-chip`→`ai-optical`/`ai-cpo`；`ai-hvdc`/`ai-ups`/`ai-cooling-equip`/`ai-coolant`/`ai-thermal`→`ai-datacenter`/`ai-power`/`ai-cooling`；`ai-idc`→`ai-datacenter`；`ai-infer-asic`→`ai-inference`；`ai-ai-infra`→`ai-inference`/`ai-agent`；`ai-coding`/`ai-aigc-media`/`ai-data-label`→`ai-llm`/`ai-consumer`/`ai-enterprise`；`ai-robot-reducer`/`ai-robot-screw`/`ai-robot-motor`/`ai-robot-sensor`/`ai-robot-hand`/`ai-robot-ctrl`/`ai-robot-struct`→`ai-robot-core`/`ai-humanoid`；`ai-collab-robot`→`ai-humanoid`/`ai-embodied-model`；`ai-ad-sensor`/`ai-ad-compute`/`ai-ad-chassis`→`ai-autonomy`；`ai-term-soc`/`ai-term-comm`→`ai-term`/`ai-term-ai-phone`/`ai-term-ai-pc`/`ai-ai-glasses`/`ai-ai-toy`/`ai-wearable`。

## 能源树（tree id: `energy`）
定位：能源是 AI 算力的上游配套，不并入 AI 树。多个节点作为**上游枢纽**挂边到 AI 树。
文件：`energy.json`（`_cross.json` 的 9 条跨树边保持不变，不新增/不改动 `_cross.json`）。

### L1 一次能源与发电设备
已有：`en-gas` 天然气/LNG、`en-gas-turbine` 重型燃气轮机、`en-nuclear` 核电（大型机组）、`en-smr` 小型模块化反应堆 SMR、`en-fusion` 核聚变、`en-solar` 光伏组件、`en-wind` 风电整机

新增（全部 layer=L1）：
- `en-lng` LNG 液化/运输船/接收站 —— Cheniere、QatarEnergy、埃克森美孚、中国海油、新奥股份、中远海能
- `en-turbine-parts` 燃机热端部件/叶片/高温合金/控制系统 —— 应流股份、图南股份、钢研高纳、GE Vernova、西门子能源、三菱重工
- `en-nuclear-fuel` 核燃料/铀浓缩/燃料元件 —— Cameco、Orano、中核集团、中广核、哈萨克斯坦原子能
- `en-nuclear-equip` 核电主设备（压力容器/蒸汽发生器/主泵/控制棒驱动）—— 东方电气、上海电气、哈尔滨电气、中核集团、三菱重工、西屋电气
- `en-superconductor` 高温超导带材（REBCO）—— 上海超导、西部超导、永鼎股份、SuperPower、AMSC、Bruker
- `en-polysilicon` 多晶硅/硅料 —— 通威股份、协鑫科技、大全能源、新特能源、OCI、瓦克化学
- `en-wafer-cell` 硅片/电池片 —— 隆基绿能、TCL中环、爱旭股份、通威股份、晶科能源
- `en-pv-material` 光伏玻璃/胶膜/背板/焊带/边框 —— 福莱特、信义光能、福斯特、海优新材、阳光照明? 用 东山精密? 建议：福莱特、信义光能、福斯特、海优新材、宇邦新材
- `en-inverter` 光伏逆变器 —— 阳光电源、华为、锦浪科技、固德威、上能电气、SMA
- `en-wind-blade` 风电叶片/碳纤维/玻纤 —— 中材科技、时代新材、艾朗科技、TPI Composites、中复神鹰
- `en-wind-drivetrain` 风电齿轮箱/轴承/发电机/主轴 —— 南高齿、中国高速传动、洛阳LYC、SKF、舍弗勒、金雷股份
- `en-wind-tower` 塔筒/桩基/海缆 —— 天顺风能、泰胜风能、大金重工、东方电缆、中天科技

### L2 电网与输配电
已有：`en-grid` 输变电与电网设备（变压器/HVDC/开关）

新增（layer=L2）：
- `en-transformer` 变压器/电抗器/组合电器 —— 特变电工、中国西电、保变电气、日立能源、西门子能源、伊顿
- `en-hvdc-grid` 高压直流 HVDC/柔性直流/换流阀 —— 中国西电、许继电气、国电南瑞、日立能源、西门子能源、ABB
- `en-switchgear` 开关柜/GIS/断路器 —— 中国西电、平高电气、思源电气、施耐德电气、ABB、伊顿
- `en-cable` 电缆/海缆 —— 中天科技、东方电缆、亨通光电、宝胜股份、耐克森、普睿司曼

### L3 储能与电力交易
已有：`en-storage` 储能（电化学/长时储能）、`en-ppa` 绿电 PPA 与电力交易

新增（layer=L3）：
- `en-lfp-cell` 储能电芯/LFP —— 宁德时代、比亚迪、亿纬锂能、瑞浦兰钧、海辰储能、LG新能源
- `en-battery-material` 电池材料（正极/负极/隔膜/电解液/铜箔/铝箔）—— 湖南裕能、德方纳米、璞泰来、恩捷股份、天赐材料、诺德股份
- `en-pcs` 储能 PCS/EMS —— 阳光电源、科华数据、上能电气、盛弘股份、特斯拉、SMA
- `en-long-duration` 长时储能（液流/压缩空气/熔盐/重力）—— 大连融科、纬景储能、中储国能、Energy Vault、Sumitomo Electric、住友? 用 slug
- `en-sodium` 钠离子电池 —— 宁德时代、中科海钠、钠创新能源、比亚迪、Natron Energy

**能源树保留 hub 标记**：已有 hub 节点不动。新节点中 `en-transformer`、`en-hvdc-grid`、`en-lfp-cell`、`en-pcs`、`en-pv-material`、`en-inverter` 可设 `"hub": true, "hubFor": ["ai"]`（可选，至少保持原有 9 个 hub 节点不变）。

## 商业航天（tree id: `space`）
文件：`space.json`。

### L1 上游：发射与运载
已有：`sp-launch` 商业发射服务（可回收火箭）、`sp-heavy-launch` 重型运载/超重型火箭

新增（layer=L1）：
- `sp-engine` 火箭发动机（液氧甲烷/液氧煤油/固体/电推进）—— SpaceX、蓝箭航天、天兵科技、中科宇航、Rocket Lab、星河动力
- `sp-rocket-body` 箭体结构/复合材料贮箱/整流罩 —— 中材科技、光威复材、中复神鹰、航天科技集团、SpaceX、Relativity
- `sp-avionics` 航电/制导导航控制/阀门/传感器 —— 航天电子、星网宇达、北斗星通、雷赛智能? 用 航天电器、振华科技
- `sp-recovery` 回收系统（栅格舵/着陆腿/降落伞）—— SpaceX、蓝箭航天、星河动力、中科宇航

### L2 中游：卫星制造与载荷
已有：`sp-sat-mfg` 卫星整星制造、`sp-sat-parts` 卫星平台与核心载荷（相控阵天线/星载芯片/推进）、`sp-sat-iot` 卫星物联网与手机直连（D2D）

新增（layer=L2）：
- `sp-sat-platform` 卫星平台/总线/姿轨控/电推进 —— 中国卫星、航天宏图、长光卫星、SpaceX、Airbus Defence and Space、洛克希德·马丁
- `sp-sat-payload` 通信载荷/转发器/相控阵载荷 —— 航天电子、中国卫星、SpaceX、Viasat、Hughes、Thales Alenia Space
- `sp-antenna` 相控阵天线/反射面天线/馈源 —— 航天电子、雷科防务、国博电子、亚光科技? 用 铖昌科技
- `sp-sat-chip` 星载芯片/FPGA/抗辐照电子 —— 紫光国微、振华风光、航宇微、AMD(Xilinx)、Microchip、Teledyne e2v
- `sp-sat-propulsion` 电推进/化学推进/贮箱 —— 航天科技集团、蓝箭航天、SpaceX、Busek、Aerojet Rocketdyne、中科宇航
- `sp-solar-array` 空间电源/柔性太阳翼/太阳电池 —— 航天机电、云南锗业? 用 中来股份? 建议：航天机电、上海航天电源、Azur Space、Spectrolab、Sharp
- `sp-aits` 卫星总装测试/热真空/AIT 设备 —— 中国卫星、航天科技集团、蓝箭航天、SpaceX、Airbus
- `sp-remote-sensor` 遥感载荷（相机/多光谱/红外/SAR）—— 长光卫星、航天宏图、中科星图、Planet Labs、Maxar、ICEYE

### L3 下游：星座运营与数据服务
已有：`sp-satcom` 宽带星座与卫星通信运营、`sp-remote` 遥感与对地观测数据、`sp-ground` 地面站与用户终端

新增（layer=L3）：
- `sp-terminal` 用户终端（相控阵平板/手机直连终端）—— SpaceX(Starlink)、AST SpaceMobile、中国星网、海格通信、华力创通、盛路通信
- `sp-gateway` 信关站/地面站设备/测控 —— 中国卫星、海格通信、航天电子、Viasat、SES、Intelsat
- `sp-data-app` 空间数据应用/地理信息 —— 中科星图、航天宏图、四维图新、Planet Labs、Maxar、Trimble

### L4 前沿：在轨基础设施
已有：`sp-inorbit` 在轨服务与太空制造、`sp-spacecompute` 太空算力/轨道数据中心（watch）

新增（layer=L4）：
- `sp-servicing` 在轨服务/延寿/加注/离轨/碎片清理 —— Astroscale、Northrop Grumman、SpaceX、中国航天科技集团、蓝箭航天
- `sp-space-mfg` 在轨制造/太空制药/材料实验 —— Redwire、Varda Space、Space Forge、蓝色起源、中国航天科技集团
- `sp-space-chip` 星载抗辐照算力芯片/太空 AI —— 英伟达、AMD、Microchip、紫光国微、航宇微、中科天算

## 量子计算（tree id: `quantum`）
文件：`quantum.json`。

### L1 底层硬件
已有：`qt-hardware` 稀释制冷机/测控系统/低温电子学

新增（layer=L1）：
- `qt-cryo` 稀释制冷机/低温恒温器 —— Bluefors、Oxford Instruments、Cryomech、中科富海、国仪量子、Ferrotec
- `qt-control` 测控系统/微波/任意波形/FPGA 读出 —— Zurich Instruments、Keysight、Qblox、Quantum Machines、国盾量子、国仪量子
- `qt-cryo-elec` 低温电子学/SFQ/低温 CMOS 控制芯片 —— 英特尔、IBM、SeeQC、imec、中科院上海微系统所? 用 国盾量子? 建议公司：英特尔、IBM、SeeQC、imec、Diraq? 用 slug
- `qt-qubit-chip` 超导量子芯片/约瑟夫森结/布线 —— IBM、谷歌、Rigetti、本源量子、量子创新研究院（中科大）、富士通

### L2 计算路线
已有：`qt-compute` 超导量子计算、`qt-ion` 离子阱/中性原子、`qt-photonic` 光量子计算、`qt-anneal` 量子退火

新增（layer=L2）：
- `qt-laser` 量子激光器/光频梳/光调制/光学系统 —— Coherent、IPG Photonics、RP Photonics? 用 相干公司? 建议：Coherent、IPG、Oxford Instruments、TOPTICA、国盾量子、光库科技
- `qt-ion-trap` 离子阱芯片/真空系统/微加工电极 —— Quantinuum、IonQ、Alpine Quantum Technologies、启科量子、华翊量子、清华大学（Kihwan Kim 组? 用 华翊量子）
- `qt-photonic-chip` 光量子芯片/薄膜铌酸锂/硅光/波导 —— PsiQuantum、Xanadu、国盾量子、安徽问天量子、光库科技、铌奥光电? 用 光库科技
- `qt-detector` 单光子探测器/SNSPD/SPAD —— ID Quantique、Photon Spot、滨松光子、国盾量子、赋同量子? 用 国盾量子

### L3 软件与算法
已有：`qt-software` 量子软件/编译/算法/云平台

新增（layer=L3）：
- `qt-qec` 量子纠错/容错架构/解码器 —— IBM、谷歌、微软、Quantinuum、本源量子、Riverlane

### L4 通信、安全与传感
已有：`qt-comm` 量子通信/QKD、`qt-pqc` 后量子密码（PQC）、`qt-sensor` 量子传感

新增（layer=L4）：
- `qt-qkd-device` QKD 设备/量子密钥分发终端/量子路由器/量子安全网关 —— 国盾量子、问天量子、ID Quantique、东芝、中国电信、科大国创? 用 国盾量子/中国电信
- `qt-atomic` 原子钟/量子陀螺/量子磁力计/金刚石 NV —— 国仪量子、中科院武汉物数所? 用 国仪量子、是德科技? 建议：国仪量子、中科院精密测量院? 用 国仪量子、是德科技、Teledyne、元素六
- `qt-pqc-chip` 后量子密码芯片/HSM/安全模块 —— 国盾量子、三未信安、格尔软件、数字认证、Entrust、Thales

## 脑机接口与生物科技（tree id: `bci`）
文件：`bci.json`。

### L1 底层工具与器件
已有：`bc-bci-chip` 脑机芯片与电极/采集系统、`bc-bci-surgery` 神经外科手术机器人与植入装备、`bc-seq` 测序与多组学、`bc-gene-edit` 基因编辑、`bc-gene-therapy` 基因递送与基因治疗（AAV/LNP）、`bc-mrna` mRNA 平台

新增（layer=L1）：
- `bc-electrode` 电极（柔性/硅基微丝/ECoG/深部电极/神经袖套）—— Neuralink、Blackrock Neurotech、Paradromics、脑虎科技、阶梯医疗、博睿康
- `bc-afe` 采集芯片/模拟前端 AFE/低功耗无线 SoC —— 亚德诺、德州仪器、Intan Technologies、Neuralink、博睿康、暖芯迦
- `bc-implant-pkg` 植入体封装/生物相容封装/无线供电 —— 贺利氏、肖特、Neuralink、阶梯医疗、脑虎科技、微创神通? 用 slug
- `bc-ipg` 植入式脉冲发生器 IPG/刺激器 —— 美敦力、波士顿科学、雅培、品驰医疗、景昱医疗、瑞神安? 用 品驰医疗
- `bc-surgery-robot` 神经外科手术机器人/立体定向 —— 华科精准、柏惠维康、强生(Neuwave? no)、美敦力、Zamorano? 用 华科精准、柏惠维康、美敦力、 middletown? 用 slug
- `bc-seq-instrument` 测序仪/单细胞平台 —— Illumina、华大智造、Pacific Biosciences、Oxford Nanopore、Thermo Fisher、10x Genomics
- `bc-seq-chip` 测序芯片/流动池/酶与试剂 —— Illumina、华大智造、Pacific Biosciences、Twist Bioscience、诺唯赞、菲鹏生物
- `bc-crispr-tool` Cas 酶/碱基编辑器/先导编辑工具 —— 张锋实验室? no；用 Editas、Intellia、Beam Therapeutics、先博生物? 建议：Editas、Intellia、Beam Therapeutics、哈佛? no；用 辉大基因、本导基因
- `bc-vector` AAV/LNP 递送载体与 CDMO —— 药明生基、金斯瑞蓬勃生物、Catalent、Lonza、Voyager? 用 slug

### L2 系统与平台
已有：`bc-bci-invasive` 侵入式脑机接口、`bc-bci-noninvasive` 非侵入式/半侵入式脑机接口、`bc-cell-therapy` 细胞治疗（CAR-T/干细胞）、`bc-ai-drug` AI 制药与蛋白设计、`bc-synthbio` 合成生物与生物制造

新增（layer=L2）：
- `bc-enzyme` 酶工程/菌株/底盘细胞 —— 诺维信、凯莱英、蔚蓝生物、华恒生物、 Ginkgo Bioworks、Codexis
- `bc-biofoundry` 生物铸造/发酵/生物反应器 —— 药明生物、凯莱英、华恒生物、Ginkgo Bioworks、Thermo Fisher、Sartorius

### L3 应用与临床
已有：`bc-bci-app` 神经调控与康复临床、`bc-bci-ai` 神经解码算法与 BCI 大模型

新增（layer=L3）：
- `bc-dbs` 脑深部电刺激 DBS/神经调控 —— 美敦力、波士顿科学、雅培、品驰医疗、景昱医疗
- `bc-rehab` 康复机器人/外骨骼/BCI 康复 —— 翔宇医疗、伟思医疗、傅利叶智能、ReWalk Robotics、Ekso Bionics、程天科技

## 下一代通信与空间计算（tree id: `network`）
文件：`network.json`。

### L1 网络基础设施
已有：`nt-fiber` 光通信与光纤、`nt-6g-core` 6G 核心网与云原生网络、`nt-test` 通信测试测量与仪器

新增（layer=L1）：
- `nt-fiber-cable` 光纤光缆/预制棒/空芯光纤 —— 康宁、长飞光纤、亨通光电、中天科技、烽火通信、住友电工
- `nt-optical-module` 光模块/相干光/硅光模块 —— 中际旭创、新易盛、光迅科技、Coherent、Lumentum、Fabrinet
- `nt-silicon-photonics` 硅光/薄膜铌酸锂/光引擎 —— 英特尔、思科、博通、中际旭创、光库科技、铌奥光电? 用 光库科技

### L2 无线接入与通信芯片
已有：`nt-6g-ran` 6G 无线接入网（RAN/基站）、`nt-6g-ai` AI 原生网络/AI-RAN、`nt-ntn` 非地面网络与 NTN 芯片、`nt-chips` 通信芯片（基带/RF/SerDes）

新增（layer=L2）：
- `nt-antenna` 基站天线/AAU/滤波器 —— 华为、爱立信、诺基亚、通宇通讯、京信通信、摩比发展
- `nt-rf-frontend` 射频前端（PA/LNA/滤波器/开关）—— 博通、Skyworks、Qorvo、卓胜微、唯捷创芯、村田制作所
- `nt-baseband` 基带芯片/通信 SoC —— 高通、联发科、海思(华为)、紫光展锐、三星、中兴微电子
- `nt-serdes` SerDes/高速接口/时钟/ADC/DAC —— 博通、美满电子、Credo、Astera Labs、澜起科技、裕太微
- `nt-connectivity` WiFi/蓝牙/UWB/NFC 连接芯片 —— 博通、高通、Nordic Semiconductor、乐鑫科技、恒玄科技、泰凌微
- `nt-ntn-chip` NTN 基带/射频芯片 —— 高通、联发科、海思(华为)、华力创通、海格通信、紫光展锐

### L3 空间计算硬件
已有：`nt-xr-hmd` XR 头显整机、`nt-xr-optics` 光学模组（Pancake/光波导/Micro-OLED）、`nt-xr-chip` XR 与空间计算芯片

新增（layer=L3）：
- `nt-xr-display` Micro-OLED/Micro-LED/LCOS 微显示 —— 索尼、京东方、视涯科技、湖畔光电? 用 视涯科技、SeeYA? 建议：索尼、京东方、视涯科技、维信诺、MicroOLED? 用 slug
- `nt-xr-waveguide` 光波导/体全息/衍射光栅 —— 歌尔股份、水晶光电、康耐特? 用 歌尔股份、水晶光电、DigiLens、WaveOptics? 用 slug
- `nt-xr-sensor` XR 传感器（摄像头/ToF/眼动/IMU）—— 舜宇光学、韦尔股份、索尼、意法半导体、七鑫易维、奥比中光
- `nt-xr-power` XR 电池与电源管理 —— 欣旺达、德赛电池、比亚迪、TI、ADI、圣邦股份

### L4 平台与应用
已有：`nt-xr-perception` 空间感知（SLAM/手势/眼动）、`nt-xr-content` 空间操作系统与内容平台

新增（layer=L4）：
- `nt-6g-app` 6G 应用场景（工业互联网/车联网/低空经济/通感一体）—— 华为、中兴通讯、爱立信、诺基亚、中国移动、中国电信

---

> 跨树边文件 `data/trees/_cross.json` 由 lead 统一汇总，**本次不改动**。各树如需新增跨树关系，可在自己文件里写 `crossEdges` 数组（build.py 会读取非 `_` 开头文件的 `crossEdges`，并按 from+to+label 去重），或直接告知 lead。
