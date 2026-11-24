# 小霍宝 HodgPal · 霍奇金淋巴瘤工作台

> **定位声明**：面向霍奇金淋巴瘤（Hodgkin Lymphoma · 小霍宝 HodgPal · NCCN #12 · ICD-10: C81）患者与照护者的本机优先病程整理与就诊准备工具。**仅做客观数据整理与复诊准备，绝不作诊断、不推算 Ann Arbor/Lugano 分期、不推荐处方用药；所有结论与解读归主诊医生。**（当前文档与合成示例均为 `0 患者访谈 · 0 临床审核`。）

---

## 疾病概要

### 1. 定义
霍奇金淋巴瘤（Hodgkin Lymphoma, HL）是起源于生发中心 B 细胞的淋巴系统肿瘤，病理上以存在特征性 Reed-Sternberg（R-S）细胞或 LP 细胞为标志，分为经典型霍奇金淋巴瘤（cHL，含结节硬化型、混合细胞型、富于淋巴细胞型、淋巴细胞消减型）与结节性淋巴细胞为主型（NLPHL）；本工作台仅客观照录病历中的 Ann Arbor/Lugano 分期与 B 症状原话，绝不推算分期。

### 2. 医学资料规范和指南情况
对齐 NCCN #12 霍奇金淋巴瘤指南、Lugano 修订分期与 Deauville 5 分法客观评分口径（1–5 分）及 NCI CTCAE v5.0 客观分级对照（中性粒细胞减少、贫血、肺弥散功能减低等），所有数值解读与方案决策均归主诊医生。

### 3. 目前治疗全景概要
覆盖初诊一线化疗（ABVD、A+AVD、升级 BEACOPP）、受累野放疗（ISRT 20–30 Gy）、复发挽救免疫/化疗（PD-1 单抗联合 ICE/DHAP 等）及自体造血干细胞移植（ASCT）；已通过 ClinicalTrials.gov API v2 实采去重 **1873 条**霍奇金淋巴瘤相关登记研究（`research/hodgkin/`，快照日期 `2026-11-24`，其中标题/适应症直接含 Hodgkin 关键词 980 条、RECRUITING 招募中 289 条、含中国/港澳台中心 395 条），粗筛严格排除健康人群与预防性疫苗试验（判「硬性条件不满足」`pct: 0`）。

### 4. 发展趋势
面向 4 组 8 项核心指标（`ESR`、`LDH`、`SUV_MAX`、`DEAU_SCORE`、`ANC`、`HB`、`DLCO_PCT`、`HL_B_SYMPTOM_FATIGUE`［离散节点］）与博来霉素肺毒性（DLCO%）、远期甲状腺（TSH/FT4）及生育力保护的长期随访管理，结合私密记录三出口隔离（看板摘要 / 复诊导出 / AI 对话草稿）保护患者隐私。

---

## 界面实渲截图墙（v0.1.0 · 1280×860 @2x）

| 1. 档案 A 看板（初诊 ABVD 建档） | 2. 4 组 8 项 194px 定高 3D 翻转指标卡 |
| :---: | :---: |
| ![档案 A 看板](docs/shots/v0.1/01-dashboard-overview.png) | ![3D 翻转指标卡](docs/shots/v0.1/02-metrics-cards-flip.png) |
| 3. 多指标一图秀（曲线 + 泳道 + 离散节点） | 4. 治疗历程与新增治疗事件弹窗 |
| ![病情一图秀](docs/shots/v0.1/03-timeline-chart.png) | ![新增治疗事件](docs/shots/v0.1/04-treatment-dialog.png) |
| 5. PET-CT Deauville 5 分法客观记录 | 6. 专护：博来霉素肺毒性 DLCO% 与心肺随访 |
| ![Deauville 评估](docs/shots/v0.1/05-pet-deauville.png) | ![心肺随访](docs/shots/v0.1/06-care-pulmonary.png) |
| 7. 临床试验三要素与 35 号 `.tc-score` 方块 | 8. 资料库与化验报告原文 |
| ![临床试验对账](docs/shots/v0.1/07-trials-match.png) | ![资料报告](docs/shots/v0.1/08-records-docs.png) |
| 9. 私密记录区（三出口代码级隔离） | 10. `? 疾病概要` 整页浮窗（36 号） |
| ![私密隔离区](docs/shots/v0.1/09-visits-private.png) | ![疾病概要浮窗](docs/shots/v0.1/10-disease-primer.png) |

---

## 开发顺序与架构

- **数据层（`schema/` & `lib/db.mjs`）**：25 张规范化 SQLite 表，0 判读列；`lib/privacy.mjs` 的 `filterPublicRecords()` 负责看板摘要 / 复诊导出 / AI 对话草稿三出口私密隔离；支持 A/B 演示档案（`is_demo=1`）与「＋ 新建档案」（`is_demo=0`）并存。
- **前端工作台（`prototypes/v0.1/` → `public/`）**：9 大一级菜单 × 26 条叶子路由、250px 侧边栏、194px 3D 翻转指标卡、全期独立归一化一图秀、治疗事件 `<dialog id="dialog">` 表单真实 POST 落库。
- **DSH 宿主插件（`dsh/` & `src/client.js` → `lib/client.js`）**：`customFrame: true`（业务区 65% / 原生 AI 面板 35%），直接挂载宿主 `conversation` 元素（不使用 `h(conversation)`），`agent-draft` 草稿只填不自动发送。

## 本地验证与打包

```bash
npm test
npm run check
npm run audit
node scripts/probe-hodgkin-m2.mjs
npm pack
```

感谢小x宝社区与 DataElement 社区。
