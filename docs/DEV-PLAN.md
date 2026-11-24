# 开发实施计划 · 小霍宝 HodgPal（霍奇金淋巴瘤工作台 v0.1.0）

> **声明**：本项目 **0 患者访谈 / 0 临床审核**，以下里程碑与任务边界用于协同 Analyst、Builder 与 Auditor 完成 M0–M5 交付。

---

## 里程碑与职责分工

| 阶段 | 负责人 | 交付范围 | 验收门禁 |
|---|---|---|---|
| M0–M1 规格与病种文档 | `@hl-analyst` | `docs/SPEC.md`, `DEV-REQUIREMENTS.md`, `DEV-REQUIREMENTS-2026-11-24.md`, `DIFF-MATRIX.md`, `PATIENT-FLOW.md`, `SCENARIOS.md`, `USER-RESEARCH.md`, `INTERACTION-DESIGN.md`, `CLINICAL-DATA.md`, `DEV-PLAN.md` | 0 他病种残留；明确标注 0 患者访谈 / 0 临床审核；`check-conformance.mjs` 文档项通过 |
| M4 临床试验实采快照 | `@hl-analyst` | `scripts/fetch-hodgkin-trials-2026.mjs`、`research/hodgkin/` 四件套（`manifest.json`, `trials.jsonl`, `trials.sqlite`, `SUMMARY.md`）、`research/trials-snapshot.json` | `node scripts/check-trial-snapshot.mjs .` 全绿（SHA-256、JSONL、SQLite 行数与字段 100% 一致） |
| M2–M3 原型与全栈工作台 | `@hl-builder` | 9 大菜单 × 26 条叶子路由、250px 侧栏、A/B 双档案 + 新建档案、4 组 8 项 194px 3D 翻转卡、一图秀、`add-treatment` SQLite 持久化、`trial-match.js`（三要素+`.tc-score`+健康人群/疫苗 `pct: 0`）、私密三出口隔离、`conversation` 直挂、`primer-data.js`、`README.md` + `docs/shots/v0.1/` 10 张截图 | `npm run check`、`npm run test`、`npm run audit`、`dsh-wb-cli.mjs audit .`、3 套无头浏览器探针全绿、`npm pack` 打出 `.tgz` |
| M5 独立只读验收 | `@hl-auditor` | 逐项实测命令、3 套浏览器探针、跨仓残留 grep、`tar -tzf *.tgz` | 输出 `[audit-pass]`，0 P0/P1 缺陷 |

---

## 关键风险与防呆约束
1. **语法与宿主直挂红线**：`package.json` `check` 首项必须是 `node scripts/check-frontend-syntax.mjs .`；`client.js` 严禁 `h(conversation)`。
2. **临床试验硬性排除**：`trial-match.js` 必须把健康人群/预防性疫苗试验判为「硬性条件不满足」`pct: 0`，且可对照项 `< 2` 时 `pct: null`。
3. **跨仓底本防污染**：每次提交前执行 `node scripts/check-derivative-leftovers.mjs .` 及全仓关键词 grep，确保 0 残留。
