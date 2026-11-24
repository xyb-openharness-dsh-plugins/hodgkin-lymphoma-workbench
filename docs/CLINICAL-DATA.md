# 临床试验数据与快照口径 · 小霍宝 HodgPal

> **声明**：本项目 **0 患者访谈 / 0 临床审核**。临床试验数据直接采自公开登记接口，仅用于患者与照护者行前粗筛与复诊对照，不构成入组资格或疗效保证。

---

## 1. 数据来源与快照实测统计（2026-11-24）

- **采集脚本**：`scripts/fetch-hodgkin-trials-2026.mjs`
- **权威来源**：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）
- **产物路径**：
  - `research/hodgkin/manifest.json`
  - `research/hodgkin/trials.jsonl`
  - `research/hodgkin/trials.sqlite`（含 `trials`、`trial_details`、`source_statuses` 三表）
  - `research/hodgkin/SUMMARY.md`
  - `research/trials-snapshot.json`（工作台统一快照读模型）

| 检索词（`query.cond`） | 检索口径 | API 返回 / totalCount | 去重净增 | 终态 |
|---|---|---|---|---|
| `Hodgkin Lymphoma` | 英文标准病种名（覆盖 cHL 与 NLPHL） | 1000 / 7262 | +1000 | SUCCESS |
| `Classical Hodgkin Lymphoma` | 经典型霍奇金淋巴瘤（cHL） | 254 / 254 | +223 | SUCCESS |
| `Nodular Lymphocyte-Predominant Hodgkin Lymphoma` | 结节性淋巴细胞为主型（NLPHL） | 40 / 40 | +29 | SUCCESS |
| `Relapsed Refractory Hodgkin Lymphoma` | 复发/难治性霍奇金淋巴瘤（R/R HL） | 1000 / 2523 | +621 | SUCCESS |

- **去重后总记录数**：**1873 条**（按 NCT 登记号唯一合并，保留 `mergedSources`）
- **标题/适应症直接含 Hodgkin 关键词**：**980 条**
- **登记状态为 `RECRUITING`（招募中，未核实）**：**289 条**
- **含中国/港澳台研究中心**：**395 条**

---

## 2. 匹配引擎语义与红线规则（对齐 35 号规范）

1. **仅已确认字段参与对照**：病理亚型（cHL vs NLPHL）、分期/既往治疗线数、年龄/体能等仅在标记为医生已确认时参与计算；未确认或登记原文缺失项标为「待确认，需核方案原文」，不计入分子。
2. **展示层 `.tc-score` 评分方块**：
   - 计算公式：`pct = Math.round(matchedCount / comparedCount * 100)`，其中 `comparedCount` 仅统计可对照项；
   - **少项守卫**：`comparedCount < 2` 时 `pct = null`（不给百分数，防小分母误导）；
   - **档位词**：「字段都对得上」/「部分对得上」；
   - **禁止命名**：严禁 `eligible` 落库列、严禁 `suitability` / `适配度` / `入组概率` / `match_score`；药物靶点不进判据分母。
3. **健康人群 / 预防性疫苗硬性排除**：当试验人群限定为健康志愿者（Healthy Volunteers）或属于预防性疫苗（Prophylactic Vaccine）研究时，`trial-match.js` 必须直接判定「硬性条件不满足」且 `pct: 0`。
4. **诚实声明与离线边界**：
   - 卡片强制呈现「这不是入组资格」「登记状态未核实」「快照日期 2026-11-24」。
   - 国内 ChiCTR / CDE 离线语料未覆盖完整更新，如需国内最新中心与入组名额，需现场联网核验官方登记库并由主诊医生确认。
