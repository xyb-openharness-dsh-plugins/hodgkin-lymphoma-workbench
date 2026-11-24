import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  openStore, closeStore, tableNames, seedDemoData,
  readBootstrap, createSubject, deleteSubject, addRecord, saveHospital,
} from '../lib/db.mjs'

test('openStore 建全 25 张霍奇金淋巴瘤业务表且含 A/B 演示档案', () => {
  const db = openStore(':memory:')
  const tables = tableNames(db)
  assert.equal(tables.length, 25)
  assert.ok(tables.includes('hl_pathology'))
  assert.ok(tables.includes('pet_assessments'))
  assert.ok(tables.includes('b_symptom_logs'))
  assert.ok(tables.includes('pulmonary_cardiac_logs'))
  assert.ok(tables.includes('fertility_thyroid_logs'))
  assert.ok(tables.includes('infection_marrow_logs'))

  const seeded = seedDemoData(db)
  assert.equal(seeded.skipped, false)
  assert.equal(seeded.profiles, 2)

  const b = readBootstrap(db)
  assert.equal(b.profiles.length, 2)
  assert.equal(b.METRIC_DEFS.length, 8)
  assert.equal(b.profiles[0].id, 'A')
  assert.equal(b.profiles[1].id, 'B')
  closeStore(db)
})

test('createSubject 写入 is_demo=0 真实档案且支持删除（演示档案不可删）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hodgkin-db-'))
  try {
    const db = openStore(join(dir, 'test.sqlite'))
    seedDemoData(db)
    const created = createSubject(db, { name: '测试患者甲', ageYears: 31, meta: 'cHL 结节硬化型' })
    assert.equal(created.isDemo, false)
    assert.equal(created.records.length, 3)

    const cantDel = deleteSubject(db, 'A')
    assert.equal(cantDel.deleted, null)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.deleted, created.profileKey)
    assert.equal(del.records.length, 2)
    closeStore(db)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('addRecord 支持化验、治疗事件、PET、B症状、心肺、甲状腺、感染与私密感受落库 SQLite', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const created = createSubject(db, { name: '张同学', meta: '随访' })
  const k = created.profileKey

  assert.equal(addRecord(db, { kind: 'lab', profileKey: k, payload: { metricKey: 'ESR', date: '2026-11-20', value: 24, unit: 'mm/h' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'treatment', profileKey: k, payload: { startDate: '2026-11-21', courseKind: 'abvd', title: 'ABVD 第 1 周期', regimenText: 'q14d' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'pet', profileKey: k, payload: { scannedOn: '2026-11-21', petTimepoint: 'ipet2', suvmax: 2.1, deauvilleScore: 2 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'b_symptom', profileKey: k, payload: { loggedOn: '2026-11-21', fatigueLevel: 1, weightKg: 65.0 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'pulmonary_cardiac', profileKey: k, payload: { assessedOn: '2026-11-21', dlcoPct: 90, lvefPct: 64 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'fertility_thyroid', profileKey: k, payload: { loggedOn: '2026-11-21', tshMiuL: 2.3 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'infection_marrow', profileKey: k, payload: { loggedOn: '2026-11-21', ancVal: 2.4, tempMaxC: 36.6 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'feelings', profileKey: k, payload: { body: '担心 iPET2 结果' }, private: true }).ok, true)
  assert.equal(saveHospital(db, { profileKey: k, name: '协和医院', dept: '血液内科' }).ok, true)

  const b = readBootstrap(db)
  const p = b.profiles.find((x) => x.id === k)
  assert.equal(p.labs.length, 1)
  assert.equal(p.treatments.length, 1)
  assert.equal(p.petAssessments.length, 1)
  assert.equal(p.bSymptomLogs.length, 1)
  assert.equal(p.pulmonaryCardiacLogs.length, 1)
  assert.equal(p.fertilityThyroidLogs.length, 1)
  assert.equal(p.infectionMarrowLogs.length, 1)
  assert.equal(p.feelings.length, 1)
  assert.equal(p.feelings[0].private, true)
  assert.equal(p.hospitals.length, 1)
  closeStore(db)
})
