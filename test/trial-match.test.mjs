import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function loadMatcher() {
  const code = readFileSync(new URL('../prototypes/v0.1/trial-match.js', import.meta.url), 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox)
  return sandbox.window.HodgkinTrialMatch
}

test('35 号临床试验粗筛：霍奇金淋巴瘤治疗试验正常计算符合度与三态证据链', () => {
  const tm = loadMatcher()
  const trial = {
    nctId: 'NCT05841225',
    title: 'Tislelizumab + ICE for Relapsed/Refractory Classical Hodgkin Lymphoma',
    conditions: ['Relapsed Classical Hodgkin Lymphoma'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    isHodgkinSpecific: true,
  }
  const items = tm.items(trial, { type: 'interventional', region: 'china', subtype: 'chl_relapsed_refractory' })
  const sc = tm.score(items)
  assert.equal(sc.pct, 100)
  assert.equal(sc.tier, '字段都对得上')
  assert.ok(items.some((i) => i.state === '?' && /未核实/.test(i.got)))
})

test('35 号临床试验硬红线：健康人群 / 预防性疫苗试验一律判硬性条件不满足 (pct: 0)', () => {
  const tm = loadMatcher()
  const healthyTrial = {
    nctId: 'NCT09999001',
    title: 'Phase 1 Safety and Immunogenicity Study of a Prophylactic EBV mRNA Vaccine in Healthy Adult Volunteers',
    conditions: ['Healthy Volunteers', 'EBV Prophylactic Immunization'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: false,
    isHodgkinSpecific: false,
  }
  const items = tm.items(healthyTrial, { type: 'interventional', region: 'all', subtype: 'chl_newly_diagnosed' })
  const sc = tm.score(items)
  assert.equal(sc.pct, 0)
  assert.equal(sc.tier, '硬性条件不满足')
  assert.ok(items.some((i) => i.hard && i.state === '✕' && /健康人群|预防性疫苗/.test(i.got)))
})

test('可对照项不足 2 条时不强行出百分数 (pct: null)', () => {
  const tm = loadMatcher()
  const minimalTrial = {
    nctId: 'NCT00000002',
    title: 'Hodgkin Lymphoma Follow-up Study',
    conditions: ['Hodgkin Lymphoma'],
    rawStudyType: '',
    overallStatus: 'UNKNOWN',
    hasChinaSite: false,
    isHodgkinSpecific: true,
  }
  const items = tm.items(minimalTrial, { type: 'all', region: 'all', subtype: 'all' })
  const sc = tm.score(items)
  assert.equal(sc.pct, null)
  assert.equal(sc.tier, '需补充信息')
})
