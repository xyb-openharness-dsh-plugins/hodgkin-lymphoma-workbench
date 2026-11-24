/**
 * 小霍宝 HodgPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与 A/B 演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      const childTables = [
        'lab_results', 'hl_pathology', 'pet_assessments', 'treatment_courses',
        'b_symptom_logs', 'pulmonary_cardiac_logs', 'fertility_thyroid_logs',
        'infection_marrow_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
        'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
        'section_titles', 'metric_group_titles',
      ]
      for (const k of demoKeys) {
        for (const t of childTables) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#3b4d8f', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insPath = db.prepare(`INSERT INTO hl_pathology
      (profile_key, specimen_date, biopsy_site, histology_text, hl_subtype, ihc_cd30_status, ihc_cd15_status,
       ihc_pax5_cd20_text, eber_ish_status, bulky_mediastinal_text, documented_ann_arbor_text,
       documented_b_symptom_text, ips_documented_text, pathology_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insPet = db.prepare(`INSERT INTO pet_assessments
      (profile_key, scanned_on, pet_timepoint, target_lesion_site, suvmax, mediastinal_suvmax, liver_suvmax,
       deauville_score, lugano_text_verbatim, scan_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insTreat = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, total_dose_gy, fractions,
       cycle_count, stem_cell_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insBSym = db.prepare(`INSERT INTO b_symptom_logs
      (profile_key, logged_on, fever_over_38, night_sweats, weight_kg, pruritus_flag, alcohol_pain_flag, fatigue_level, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insPulm = db.prepare(`INSERT INTO pulmonary_cardiac_logs
      (profile_key, assessed_on, dlco_pct, fvc_pct, lvef_pct, respiratory_symptom, bleomycin_status, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insFert = db.prepare(`INSERT INTO fertility_thyroid_logs
      (profile_key, logged_on, fertility_measure, tsh_miu_l, ft4_pmol_l, rt_neck_mediastinal, thyroid_med_text, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insInf = db.prepare(`INSERT INTO infection_marrow_logs
      (profile_key, logged_on, anc_val, hb_val, plt_val, temp_max_c, gcsf_given, prophylaxis_note, emergency_flag, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    for (const p of seed.profiles || []) {
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(['ESR', 'LDH', 'SUV_MAX', 'DEAU_SCORE']), seed.TODAY, p.isDemo ? 1 : 0,
      )
      if (p.pathology && p.pathology.histologyText) {
        const pt = p.pathology
        insPath.run(
          p.id, pt.specimenDate ?? null, pt.biopsySite || '', pt.histologyText,
          pt.hlSubtype ?? null, pt.ihcCd30Status ?? null, pt.ihcCd15Status ?? null,
          pt.ihcPax5Cd20Text ?? null, pt.eberIshStatus ?? null, pt.bulkyMediastinalText ?? null,
          pt.documentedAnnArborText ?? null, pt.documentedBSymptomText ?? null, pt.ipsDocumentedText ?? null,
          pt.pathologyOrg ?? null, pt.reportRef ?? null, seed.TODAY,
        )
        if (pt.hlSubtypeLabel) insFact.run(p.id, 'hl_subtype_label', pt.hlSubtypeLabel, seed.TODAY)
      }
      for (const pet of p.petAssessments || []) {
        insPet.run(
          p.id, pet.scannedOn, pet.petTimepoint || 'baseline_pet', pet.targetLesionSite ?? null,
          pet.suvmax ?? null, pet.mediastinalSuvmax ?? null, pet.liverSuvmax ?? null,
          pet.deauvilleScore ?? null, pet.luganoTextVerbatim ?? null, pet.scanOrg ?? null,
          pet.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insTreat.run(
          p.id, t.courseKind, t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.totalDoseGy ?? null, t.fractions ?? null, t.cycleCount ?? null, t.stemCellNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const bs of p.bSymptomLogs || []) {
        insBSym.run(
          p.id, bs.loggedOn, bs.feverOver38 ? 1 : 0, bs.nightSweats ? 1 : 0,
          bs.weightKg ?? null, bs.pruritusFlag ? 1 : 0, bs.alcoholPainFlag ? 1 : 0,
          bs.fatigueLevel ?? null, bs.note ?? null, bs.private ? 1 : 0,
        )
      }
      for (const pc of p.pulmonaryCardiacLogs || []) {
        insPulm.run(
          p.id, pc.assessedOn, pc.dlcoPct ?? null, pc.fvcPct ?? null, pc.lvefPct ?? null,
          pc.respiratorySymptom ?? null, pc.bleomycinStatus ?? null, pc.org ?? null,
          pc.note ?? null, pc.private ? 1 : 0,
        )
      }
      for (const ft of p.fertilityThyroidLogs || []) {
        insFert.run(
          p.id, ft.loggedOn, ft.fertilityMeasure ?? null, ft.tshMiuL ?? null, ft.ft4PmolL ?? null,
          ft.rtNeckMediastinal ? 1 : 0, ft.thyroidMedText ?? null, ft.org ?? null,
          ft.note ?? null, ft.private ? 1 : 0,
        )
      }
      for (const im of p.infectionMarrowLogs || []) {
        insInf.run(
          p.id, im.loggedOn, im.ancVal ?? null, im.hbVal ?? null, im.pltVal ?? null,
          im.tempMaxC ?? null, im.gcsfGiven ? 1 : 0, im.prophylaxisNote ?? null,
          im.emergencyFlag ? 1 : 0, im.note ?? null, im.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.itemKind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport ? 1 : 0, v.addedOn ?? null, v.answered ? seed.TODAY : null,
          v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(
          p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? null,
          f.private === false ? 0 : 1,
        )
      }
      for (const r of p.reports || []) {
        insReport.run(
          p.id, r.id ?? null, r.title, r.kind ?? null, r.reportedOn ?? null,
          r.sourceState ?? null, r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY,
        )
        if (r.fullText) insFact.run(p.id, 'report_full:' + (r.id || r.title), r.fullText, r.reportedOn ?? seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? null, null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, h.ver || 1, seed.TODAY)
      }
      for (const nct of p.savedTrials || []) {
        insTrial.run(
          p.id, nct, 'ctgov:' + nct, seed.TRIAL_SNAPSHOT_META?.snapshotDate || '2026-11-24',
          '字段都对得上', 2, 2, 1, '[]', '登记状态，未核实', seed.TODAY,
        )
      }
    }
    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  const seed = loadDemoSeed()
  const seedByKey = Object.fromEntries((seed.METRIC_DEFS || []).map((m) => [m.key, m]))
  const rows = db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all()
  return rows.map((r) => {
    const base = seedByKey[r.key] || {}
    return {
      key: r.key,
      title: r.title,
      shortTitle: base.shortTitle || r.title,
      category: r.category,
      catTitle: base.catTitle || r.category,
      unit: r.unit,
      decimals: r.decimals,
      chartMode: r.chart_mode,
      changeMode: r.change_mode,
      color: r.color,
      ctcaeTerm: r.ctcae_term,
      refNote: base.refNote || r.note || '',
      note: r.note || '',
    }
  })
}

export function readSubject(db, pr) {
  const key = pr.profile_key
  const facts = {}
  for (const f of db.prepare('SELECT * FROM profile_facts WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key)) {
    facts[f.fact_key] = f.fact_value
  }

  const pRow = db.prepare('SELECT * FROM hl_pathology WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid DESC LIMIT 1').get(key)
  const pathology = pRow ? {
    specimenDate: pRow.specimen_date ?? null,
    biopsySite: pRow.biopsy_site,
    histologyText: pRow.histology_text,
    hlSubtype: pRow.hl_subtype ?? null,
    hlSubtypeLabel: facts.hl_subtype_label || (
      pRow.hl_subtype === 'chl_ns' ? '经典型 · 结节硬化型（NSCHL）' :
      pRow.hl_subtype === 'chl_mc' ? '经典型 · 混合细胞型（MCCHL）' :
      pRow.hl_subtype === 'chl_lr' ? '经典型 · 富于淋巴细胞型（LRCHL）' :
      pRow.hl_subtype === 'chl_ld' ? '经典型 · 淋巴细胞消减型（LDCHL）' :
      pRow.hl_subtype === 'nlphl' ? '结节性淋巴细胞为主型（NLPHL）' : '分型待补充'
    ),
    ihcCd30Status: pRow.ihc_cd30_status ?? null,
    ihcCd15Status: pRow.ihc_cd15_status ?? null,
    ihcPax5Cd20Text: pRow.ihc_pax5_cd20_text ?? null,
    eberIshStatus: pRow.eber_ish_status ?? null,
    bulkyMediastinalText: pRow.bulky_mediastinal_text ?? null,
    documentedAnnArborText: pRow.documented_ann_arbor_text ?? null,
    documentedBSymptomText: pRow.documented_b_symptom_text ?? null,
    ipsDocumentedText: pRow.ips_documented_text ?? null,
    pathologyOrg: pRow.pathology_org ?? null,
    reportRef: pRow.report_ref ?? null,
  } : {}

  const petAssessments = db.prepare('SELECT * FROM pet_assessments WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((pet) => ({
    id: `pet-${pet.id}`,
    scannedOn: pet.scanned_on,
    petTimepoint: pet.pet_timepoint,
    targetLesionSite: pet.target_lesion_site ?? '',
    suvmax: pet.suvmax ?? null,
    mediastinalSuvmax: pet.mediastinal_suvmax ?? null,
    liverSuvmax: pet.liver_suvmax ?? null,
    deauvilleScore: pet.deauville_score ?? null,
    luganoTextVerbatim: pet.lugano_text_verbatim ?? '',
    scanOrg: pet.scan_org ?? '',
    note: pet.note ?? '',
  }))

  const treatments = db.prepare('SELECT * FROM treatment_courses WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((t) => ({
    id: `tr-${t.id}`,
    courseKind: t.course_kind,
    title: t.title,
    regimenText: t.regimen_text ?? '',
    startDate: t.start_date,
    endDate: t.end_date ?? null,
    totalDoseGy: t.total_dose_gy ?? null,
    fractions: t.fractions ?? null,
    cycleCount: t.cycle_count ?? null,
    stemCellNote: t.stem_cell_note ?? null,
    statusText: t.status_text ?? '',
    org: t.org ?? '',
    note: t.note ?? '',
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((l) => ({
    id: `lab-${l.id}`,
    metricKey: l.metric_key,
    date: l.measured_on ?? null,
    carePhase: l.care_phase ?? '',
    value: l.value,
    unit: l.unit ?? '',
    refLow: l.ref_low ?? null,
    refHigh: l.ref_high ?? null,
    method: l.method ?? '',
    org: l.org ?? '',
    reportId: l.report_id ?? '',
    private: !!l.is_private,
    note: l.note ?? '',
  }))

  const bSymptomLogs = db.prepare('SELECT * FROM b_symptom_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((bs) => ({
    id: `bs-${bs.id}`,
    loggedOn: bs.logged_on,
    feverOver38: bs.fever_over_38 ?? 0,
    nightSweats: bs.night_sweats ?? 0,
    weightKg: bs.weight_kg ?? null,
    pruritusFlag: bs.pruritus_flag ?? 0,
    alcoholPainFlag: bs.alcohol_pain_flag ?? 0,
    fatigueLevel: bs.fatigue_level ?? null,
    note: bs.note ?? '',
    private: !!bs.is_private,
  }))

  const pulmonaryCardiacLogs = db.prepare('SELECT * FROM pulmonary_cardiac_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((pc) => ({
    id: `pc-${pc.id}`,
    assessedOn: pc.assessed_on,
    dlcoPct: pc.dlco_pct ?? null,
    fvcPct: pc.fvc_pct ?? null,
    lvefPct: pc.lvef_pct ?? null,
    respiratorySymptom: pc.respiratory_symptom ?? '',
    bleomycinStatus: pc.bleomycin_status ?? '',
    org: pc.org ?? '',
    note: pc.note ?? '',
    private: !!pc.is_private,
  }))

  const fertilityThyroidLogs = db.prepare('SELECT * FROM fertility_thyroid_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((ft) => ({
    id: `ft-${ft.id}`,
    loggedOn: ft.logged_on,
    fertilityMeasure: ft.fertility_measure ?? '',
    tshMiuL: ft.tsh_miu_l ?? null,
    ft4PmolL: ft.ft4_pmol_l ?? null,
    rtNeckMediastinal: ft.rt_neck_mediastinal ?? 0,
    thyroidMedText: ft.thyroid_med_text ?? '',
    org: ft.org ?? '',
    note: ft.note ?? '',
    private: !!ft.is_private,
  }))

  const infectionMarrowLogs = db.prepare('SELECT * FROM infection_marrow_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((im) => ({
    id: `im-${im.id}`,
    loggedOn: im.logged_on,
    ancVal: im.anc_val ?? null,
    hbVal: im.hb_val ?? null,
    pltVal: im.plt_val ?? null,
    tempMaxC: im.temp_max_c ?? null,
    gcsfGiven: im.gcsf_given ?? 0,
    prophylaxisNote: im.prophylaxis_note ?? '',
    emergencyFlag: im.emergency_flag ?? 0,
    note: im.note ?? '',
    private: !!im.is_private,
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((m) => ({
    id: `med-${m.id}`,
    name: m.name,
    schedule: m.schedule_text ?? '',
    since: m.since_on ?? null,
    note: m.note ?? '',
    private: !!m.is_private,
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((v) => ({
    id: `vp-${v.id}`,
    itemKind: v.item_kind,
    content: v.content,
    sourceRef: v.source_ref ?? '',
    selectedForExport: !!v.selected_for_export,
    addedOn: v.added_on ?? null,
    answered: v.answered_on != null,
    private: !!v.is_private,
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((f) => ({
    id: `feel-${f.id}`,
    kind: f.kind,
    notedOn: f.noted_on,
    topic: f.topic ?? '',
    body: f.body,
    author: f.author ?? '',
    private: !!f.is_private,
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((r) => ({
    id: r.report_key || `rep-${r.id}`,
    title: r.title,
    kind: r.kind ?? '',
    reportedOn: r.reported_on ?? null,
    sourceState: r.source_state ?? '',
    keyFinding: r.key_finding ?? '',
    fullText: facts['report_full:' + (r.report_key || r.title)] || r.key_finding || '',
    private: !!r.is_private,
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY rowid').all(key).map((d) => ({
    id: `doc-${d.id}`,
    name: d.name,
    docType: d.doc_type ?? '',
    docDate: d.doc_date ?? null,
    state: d.state ?? '',
    private: !!d.is_private,
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((h) => ({
    id: `h-${h.id}`,
    name: h.name,
    dept: h.dept ?? '',
    contact: h.contact ?? '',
    ver: h.ver || 1,
  }))

  const savedTrials = db.prepare('SELECT nct_id FROM trials_matches WHERE profile_key = ? AND is_saved = 1 ORDER BY rowid').all(key).map((r) => r.nct_id)

  return {
    id: key,
    name: pr.name || '',
    ageYears: pr.age_years ?? null,
    tag: pr.meta || '',
    headline: pr.headline || '',
    anchorDate: pr.anchor_date ?? null,
    anchorLabel: pr.anchor_label ?? null,
    actionPlan: pr.action_plan ?? null,
    isDemo: !!pr.is_demo,
    pathology,
    petAssessments,
    treatments,
    labs,
    bSymptomLogs,
    pulmonaryCardiacLogs,
    fertilityThyroidLogs,
    infectionMarrowLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
}

export function readBootstrap(db) {
  const seed = loadDemoSeed()
  const rows = db.prepare('SELECT * FROM subjects ORDER BY rowid').all()
  const today = new Date()
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return {
    TODAY: todayText,
    METRIC_GROUPS: seed.METRIC_GROUPS,
    METRIC_DEFS: readMetricDefs(db),
    TRIAL_SNAPSHOT_META: seed.TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: seed.TRIAL_SAMPLES,
    profiles: rows.map((pr) => readSubject(db, pr)),
  }
}

export function bootstrapForExit(db, exit = 'full') {
  const full = readBootstrap(db)
  if (exit === 'dashboard' || exit === 'export' || exit === 'ai') {
    return stripPrivateFromBootstrap(full)
  }
  return full
}

export function readDerivedStatus(db, profileKey, today = '2026-11-24') {
  const pr = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!pr) return null
  const subj = readSubject(db, pr)
  const dayGap = (a, b) => (a && b ? Math.round((Date.parse(`${b}T00:00:00`) - Date.parse(`${a}T00:00:00`)) / 86400000) : null)
  const publicLabs = filterPublicRecords(subj.labs)
  const latestEsr = publicLabs.filter((l) => l.metricKey === 'ESR').sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()
  const latestDeau = publicLabs.filter((l) => l.metricKey === 'DEAU_SCORE').sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()
  const latestDlco = publicLabs.filter((l) => l.metricKey === 'DLCO_PCT').sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()
  return {
    profileKey,
    anchorDays: dayGap(subj.anchorDate, today),
    anchorLabel: subj.anchorLabel || null,
    latestEsr: latestEsr?.value ?? null,
    latestDeauville: latestDeau?.value ?? null,
    latestDlcoPct: latestDlco?.value ?? null,
    privateCount: countPrivateRecords(subj),
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY rowid DESC').all()
    .map((r) => ({
      profileKey: r.profile_key,
      name: r.name,
      ageYears: r.age_years ?? null,
      meta: r.meta ?? null,
      isDemo: !!r.is_demo,
      createdOn: r.created_on ?? null,
    }))
}

export function createSubject(db, { name, meta, ageYears } = {}) {
  const clean = String(name || '').trim()
  if (!clean) throw new Error('请填写档案名（可以是昵称）')
  if (clean.length > 40) throw new Error('档案名太长（≤40 字）')
  const key = 'local-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5)
  const today = new Date().toISOString().slice(0, 10)
  db.prepare('INSERT INTO subjects (profile_key, name, age_years, meta, headline, created_on, is_demo) VALUES (?,?,?,?,?,?,0)')
    .run(key, clean, ageYears != null ? Number(ageYears) : null, String(meta || '').trim() || null, '个人随访档案', today)
  return { profileKey: key, name: clean, isDemo: false, records: listSubjects(db) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '')
  const sub = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!sub || sub.is_demo) {
    return { deleted: null, reason: '不存在或演示档案不可删除', records: listSubjects(db) }
  }
  const childTables = [
    'lab_results', 'hl_pathology', 'pet_assessments', 'treatment_courses',
    'b_symptom_logs', 'pulmonary_cardiac_logs', 'fertility_thyroid_logs',
    'infection_marrow_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
    'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
    'section_titles', 'metric_group_titles',
  ]
  db.exec('BEGIN')
  try {
    for (const t of childTables) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ? AND is_demo = 0').run(key)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { deleted: key, records: listSubjects(db) }
}

export function saveHospital(db, { profileKey, name, dept, contact, ver } = {}) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const n = String(name || '').trim()
  if (!n) throw new Error('医院名称为必填')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,?,?)')
    .run(key, n, String(dept || ''), String(contact || ''), Math.max(1, Number(ver) || 1), today)
  return { ok: true, id: Number(info.lastInsertRowid), records: listSubjects(db) }
}

export function addRecord(db, { kind, profileKey, payload = {}, private: isPrivate } = {}) {
  const cleanKey = String(profileKey || '').trim()
  if (!cleanKey) throw new Error('缺少 profileKey')
  const sub = db.prepare('SELECT profile_key FROM subjects WHERE profile_key = ?').get(cleanKey)
  if (!sub) throw new Error('档案不存在：' + cleanKey)
  const P = payload || {}
  const priv = isPrivate ? 1 : 0
  const today = new Date().toISOString().slice(0, 10)
  let info

  if (kind === 'lab') {
    if (!P.date || P.value == null) throw new Error('化验日期与数值为必填项')
    let mKey = P.metricKey
    if (!mKey && P.metric) {
      const mdef = db.prepare('SELECT key FROM metric_defs WHERE key = ? OR title = ?').get(String(P.metric), String(P.metric))
      if (!mdef) throw new Error('未知指标：' + P.metric)
      mKey = mdef.key
    }
    if (!mKey) throw new Error('缺少 metricKey 或 metric')
    info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, unit, ref_low, ref_high, method, org, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, mKey, P.date, P.carePhase ?? null, Number(P.value), P.unit ?? null, P.refLow ?? null, P.refHigh ?? null, P.method ?? null, P.org ?? null, priv, P.note ?? null)
  } else if (kind === 'b_symptom') {
    if (!P.loggedOn) throw new Error('B 症状记录日期为必填项')
    info = db.prepare(`INSERT INTO b_symptom_logs
      (profile_key, logged_on, fever_over_38, night_sweats, weight_kg, pruritus_flag, alcohol_pain_flag, fatigue_level, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.loggedOn, P.feverOver38 ? 1 : 0, P.nightSweats ? 1 : 0, P.weightKg ?? null, P.pruritusFlag ? 1 : 0, P.alcoholPainFlag ? 1 : 0, P.fatigueLevel ?? null, P.note ?? null, priv)
  } else if (kind === 'pulmonary_cardiac') {
    if (!P.assessedOn) throw new Error('心肺随访日期为必填项')
    info = db.prepare(`INSERT INTO pulmonary_cardiac_logs
      (profile_key, assessed_on, dlco_pct, fvc_pct, lvef_pct, respiratory_symptom, bleomycin_status, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.assessedOn, P.dlcoPct ?? null, P.fvcPct ?? null, P.lvefPct ?? null, P.respiratorySymptom ?? null, P.bleomycinStatus ?? null, P.org ?? null, P.note ?? null, priv)
  } else if (kind === 'fertility_thyroid') {
    if (!P.loggedOn) throw new Error('生育力与甲状腺记录日期为必填项')
    info = db.prepare(`INSERT INTO fertility_thyroid_logs
      (profile_key, logged_on, fertility_measure, tsh_miu_l, ft4_pmol_l, rt_neck_mediastinal, thyroid_med_text, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.loggedOn, P.fertilityMeasure ?? null, P.tshMiuL ?? null, P.ft4PmolL ?? null, P.rtNeckMediastinal ? 1 : 0, P.thyroidMedText ?? null, P.org ?? null, P.note ?? null, priv)
  } else if (kind === 'infection_marrow') {
    if (!P.loggedOn) throw new Error('骨髓抑制与感染记录日期为必填项')
    info = db.prepare(`INSERT INTO infection_marrow_logs
      (profile_key, logged_on, anc_val, hb_val, plt_val, temp_max_c, gcsf_given, prophylaxis_note, emergency_flag, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.loggedOn, P.ancVal ?? null, P.hbVal ?? null, P.pltVal ?? null, P.tempMaxC ?? null, P.gcsfGiven ? 1 : 0, P.prophylaxisNote ?? null, P.emergencyFlag ? 1 : 0, P.note ?? null, priv)
  } else if (kind === 'pet') {
    if (!P.scannedOn || !P.petTimepoint) throw new Error('PET 检查日期与时间点为必填项')
    info = db.prepare(`INSERT INTO pet_assessments
      (profile_key, scanned_on, pet_timepoint, target_lesion_site, suvmax, mediastinal_suvmax, liver_suvmax, deauville_score, lugano_text_verbatim, scan_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(cleanKey, P.scannedOn, P.petTimepoint, P.targetLesionSite ?? null, P.suvmax ?? null, P.mediastinalSuvmax ?? null, P.liverSuvmax ?? null, P.deauvilleScore ?? null, P.luganoTextVerbatim ?? null, P.scanOrg ?? null, P.note ?? null, priv, today)
  } else if (kind === 'meds') {
    if (!P.name) throw new Error('药名为必填项')
    info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(cleanKey, P.name, P.scheduleText ?? null, P.sinceOn ?? null, P.note ?? null, priv)
  } else if (kind === 'visit_prep' || kind === 'q') {
    if (!P.content && !P.question) throw new Error('问题内容为必填项')
    info = db.prepare('INSERT INTO visit_prep_items (profile_key, item_kind, content, source_ref, selected_for_export, added_on, is_private, ver) VALUES (?,?,?,?,1,?,?,1)')
      .run(cleanKey, P.itemKind || 'question', P.content || P.question, P.sourceRef ?? null, P.addedOn ?? today, priv)
  } else if (kind === 'report') {
    if (!P.title) throw new Error('报告标题为必填项')
    info = db.prepare('INSERT INTO reports (profile_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on) VALUES (?,?,?,?,?,?,?,1,?)')
      .run(cleanKey, P.title, P.kind ?? '医疗报告', P.reportedOn ?? today, P.sourceState ?? '原件已登记', P.keyFinding ?? null, priv, today)
  } else if (kind === 'feelings' || kind === 'feel' || kind === 'family') {
    if (!P.body) throw new Error('感受内容为必填项')
    const feelPriv = isPrivate === false ? 0 : 1
    info = db.prepare('INSERT INTO feelings_logs (profile_key, kind, noted_on, topic, body, author, is_private, ver) VALUES (?,?,?,?,?,?,?,1)')
      .run(cleanKey, P.kind || (kind === 'family' ? 'family' : 'feel'), P.notedOn ?? today, P.topic ?? null, P.body, P.author ?? '本人', feelPriv)
  } else if (kind === 'treatment' || kind === 'treat') {
    if (!P.startDate || !P.title) throw new Error('治疗日期与名称为必填项')
    info = db.prepare('INSERT INTO treatment_courses (profile_key, course_kind, title, regimen_text, start_date, end_date, total_dose_gy, fractions, cycle_count, stem_cell_note, status_text, org, note, is_private, ver, created_on) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)')
      .run(cleanKey, P.courseKind || 'abvd', P.title, P.regimenText ?? null, P.startDate, P.endDate ?? null, P.totalDoseGy ?? null, P.fractions ?? null, P.cycleCount ?? null, P.stemCellNote ?? null, P.statusText ?? '已完成', P.org ?? null, P.note ?? null, priv, today)
  } else {
    throw new Error('不支持的记录类型：' + kind)
  }
  return { ok: true, id: Number(info.lastInsertRowid), kind }
}

export { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords }
