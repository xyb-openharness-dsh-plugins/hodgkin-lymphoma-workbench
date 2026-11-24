/* 霍奇金淋巴瘤（Hodgkin Lymphoma · 小霍宝 HodgPal · NCCN #12）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 霍奇金淋巴瘤数据层红线（0 判读列）：
 *   A. 全库不设 diagnosis / risk_level / activity_score / grade / stage / staging /
 *      line_of_treatment / efficacy / response_status / mrd / relapse_score /
 *      severity_grade / day_index / prognosis / eligible / suitability 等判读列；
 *   B. Ann Arbor / Lugano 分期与 B 症状仅在 hl_pathology.documented_ann_arbor_text 原文照录，严禁系统推算；
 *   C. iPET2 / EoT PET Deauville 5 分法仅存客观分值（1–5）与医生原话（lugano_text_verbatim），不作疗效自动判定；
 *   D. DLCO%（博来霉素肺毒性监测）与 ESR/LDH/ANC/HB 仅存客观数值与化验单自带参考区间；
 *   E. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   F. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 cHL 结节硬化型 · Ann Arbor II期A组 · ABVD 第 2 周期）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- ABVD/A+AVD/ASCT 状态卡计算锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「ABVD 第2周期给药日」「自体干细胞回输日（ASCT D0）」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- inflam_burden / pet_response / hematology_organ / toxicity_symptom
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（检验类百分比） / abs（评分与症状绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 中性粒细胞减少 / 贫血 / 肺弥散功能减低），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

/* 化验与监测时序：可比组 = care_phase + method + org + unit，不做跨组合并 */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 初诊基线 / 一线ABVD期 / 中期iPET2调整 / 挽救PD-1免疫期 / ASCT移植期 / 长期随访期
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张化验单自带参考下限
  ref_high      REAL,            -- 本张化验单自带参考上限
  method        TEXT,            -- 魏氏法 / 生化速率法 / 18F-FDG PET-CT / 血常规五分类 / 一氧化碳单次呼吸法 / 自评记录
  org           TEXT,            -- 检验机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、霍奇金淋巴瘤专属临床实体（7） ---------- */

/* 1. 霍奇金淋巴瘤病理、免疫组化（CD30/CD15/PAX5/EBER）与 Ann Arbor/Lugano 原话照录 */
CREATE TABLE IF NOT EXISTS hl_pathology (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date             TEXT,            -- 活检病理报告日期
  biopsy_site               TEXT NOT NULL,   -- 如 右锁骨上淋巴结切除活检 / 纵隔穿刺活检
  histology_text            TEXT NOT NULL,   -- 组织学描述原话（见典型 Reed-Sternberg 细胞及胶原纤维分隔）
  hl_subtype                TEXT,            -- chl_ns / chl_mc / chl_lr / chl_ld / nlphl / unknown
  ihc_cd30_status           TEXT,            -- positive / negative / not_tested
  ihc_cd15_status           TEXT,            -- positive / negative / not_tested
  ihc_pax5_cd20_text        TEXT,            -- PAX5 弱阳性、CD20 阴性（或 NLPHL CD20 强阳性）
  eber_ish_status           TEXT,            -- positive / negative / not_tested
  bulky_mediastinal_text    TEXT,            -- 纵隔巨块原话（如 非巨块型，纵隔最大径 4.2 cm / 纵隔肿块 >10 cm）
  documented_ann_arbor_text TEXT,            -- 病历原话照录的 Ann Arbor / Lugano 分期（如 Ann Arbor II 期 A 组），工作台不推算
  documented_b_symptom_text TEXT,            -- 病历原话照录 B 症状情况（无 A 组 / 伴夜间盗汗 B 组）
  ips_documented_text       TEXT,            -- 病历原话照录 IPS 评分（若晚期初诊医生有写，无则 NULL）
  pathology_org             TEXT,
  report_ref                TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER,
  created_on                TEXT
);

/* 2. PET-CT 代谢评估与 Deauville 5 分法客观记录 */
CREATE TABLE IF NOT EXISTS pet_assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  scanned_on            TEXT NOT NULL,
  pet_timepoint         TEXT NOT NULL,   -- baseline_pet / ipet2 / eot_pet / relapse_pet / followup_pet
  target_lesion_site    TEXT,            -- 如 纵隔及右颈部淋巴结
  suvmax                REAL,            -- 靶病灶最大 SUVmax
  mediastinal_suvmax    REAL,            -- 纵隔血池 SUVmax（参考）
  liver_suvmax          REAL,            -- 肝脏血池 SUVmax（参考）
  deauville_score       INTEGER,         -- 1–5 分客观记录（不自动下结论）
  lugano_text_verbatim  TEXT,            -- 核医学/血液科病历原话照录（如 较基线明显减低，Deauville 2 分）
  scan_org              TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER,
  created_on            TEXT
);

/* 3. 系统化疗（ABVD / A+AVD / BEACOPP）、PD-1 挽救、ISRT 放疗与 ASCT 移植周期（对应一图秀治疗泳道） */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- abvd / a_avd / beacopp / pd1_salvage / isrt / asct / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 ABVD 方案 / PD-1+ICE / ASCT）
  regimen_text     TEXT,              -- 完整方案原话（如 ABVD q14d × 4–6 周期，第2周期后行 iPET2）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  total_dose_gy    REAL,              -- 受累野放疗 ISRT 处方总剂量（Gy，如 20–30 Gy）
  fractions        INTEGER,           -- 放疗分割次数
  cycle_count      INTEGER,           -- 化疗周期数
  stem_cell_note   TEXT,              -- ASCT 预处理方案或干细胞回输说明（非移植则为 NULL）
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. B 症状（发热/盗汗/体重减轻）与乏力自评日志 */
CREATE TABLE IF NOT EXISTS b_symptom_logs (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key        TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on          TEXT NOT NULL,
  fever_over_38      INTEGER DEFAULT 0, -- 是否出现不明原因发热 ≥38.0℃（0 否 / 1 是）
  night_sweats       INTEGER DEFAULT 0, -- 是否存在浸透睡衣的夜间盗汗（0 否 / 1 是）
  weight_kg          REAL,              -- 实测体重（kg）
  pruritus_flag      INTEGER DEFAULT 0, -- 皮肤瘙痒（0 否 / 1 是）
  alcohol_pain_flag  INTEGER DEFAULT 0, -- 饮酒后淋巴结疼痛（0 否 / 1 是）
  fatigue_level      INTEGER,           -- 乏力与 B 症状综合自评（0-4，离散节点）
  note               TEXT,
  is_private         INTEGER NOT NULL DEFAULT 0,
  ver                INTEGER NOT NULL DEFAULT 1,
  superseded_by      INTEGER
);

/* 5. 博来霉素肺毒性（DLCO%）与蒽环类心脏功能随访日志 */
CREATE TABLE IF NOT EXISTS pulmonary_cardiac_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on          TEXT NOT NULL,
  dlco_pct             REAL,            -- 肺一氧化碳弥散量占预计值百分比（%）
  fvc_pct              REAL,            -- 用力肺活量占预计值百分比（%）
  lvef_pct             REAL,            -- 超声心动图左室射血分数 LVEF（%）
  respiratory_symptom  TEXT,            -- 无明显咳嗽气促 / 偶发干咳 / 活动后气短
  bleomycin_status     TEXT,            -- 继续按原计划 / 医生评估已减停博来霉素 / 未用博来霉素
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 6. 生育力保护与远期甲状腺功能（TSH/FT4）随访日志 */
CREATE TABLE IF NOT EXISTS fertility_thyroid_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  fertility_measure      TEXT,          -- 化疗前已完成精子库冷冻 / 已咨询卵巢保护 / 暂未采取措施
  tsh_miu_l              REAL,          -- 促甲状腺激素 TSH（mIU/L）
  ft4_pmol_l             REAL,          -- 游离甲状腺素 FT4（pmol/L）
  rt_neck_mediastinal    INTEGER DEFAULT 0, -- 是否曾行颈部或纵隔放疗（0 否 / 1 是）
  thyroid_med_text       TEXT,          -- 甲状腺替代用药原话（如 优甲乐 50 μg qd / 无）
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* 7. 骨髓抑制与感染发热警戒日志 */
CREATE TABLE IF NOT EXISTS infection_marrow_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  anc_val              REAL,            -- 中性粒细胞绝对值（×10^9/L）
  hb_val               REAL,            -- 血红蛋白（g/L）
  plt_val              REAL,            -- 血小板（×10^9/L）
  temp_max_c           REAL,            -- 当日最高体温（℃）
  gcsf_given           INTEGER DEFAULT 0, -- 是否使用升白针 G-CSF（0 否 / 1 是）
  prophylaxis_note     TEXT,            -- 感染预防/疫苗随访备注（如 阿昔洛韦带状疱疹预防 / 流感灭活疫苗）
  emergency_flag       INTEGER DEFAULT 0, -- 是否曾触发 ≥38.0℃ 急诊就医提示（0 否 / 1 是）
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / body_image / fertility_worry / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- iPET2 等待焦虑 / 生育力顾虑 / 脱发与外观变化 / 照护与复工压力
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 iPET2 Deauville / DLCO% 衍生）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（无 eligible / suitability 列，pct 只在展示层计算） */
CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 病理与免疫组化 / PET-CT报告 / 血常规与ESR_LDH / 肺功能DLCO / 移植随访小结
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pathology_profile ON hl_pathology(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_pet_profile ON pet_assessments(profile_key, scanned_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_bsymptom_profile ON b_symptom_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_pulm_profile ON pulmonary_cardiac_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_fertility_profile ON fertility_thyroid_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_infection_profile ON infection_marrow_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
