# 霍奇金淋巴瘤（Hodgkin Lymphoma · 小霍宝 HodgPal）2026 临床试验实采快照

- **病种**：霍奇金淋巴瘤（Hodgkin Lymphoma，NCCN #12，ICD-10: C81）
- **快照日期**：2026-11-24
- **抓取时间（UTC）**：2026-11-24T07:43:14.610Z
- **数据来源**：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）
- **采集脚本**：`scripts/fetch-hodgkin-trials-2026.mjs`
- **去重后总记录数**：1873 条
- **标题/适应症直接含 Hodgkin 关键词**：980 条
- **登记状态为 RECRUITING（招募中，未核实）**：289 条
- **含中国/港澳台研究中心**：395 条

## 检索词与通道终态
- `Hodgkin Lymphoma`：SUCCESS（抓取 1000 / API totalCount=7262）
- `Classical Hodgkin Lymphoma`：SUCCESS（抓取 254 / API totalCount=254）
- `Nodular Lymphocyte-Predominant Hodgkin Lymphoma`：SUCCESS（抓取 40 / API totalCount=40）
- `Relapsed Refractory Hodgkin Lymphoma`：SUCCESS（抓取 1000 / API totalCount=2523）

## 四件套文件
1. `manifest.json`：快照元数据与 SHA-256 校验
2. `trials.jsonl`：标准 12 字段 JSONL（1873 行）
3. `trials.sqlite`：结构化 SQLite 数据库（`trials` 表 1873 行、`trial_details` 表 1873 行、`source_statuses` 表 4 行）
4. `SUMMARY.md`：本说明文档

## 口径声明
- 登记状态 ≠ 有效 ≠ 安全 ≠ 可入组；快照随时间过期，实际入组资格以研究中心与主诊医生核实为准
- 当前快照直接采自 ClinicalTrials.gov API v2 公开登记接口；ChiCTR/CDE 离线语料未覆盖霍奇金淋巴瘤完整更新，如需国内中心补充需现场联网核验官方登记库
