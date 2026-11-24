# 项目规格 v0.1 · 小霍宝 HodgPal（霍奇金淋巴瘤患者工作台）

- **状态**：M0–M1 规格定稿（工程实现对齐 v0.1.0；**0 患者访谈 / 0 临床审核**，所有临床与患者痛点均来自公开指南与文献梳理，待真实患者与血液科/淋巴瘤科医生复核）
- **病种**：霍奇金淋巴瘤（Hodgkin Lymphoma，NCCN #12，ICD-10: C81）
- **品牌**：小霍宝 HodgPal（`@xyb-community/hodgkin-lymphoma-workbench`）
- **工作台定位**：本机优先（Local-First）的患者个人病程整理、指标趋势、治疗历程、临床试验粗筛与复诊准备工具；非医疗器械，不做诊断、分期或治疗推荐。

---

## 1. 设计者与研究/场景依据

- **研究边界声明**：本项目 **未开展患者访谈（0 患者访谈）**，**未经过临床医生审核（0 临床审核）**。疾病定义、分期框架与随访指标均依据公开医学指南与文献（WHO 第 5 版造血与淋巴组织肿瘤分类、Lugano 2014 缓解评估标准与 Deauville 5 分法、NCCN Hodgkin Lymphoma 指南框架、CSCO 淋巴瘤诊疗指南框架）；临床试验数据来自 ClinicalTrials.gov API v2 公开登记快照。
- **核心原则**：
  1. **患者视角优先**：不把医生的化疗方案决策任务包装成患者功能；患者需要的是把零散的病理报告（cHL 四型 vs NLPHL）、PET-CT（SUVmax 与 Deauville 评分）、血象/ESR/LDH/DLCO%、ABVD/A+AVD/PD-1/ISRT/ASCT 周期节点整理成可追溯的时间线与复诊问题清单。
  2. **事实与判读分离**：医学事实（如“iPET2 Deauville 3 分”“DLCO 68%”）带来源与核对状态；分期结论（Ann Arbor / Lugano I–IV 期、A/B 症状、大肿块 Bulky）必须由医生确认后才作为已确认事实参与呈现或试验粗筛。
  3. **固定出口声明**：所有治疗全景均附固定出口句——「以上是文献与指南里列出的手段，按病期与线序排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。」

---

## 2. 问题、用户与最小闭环

- **目标用户**：霍奇金淋巴瘤患者本人与授权家属照护者；覆盖经典型（cHL：结节硬化型 NSCHL、混合细胞型 MCCHL、富淋巴细胞型 LRCHL、淋巴细胞消减型 LDCHL）与结节性淋巴细胞为主型（NLPHL），贯穿初诊分期、中期 PET2（iPET2）响应调整、复发/难治挽救（PD-1/BV/ASCT）与远期随访（甲状腺、心肺、博来霉素肺毒性、生育力）。
- **最小闭环**：
  1. 选择本地资料目录（或默认演示双档案 A/B）并录入病理、分期（Ann Arbor / Lugano）、PET-CT 与血象/ESR/LDH/DLCO% 记录；
  2. 核对医生确认的分期与指标，在「病情一图秀」与 4 组 8 项 3D 翻转指标卡查看归一化趋势与最新数值；
  3. 在「治疗历程」通过顶部或底部「＋ 记录新治疗事件」录入 ABVD/A+AVD/PD-1/ISRT/ASCT 节点并持久化到 SQLite；
  4. 在「临床试验」基于已确认字段进行三要素粗筛（含健康人群/预防性疫苗硬性排除 `pct: 0`）与 `.tc-score` 符合度展示，收藏感兴趣试验；
  5. 生成复诊问题清单（可导出），同时将私密感受记录严格隔离在本机私密区（不进导出、不进摘要、不进 AI 上下文）。

---

## 3. 架构方案与宿主能力

- **布局模式**：`business-first`（业务工作台占 65% 宽度，右侧可展开 DSH 原生 AI 对话面板）。
- **前后端形态**：
  - 后端：`dsh/index.js` 基于 `@deepseek-ai/cordis` + `node:sqlite` 提供本地 SQLite 持久化与 REST API（`/subjects`、`/observations`、`/treatments`、`/trials`、`/private`、`/export` 等）。
  - 前端：`lib/client.js` 直接挂载 DSH 原生 `conversation` 组件（严禁 `h(conversation)` 包装），业务工作台包含 250px 左侧导航栏（9 大一级菜单 × 26 条叶子路由）与主视图区。
- **DSH 原生 AI 对话入口**：顶栏提供「AI 对话 / 打开 AI 对话」按钮；隐藏面板不清空工作台状态，不丢弃草稿，私密记录绝不注入 AI 对话上下文。

---

## 4. 功能范围（9 大一级菜单 × 26 条叶子路由）

1. **概览与一图秀**：今日概览、病情一图秀（多指标归一化折线与里程碑叠层）、近况摘要
2. **核心指标（4 组 8 项 194px 3D 翻转卡）**：
   - 炎症与肿瘤负荷组：`ESR`（血沉）、`LDH`（乳酸脱氢酶）
   - 影像代谢组：`SUV_MAX`（PET-CT 最大标准摄取值）、`DEAU_SCORE`（Deauville 5 分法评分）
   - 骨髓与血象组：`ANC`（中性粒细胞绝对值）、`HB`（血红蛋白）
   - 肺毒性与症状组：`DLCO_PCT`（一氧化碳弥散量百分比，监测博来霉素肺毒性）、`HL_B_SYMPTOM_FATIGUE`（B 症状与乏力分级，离散节点）
3. **病理与分期**：病理亚型（cHL 四型 / NLPHL / CD30 / CD15 / PAX5 / EBV-EBER）、Ann Arbor / Lugano 分期与 Bulky/B 症状记录
4. **治疗历程**：治疗时间线（ABVD / A+AVD / BrECADD / BEACOPP / PD-1 单抗 / BV / ISRT 放疗 / ASCT 自体干细胞移植），顶部与底部均提供 `data-action="add-treatment"`（「＋ 记录新治疗事件」）弹窗落库 SQLite
5. **随访与不良反应**：博来霉素肺毒性（DLCO%/肺部症状）、放疗远期随访（TSH 甲状腺、心脏超声/血脂）、生育力保存记录
6. **临床试验**：ClinicalTrials.gov 快照检索、三要素条件对照、`.tc-score` 符合度方块（可对照 < 2 项显示 `pct: null`；健康人群/预防性疫苗硬性排除 `pct: 0`）、收藏夹 `saved_trial`
7. **复诊准备**：复诊问题清单自动汇总与手动编辑、打印/导出（不含私密记录）
8. **私密记录**：情绪与私密感受独立存储，三出口隔离（不进导出、不进概览摘要、不进 AI 上下文）
9. **设置与数据**：资料目录、A/B 档案切换与「＋ 新建档案」、疾病概要（`?` 全屏面板）、快照状态与导入/导出

---

## 5. 数据与临床试验外部信息合同

- **事实来源与核实边界**：所有指标、病理与分期均标注来源与确认状态（`candidate` / `confirmed`）；自动提取或演示数据不冒充医生确认结论。
- **临床试验快照合同**：
  - 来源：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`），由 `scripts/fetch-hodgkin-trials-2026.mjs` 实采去重生成 `research/hodgkin/` 四件套及 `research/trials-snapshot.json`。
  - 声明：`登记状态 ≠ 有效 ≠ 安全 ≠ 可入组`，卡片强制显示快照日期与「登记状态未核实」「这不是入组资格」声明，不设 `eligible` 落库列，不出现 `suitability` / `match_score`。

---

## 6. 验证与门禁

- 静态与契约门禁：`npm run check`（首项为 `node scripts/check-frontend-syntax.mjs .`）、`npm run test`、`npm run audit`（`check-conformance.mjs`）及 `dsh-wb-cli.mjs audit .`。
- 浏览器实渲探针：`probe-hodgkin-m2.mjs`、`probe-disease-primer.mjs`、`probe-page-view.mjs`（390px 移动端 0 溢出，0 pageerror）。
- 打包验证：`npm pack` 生成 `xyb-community-hodgkin-lymphoma-workbench-0.1.0.tgz`。
