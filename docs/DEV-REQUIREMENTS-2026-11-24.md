# 开发硬约束与可验证证据矩阵 · 2026-11-24

- **版本**：v0.1.0
- **日期**：2026-11-24
- **研究边界**：0 患者访谈 / 0 临床审核
- **用途**：供 `scripts/check-conformance.mjs` 与 `@hl-auditor` 逐条核验每条硬约束的可执行命令与实渲截图/探针证据。

---

## 硬约束逐条核验表

| 编号 | 硬约束内容 | 验证命令 / 探针 | 预期结果 / 截图证据 |
|---|---|---|---|
| C01 | 前端语法门禁居首，无 JSX/TS 语法错误与未定义引用 | `node scripts/check-frontend-syntax.mjs .` | 退出码 0，0 syntax errors |
| C02 | 全部静态门禁与单元测试通过 | `npm run check && npm run test` | `check` 全项绿；`test/*.test.mjs` 全部 PASS（含健康人群/预防性疫苗 `pct: 0` 单测） |
| C03 | 规范一致性与打包脚手架审计 | `npm run audit && node /Users/qinxiaoqiang/Downloads/xyb-workbench-starter/bin/dsh-wb-cli.mjs audit .` | `check-conformance.mjs` 0 失败；`dsh-wb-cli` 0 失败 |
| C04 | 霍奇金淋巴瘤临床试验快照完整性与哈希校验 | `node scripts/check-trial-snapshot.mjs .` | `research/hodgkin/` 四件套存在且 `manifest.json` SHA-256、JSONL、SQLite `trials`/`source_statuses` 行数完全一致 |
| C05 | 临床试验四段链路与三态匹配语义 | `node scripts/check-trial-chain.mjs . && node scripts/check-trial-matching.mjs .` | 四段链路齐，含「待确认，需核方案原文」「不是入组资格」「未核实」「登记字段符合度」与 `< 2` 守卫 |
| C06 | 跨仓底本残留清零 | `node scripts/check-derivative-leftovers.mjs .` 及跨仓他病种词与底本角色名 grep | 0 命中 |
| C07 | 原生 AI 对话直挂与 DSH 宿主契约 | `node scripts/check-agent-pane-contract.mjs . && node scripts/check-host-contract.mjs` | `client.js` 直接渲染 `conversation`（无 `h(conversation)`），点击 AI 对话不报错 |
| C08 | 26 条叶子路由、4 组 8 项 194px 3D 翻转卡、一图秀、add-treatment 落库、`.tc-score`、私密隔离、390px 0 溢出 | `node scripts/probe-hodgkin-m2.mjs` | 26 路由全通，8 张指标卡高度 194px 且可翻转，治疗事件可弹窗落库 SQLite，390px 视口 `scrollWidth <= innerWidth`，0 `pageerror` |
| C09 | 疾病概要整页面板 P1–P8 验收 | `node scripts/probe-disease-primer.mjs --url http://127.0.0.1:<port>/prototypes/v0.1/index.html` | 10/10 通过 |
| C10 | 全页视图与 10 张高清实渲截图墙 | `node scripts/probe-page-view.mjs --url http://127.0.0.1:<port>/prototypes/v0.1/index.html` | 13/13 通过；`docs/shots/v0.1/` 产出 10 张实渲截图并嵌入 `README.md` |
| C11 | npm 打包产物纯净性检查 | `npm pack && tar -tzf xyb-community-hodgkin-lymphoma-workbench-0.1.0.tgz` | 成功产出 `.tgz`，仅含 `dsh/`、`lib/`、`assets/`、`cordis.patch.yml`、`README.md`、`NOTICE.md`、`package.json` |
