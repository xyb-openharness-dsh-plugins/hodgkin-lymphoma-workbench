/* 小霍宝 HodgPal · 霍奇金淋巴瘤工作台（Hodgkin Lymphoma · NCCN #12）唯一演示种子
 * 0 患者访谈 · 0 临床审核 · 全部为合成示例，仅供工作台结构与交互演示。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-24'

  var METRIC_GROUPS = [
    { key: 'inflam_burden', title: '炎症与肿瘤负荷指标', desc: '血沉（ESR）与乳酸脱氢酶（LDH），初诊与治疗期随访参考' },
    { key: 'pet_response', title: 'PET-CT 代谢与 Deauville 评估', desc: '靶病灶 SUVmax 与 Deauville 5 分法客观记录（1–5 分）' },
    { key: 'hematology_organ', title: '血象与骨髓监测', desc: '中性粒细胞绝对值（ANC）与血红蛋白（HB），化疗期重点监测' },
    { key: 'toxicity_symptom', title: '肺弥散功能与 B 症状自评', desc: '博来霉素肺毒性监测（DLCO%）与 B 症状乏力离散自评' }
  ]

  var METRIC_DEFS = [
    {
      key: 'ESR',
      title: '红细胞沉降率（ESR）',
      shortTitle: 'ESR 血沉',
      category: 'inflam_burden',
      catTitle: '炎症与肿瘤负荷指标',
      unit: 'mm/h',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#3b4d8f',
      ctcaeTerm: null,
      refNote: '参考区间 0–20 mm/h（以化验单为准）；无 B 症状组 ESR ≥50 为常见风险参考阈值'
    },
    {
      key: 'LDH',
      title: '乳酸脱氢酶（LDH）',
      shortTitle: 'LDH',
      category: 'inflam_burden',
      catTitle: '炎症与肿瘤负荷指标',
      unit: 'U/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#5c6bc0',
      ctcaeTerm: null,
      refNote: '参考区间 120–250 U/L（各检验科试剂不同，不同医院不混折线）'
    },
    {
      key: 'SUV_MAX',
      title: 'PET-CT 靶病灶 SUVmax',
      shortTitle: 'SUVmax',
      category: 'pet_response',
      catTitle: 'PET-CT 代谢与 Deauville 评估',
      unit: 'SUV',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#7b4397',
      ctcaeTerm: null,
      refNote: '18F-FDG PET-CT 靶病灶最大标准摄取值，需结合同期纵隔/肝脏血池对照'
    },
    {
      key: 'DEAU_SCORE',
      title: 'Deauville 5 分法评分',
      shortTitle: 'Deauville',
      category: 'pet_response',
      catTitle: 'PET-CT 代谢与 Deauville 评估',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#9c27b0',
      ctcaeTerm: null,
      refNote: '1–5 分客观记录（1–3 分在 Lugano 标准常作代谢缓解参考，解读归医生）'
    },
    {
      key: 'ANC',
      title: '中性粒细胞绝对值（ANC）',
      shortTitle: 'ANC 中性粒',
      category: 'hematology_organ',
      catTitle: '血象与骨髓监测',
      unit: '×10⁹/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#00897b',
      ctcaeTerm: '中性粒细胞减少',
      refNote: '参考区间 1.8–6.3 ×10⁹/L；<1.0 或伴发热 ≥38.0℃ 需立即联系血液科急诊'
    },
    {
      key: 'HB',
      title: '血红蛋白（HB）',
      shortTitle: 'HB 血红蛋白',
      category: 'hematology_organ',
      catTitle: '血象与骨髓监测',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#26a69a',
      ctcaeTerm: '贫血',
      refNote: '参考区间 115–150 g/L（女性）/ 130–175 g/L（男性）'
    },
    {
      key: 'DLCO_PCT',
      title: '肺一氧化碳弥散量（DLCO%）',
      shortTitle: 'DLCO%',
      category: 'toxicity_symptom',
      catTitle: '肺弥散功能与 B 症状自评',
      unit: '%',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#c65102',
      ctcaeTerm: '肺弥散功能减低',
      refNote: '博来霉素肺毒性监测核心客观指标（预计值百分比，常参考 ≥80% 为正常基线）'
    },
    {
      key: 'HL_B_SYMPTOM_FATIGUE',
      title: 'B 症状与乏力自评（离散节点）',
      shortTitle: 'B症状/乏力',
      category: 'toxicity_symptom',
      catTitle: '肺弥散功能与 B 症状自评',
      unit: '级',
      decimals: 0,
      chartMode: 'discrete_node',
      changeMode: 'abs',
      color: '#ef6c00',
      ctcaeTerm: '乏力',
      refNote: '0–4 级主观离散自评（0 无症状 / 1 轻度 / 2 中度 / 3 影响日常 / 4 严重），仅画离散节点不连线'
    }
  ]

  var TRIAL_SNAPSHOT_META = {
    snapshotDate: '2026-11-24',
    source: 'ClinicalTrials.gov API v2',
    totalCount: 6,
    note: '离线快照仅供粗筛对照，登记状态未核实，以官方登记页与主诊医生为准'
  }

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT03907488',
      title: 'Nivolumab + AVD 对比 Brentuximab Vedotin + AVD 初诊晚期经典型霍奇金淋巴瘤（SWOG S1826）',
      fullTitle: 'A Phase III Randomized Study of Nivolumab (NSC-748726) Plus AVD or Brentuximab Vedotin (NSC-749710) Plus AVD in Patients With Newly Diagnosed Advanced Stage Classical Hodgkin Lymphoma',
      conditions: ['Classical Hodgkin Lymphoma', 'Untreated Hodgkin Lymphoma'],
      studyType: 'INTERVENTIONAL',
      overallStatus: 'ACTIVE_NOT_RECRUITING',
      hasChinaSite: false,
      isHodgkinSpecific: true,
      phase: 'Phase 3',
      purpose: '评估 PD-1 抑制剂联合 AVD（N-AVD）对比维布妥昔单抗联合 AVD（BV-AVD）在初诊 III–IV 期经典型霍奇金淋巴瘤中的无进展生存表现，并去除了博来霉素以减少肺毒性。',
      route: '静脉输注（Nivolumab 或 Brentuximab Vedotin 联合 AVD 方案，每 14 天 1 次，共 6 周期）',
      regimenAndKeyCriteria: '方案：Nivolumab + AVD vs BV + AVD；关键入排：初诊未治 III/IV 期 cHL、年龄 ≥12 岁、LVEF ≥50%、无活动性自身免疫病。'
    },
    {
      nctId: 'NCT05841225',
      title: '替雷利珠单抗联合 ICE 挽救治疗复发/难治经典型霍奇金淋巴瘤的多中心研究',
      fullTitle: 'Tislelizumab Combined With ICE Regimen as Salvage Therapy in Relapsed or Refractory Classical Hodgkin Lymphoma',
      conditions: ['Relapsed Classical Hodgkin Lymphoma', 'Refractory Hodgkin Lymphoma'],
      studyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      hasChinaSite: true,
      isHodgkinSpecific: true,
      phase: 'Phase 2',
      purpose: '探索国产 PD-1 单抗（替雷利珠单抗）联合传统 ICE 挽救化疗在复发/难治 cHL 患者中的完全代谢缓解率（CMR）及桥接自体造血干细胞移植（ASCT）的安全性。',
      route: '静脉输注（替雷利珠单抗 200 mg + ICE 方案，21 天为 1 周期，共 2–3 周期后行 PET-CT 评估）',
      regimenAndKeyCriteria: '方案：Tislelizumab + ICE；关键入排：经活检证实的复发/难治 cHL、既往一线含蒽环类方案失败、适合后续 ASCT 巩固、含中国多家血液中心。'
    },
    {
      nctId: 'NCT04685616',
      title: 'ABVD 联合或不联合受累野放疗（ISRT）在早期无巨块型 cHL 中的 PET 引导降阶研究',
      fullTitle: 'PET-Adapted De-Escalation of ABVD and Involved-Site Radiotherapy (ISRT) in Early-Stage Favorable Classical Hodgkin Lymphoma',
      conditions: ['Early Stage Hodgkin Lymphoma', 'Classical Hodgkin Lymphoma'],
      studyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      hasChinaSite: true,
      isHodgkinSpecific: true,
      phase: 'Phase 2',
      purpose: '验证早期 cHL 患者在 ABVD 2 周期后若 iPET2 达到 Deauville 1–3 分，是否可免除博来霉素及/或豁免纵隔放疗，从而降低远期心肺与甲状腺毒性。',
      route: '静脉化疗（ABVD 2 周期后按 iPET2 分层进入 AVD 或 ISRT 20 Gy）',
      regimenAndKeyCriteria: '方案：ABVD -> iPET2 分层（Deauville 1–3 分降阶）；关键入排：初诊 Ann Arbor I–II 期无巨块 cHL、基线 DLCO ≥60%、含中国中心。'
    },
    {
      nctId: 'NCT05128409',
      title: 'CD30 靶向 CAR-T 细胞治疗多线复发/难治霍奇金淋巴瘤（含 ASCT 后复发）I/II 期研究',
      fullTitle: 'Phase I/II Study of Autologous CD30-Directed CAR-T Cells in Patients With Relapsed or Refractory Hodgkin Lymphoma After ASCT and PD-1 Failure',
      conditions: ['Relapsed Hodgkin Lymphoma', 'CD30 Positive Lymphoma'],
      studyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      hasChinaSite: true,
      isHodgkinSpecific: true,
      phase: 'Phase 1/2',
      purpose: '评估靶向 CD30 的自体嵌合抗原受体 T 细胞（CD30 CAR-T）在经 ASCT 及 PD-1 抑制剂治疗后仍进展的复发难治 cHL 中的安全性与缓解持续时间。',
      route: '单次静脉回输 CD30 CAR-T 细胞（预处理清淋方案为氟达拉滨 + 环磷酰胺）',
      regimenAndKeyCriteria: '方案：FC 清淋 + CD30 CAR-T；关键入排：CD30 阳性复发/难治 cHL、既往接受过 ≥2 线系统治疗或 ASCT 后复发、器官功能储备达标。'
    },
    {
      nctId: 'NCT04425733',
      title: '结节性淋巴细胞为主型霍奇金淋巴瘤（NLPHL）利妥昔单抗联合温和化疗长期随访登记研究',
      fullTitle: 'Observational Registry of Rituximab-Based Therapy and Long-Term Outcomes in Nodular Lymphocyte-Predominant Hodgkin Lymphoma (NLPHL)',
      conditions: ['Nodular Lymphocyte-Predominant Hodgkin Lymphoma', 'NLPHL'],
      studyType: 'OBSERVATIONAL',
      overallStatus: 'RECRUITING',
      hasChinaSite: false,
      isHodgkinSpecific: true,
      phase: 'Observational',
      purpose: '收集 CD20 强阳性的结节性淋巴细胞为主型霍奇金淋巴瘤（NLPHL）患者在真实世界中的长期无进展生存与转归特征。',
      route: '观察性随访登记（不干预实际临床处方，仅定期收集影像与血象）',
      regimenAndKeyCriteria: '方案：真实世界观察随访；关键入排：病理确诊 NLPHL（CD20+、CD30-）、不限初诊或随访期。'
    },
    {
      nctId: 'NCT09999001',
      title: '健康成人受试者 EBV 预防性 mRNA 疫苗免疫原性与安全性 I 期试验（红线排除示例）',
      fullTitle: 'Phase 1 Safety and Immunogenicity Study of a Prophylactic EBV mRNA Vaccine in Healthy Adult Volunteers',
      conditions: ['Healthy Volunteers', 'EBV Prophylactic Immunization'],
      studyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      hasChinaSite: false,
      isHodgkinSpecific: false,
      phase: 'Phase 1',
      purpose: '在健康成人志愿者中评估 EBV 预防性疫苗的抗体滴度与局部不良反应，不针对已确诊淋巴瘤患者。',
      route: '上臂三角肌肌内注射（第 0、28 天各 1 剂）',
      regimenAndKeyCriteria: '受试人群：18–45 岁健康志愿者（Healthy Volunteers）；本工作台按红线规则直接判「硬性条件不满足」（pct: 0）。'
    }
  ]

  var profiles = [
    {
      id: 'A',
      name: '沈念安',
      ageYears: 28,
      tag: 'cHL 结节硬化型 · Ann Arbor II期A组 · ABVD 第 2 周期第 1 天',
      isDemo: true,
      anchorDate: '2026-11-10',
      anchorLabel: 'ABVD 第2周期给药日',
      headline: '2026-10-18 右锁骨上淋巴结活检确诊经典型霍奇金淋巴瘤（结节硬化型，CD30+/CD15+），病历原话记录 Ann Arbor II 期 A 组（纵隔非巨块）；目前完成 ABVD 第 1 周期并进入第 2 周期，拟第 2 周期后复查中期 PET-CT（iPET2）。',
      actionPlan: '【医生医嘱原话】按 ABVD 方案每 14 天给药 1 次（共 2 周期 4 次后行 iPET2 评估 Deauville 评分）；每次化疗前查血常规（ANC/HB），若体温 ≥38.0℃ 或出现持续干咳气促即刻联系血液科门诊；已完成冻精生育力保存。',
      pathology: {
        specimenDate: '2026-10-18',
        biopsySite: '右锁骨上淋巴结完整切除活检',
        histologyText: '淋巴结结构破坏，见胶原纤维束分隔成结节，结节内散在典型双核/多核 Reed-Sternberg（R-S）细胞及陷窝细胞，背景见小淋巴细胞及嗜酸性粒细胞。',
        hlSubtype: 'chl_ns',
        hlSubtypeLabel: '经典型 · 结节硬化型（NSCHL）',
        ihcCd30Status: 'positive',
        ihcCd15Status: 'positive',
        ihcPax5Cd20Text: 'PAX5 弱阳性，CD20 阴性，MUM1 阳性，Ki-67 约 70%（R-S 细胞）',
        eberIshStatus: 'negative',
        bulkyMediastinalText: '非巨块型（纵隔最大径 4.2 cm，胸廓横径比 < 0.33）',
        documentedAnnArborText: 'Ann Arbor II 期 A 组（右颈部 + 前上纵隔两区受累，无 B 症状）',
        documentedBSymptomText: 'A 组（无不明原因发热、无夜间盗汗、近 6 个月体重稳定）',
        ipsDocumentedText: null,
        pathologyOrg: '北京某三甲医院病理科',
        reportRef: 'HL-PATH-20261018'
      },
      petAssessments: [
        {
          id: 'pet-a1',
          scannedOn: '2026-10-22',
          petTimepoint: 'baseline_pet',
          targetLesionSite: '右锁骨上窝及前上纵隔多发融合淋巴结',
          suvmax: 14.8,
          mediastinalSuvmax: 2.1,
          liverSuvmax: 2.9,
          deauvilleScore: 5,
          luganoTextVerbatim: '基线 18F-FDG PET-CT：右颈部及前上纵隔淋巴结高代谢灶，最大 SUVmax 14.8，明显高于肝脏血池（2.9），符合淋巴瘤基线受累表现。',
          scanOrg: '北京某三甲医院核医学科',
          note: '基线评估，拟 ABVD 第 2 周期后复查 iPET2'
        }
      ],
      treatments: [
        {
          id: 'tr-a1',
          courseKind: 'abvd',
          title: 'ABVD 第1–2周期',
          regimenText: 'ABVD（多柔比星 + 博来霉素 + 长春花碱 + 达卡巴嗪），每 14 天 1 次（D1/D15）',
          startDate: '2026-10-27',
          endDate: null,
          totalDoseGy: null,
          fractions: null,
          cycleCount: 2,
          stemCellNote: null,
          statusText: '进行中（第 2 周期 D1）',
          org: '北京某三甲医院血液科',
          note: '第 1 周期耐受尚可，轻度恶心已用止吐药控制；第 2 周期后复查 iPET2'
        }
      ],
      labs: [
        { id: 'la-1', metricKey: 'ESR', date: '2026-10-20', carePhase: '初诊基线', value: 44, unit: 'mm/h', refLow: 0, refHigh: 20, method: '魏氏法', org: '北京某三甲医院检验科', reportId: 'LAB-A01', private: false, note: '基线轻度升高' },
        { id: 'la-2', metricKey: 'ESR', date: '2026-11-10', carePhase: '一线ABVD期', value: 26, unit: 'mm/h', refLow: 0, refHigh: 20, method: '魏氏法', org: '北京某三甲医院检验科', reportId: 'LAB-A02', private: false, note: '第2周期前复查较基线下降' },
        { id: 'la-3', metricKey: 'ESR', date: '2026-11-22', carePhase: '一线ABVD期', value: 18, unit: 'mm/h', refLow: 0, refHigh: 20, method: '魏氏法', org: '北京某三甲医院检验科', reportId: 'LAB-A03', private: false, note: '回落至参考区间内' },

        { id: 'la-4', metricKey: 'LDH', date: '2026-10-20', carePhase: '初诊基线', value: 268, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '北京某三甲医院检验科', reportId: 'LAB-A01', private: false, note: '基线略高于上限' },
        { id: 'la-5', metricKey: 'LDH', date: '2026-11-10', carePhase: '一线ABVD期', value: 215, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '北京某三甲医院检验科', reportId: 'LAB-A02', private: false, note: '恢复正常范围' },
        { id: 'la-6', metricKey: 'LDH', date: '2026-11-22', carePhase: '一线ABVD期', value: 196, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '北京某三甲医院检验科', reportId: 'LAB-A03', private: false, note: '稳定正常' },

        { id: 'la-7', metricKey: 'SUV_MAX', date: '2026-10-22', carePhase: '初诊基线', value: 14.8, unit: 'SUV', refLow: null, refHigh: null, method: '18F-FDG PET-CT', org: '北京某三甲医院核医学科', reportId: 'PET-A01', private: false, note: '基线纵隔/颈部最高 SUVmax' },
        { id: 'la-8', metricKey: 'DEAU_SCORE', date: '2026-10-22', carePhase: '初诊基线', value: 5, unit: '分', refLow: 1, refHigh: 3, method: '18F-FDG PET-CT', org: '北京某三甲医院核医学科', reportId: 'PET-A01', private: false, note: '基线病灶摄取明显高于肝血池' },

        { id: 'la-9', metricKey: 'ANC', date: '2026-10-20', carePhase: '初诊基线', value: 4.15, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A01', private: false, note: '基线正常' },
        { id: 'la-10', metricKey: 'ANC', date: '2026-11-08', carePhase: '一线ABVD期', value: 1.42, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A02', private: false, note: '第1周期后轻度减低，无发热' },
        { id: 'la-11', metricKey: 'ANC', date: '2026-11-22', carePhase: '一线ABVD期', value: 2.35, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A03', private: false, note: '升白后回升至正常' },

        { id: 'la-12', metricKey: 'HB', date: '2026-10-20', carePhase: '初诊基线', value: 132, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A01', private: false, note: '' },
        { id: 'la-13', metricKey: 'HB', date: '2026-11-10', carePhase: '一线ABVD期', value: 121, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A02', private: false, note: '轻度下降' },
        { id: 'la-14', metricKey: 'HB', date: '2026-11-22', carePhase: '一线ABVD期', value: 124, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '北京某三甲医院检验科', reportId: 'LAB-A03', private: false, note: '平稳' },

        { id: 'la-15', metricKey: 'DLCO_PCT', date: '2026-10-23', carePhase: '初诊基线', value: 94, unit: '%', refLow: 80, refHigh: 120, method: '一氧化碳单次呼吸法', org: '北京某三甲医院肺功能室', reportId: 'PFT-A01', private: false, note: '用药前基线肺弥散功能正常' },
        { id: 'la-16', metricKey: 'DLCO_PCT', date: '2026-11-20', carePhase: '一线ABVD期', value: 89, unit: '%', refLow: 80, refHigh: 120, method: '一氧化碳单次呼吸法', org: '北京某三甲医院肺功能室', reportId: 'PFT-A02', private: false, note: '较基线微降 5%，无咳嗽气促' },

        { id: 'la-17', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2026-10-27', carePhase: '一线ABVD期', value: 1, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '第1周期后轻度乏力' },
        { id: 'la-18', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2026-11-12', carePhase: '一线ABVD期', value: 2, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '第2周期给药后2天乏力加重，无发热盗汗' },
        { id: 'la-19', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2026-11-22', carePhase: '一线ABVD期', value: 1, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '逐渐恢复' }
      ],
      bSymptomLogs: [
        { id: 'bs-a1', loggedOn: '2026-10-27', feverOver38: 0, nightSweats: 0, weightKg: 68.5, pruritusFlag: 0, alcoholPainFlag: 0, fatigueLevel: 1, note: '无发热盗汗，偶有轻度乏力', private: false },
        { id: 'bs-a2', loggedOn: '2026-11-12', feverOver38: 0, nightSweats: 0, weightKg: 68.0, pruritusFlag: 0, alcoholPainFlag: 0, fatigueLevel: 2, note: '化疗后第 3 天食欲略减，体重稳定', private: false }
      ],
      pulmonaryCardiacLogs: [
        { id: 'pc-a1', assessedOn: '2026-10-23', dlcoPct: 94, fvcPct: 98, lvefPct: 65, respiratorySymptom: '无明显咳嗽气促', bleomycinStatus: '继续按原计划', org: '北京某三甲医院肺功能室', note: 'ABVD 用药前基线心肺功能正常', private: false },
        { id: 'pc-a2', assessedOn: '2026-11-20', dlcoPct: 89, fvcPct: 96, lvefPct: 64, respiratorySymptom: '无明显咳嗽气促', bleomycinStatus: '继续按原计划', org: '北京某三甲医院肺功能室', note: '第 2 周期中期监测 DLCO 89%', private: false }
      ],
      fertilityThyroidLogs: [
        { id: 'ft-a1', loggedOn: '2026-10-21', fertilityMeasure: 'ABVD 化疗前已于生殖医学中心完成精子库冷冻保存（3 管）', tshMiuL: 2.15, ft4PmolL: 15.8, rtNeckMediastinal: 0, thyroidMedText: '无', org: '北京某三甲医院生殖中心', note: '基线甲状腺功能正常', private: false }
      ],
      infectionMarrowLogs: [
        { id: 'im-a1', loggedOn: '2026-11-08', ancVal: 1.42, hbVal: 121, pltVal: 198, tempMaxC: 36.7, gcsfGiven: 1, prophylaxisNote: '按医嘱予短效重组人粒细胞集落刺激因子（rhG-CSF）支持', emergencyFlag: 0, note: '体温正常，无口腔溃疡', private: false },
        { id: 'im-a2', loggedOn: '2026-11-22', ancVal: 2.35, hbVal: 124, pltVal: 214, tempMaxC: 36.5, gcsfGiven: 0, prophylaxisNote: '血象回升，按期推进第 2 周期', emergencyFlag: 0, note: '', private: false }
      ],
      meds: [
        { id: 'med-a1', name: 'ABVD 联合化疗方案', schedule: '每 14 天静脉给药 1 次（第 1、15 天），计划第 2 周期后行 iPET2 评估', since: '2026-10-27', note: '关注中性粒细胞与博来霉素肺弥散功能', private: false },
        { id: 'med-a2', name: '帕洛诺司琼 + 阿瑞匹坦（止吐预处理）', schedule: '化疗当日按医嘱静脉/口服止吐预防', since: '2026-10-27', note: '', private: false }
      ],
      visitPrep: [
        { id: 'vp-a1', itemKind: 'question', content: '第 2 周期后复查 iPET2 的具体预约时间与停用升白针间隔要求是什么？', sourceRef: 'iPET2 节点准备', selectedForExport: true, addedOn: '2026-11-20', answered: false, private: false },
        { id: 'vp-a2', itemKind: 'question', content: '若 iPET2 达到 Deauville 1–3 分，后续第 3–4 周期是否可以按指南评估减停博来霉素（改为 AVD）？', sourceRef: 'DLCO% 监测与 RATHL 降阶路径', selectedForExport: true, addedOn: '2026-11-22', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel-a1', kind: 'feel', notedOn: '2026-11-15', topic: 'iPET2 等待焦虑与工作请假', body: '私密心事：担心化疗后影响生育和工作，每次等待血常规和 iPET2 预约都很紧张，暂时不想让公司同事知道具体诊断。', author: '本人', private: true }
      ],
      reports: [
        { id: 'rep-a1', title: '右锁骨上淋巴结病理与免疫组化报告', kind: '病理与免疫组化', reportedOn: '2026-10-18', sourceState: '原件已登记', keyFinding: '经典型霍奇金淋巴瘤（结节硬化型），CD30+，CD15+，PAX5弱+，CD20-，EBER-。', fullText: '送检右锁骨上淋巴结见典型 Reed-Sternberg 细胞，胶原纤维分隔，免疫组化 CD30(+)、CD15(+)、PAX5(弱+)、CD20(-)、EBER(-)，符合经典型霍奇金淋巴瘤（结节硬化型）。', private: false },
        { id: 'rep-a2', title: '基线全身 18F-FDG PET-CT 报告', kind: 'PET-CT报告', reportedOn: '2026-10-22', sourceState: '原件已登记', keyFinding: '右颈部及前上纵隔多发高代谢淋巴结（SUVmax 14.8），余未见异常高代谢灶，符合 Ann Arbor II 期。', fullText: '右锁骨上窝、右颈部 IV 区及前上纵隔见多发肿大淋巴结，最大径约 4.2 cm，SUVmax 14.8（纵隔血池 2.1，肝血池 2.9），Deauville 5 分。', private: false }
      ],
      docs: [
        { id: 'doc-a1', name: '2026-10-18_右锁骨上淋巴结病理报告.pdf', docType: '病理报告', docDate: '2026-10-18', state: '已核对', private: false },
        { id: 'doc-a2', name: '2026-10-22_基线PET-CT报告.pdf', docType: '影像报告', docDate: '2026-10-22', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h-a1', name: '北京某三甲医院', dept: '血液内科 · 淋巴瘤专科', contact: '门诊楼 4 层血液科随访窗口', ver: 1 }
      ],
      savedTrials: ['NCT04685616']
    },
    {
      id: 'B',
      name: '林泽宇',
      ageYears: 34,
      tag: '复发 cHL · Lugano 代谢缓解随访 · ASCT 后第 14 个月',
      isDemo: true,
      anchorDate: '2025-09-12',
      anchorLabel: '自体干细胞回输日（ASCT D0）',
      headline: '既往一线 ABVD 4 周期后 10 个月纵隔复发；经替雷利珠单抗（PD-1）联合 ICE 挽救治疗达完全代谢缓解（Deauville 2 分），于 2025-09-12 完成自体造血干细胞移植（ASCT）及纵隔 ISRT 30 Gy；现移植后第 14 个月长期随访，TSH 轻度升高予优甲乐替代并监测心肺功能。',
      actionPlan: '【医生医嘱原话】ASCT 后第 2 年每 3–6 个月复查血常规、ESR、LDH、TSH/FT4 及心超；因既往接受过纵隔 ISRT 30 Gy 及博来霉素，每年复查肺功能（DLCO%）与甲状腺超声；继续优甲乐 50 μg qd 口服。',
      pathology: {
        specimenDate: '2025-04-10',
        biopsySite: '前纵隔 CT 引导下穿刺复查活检（复发确认）',
        histologyText: '纤维组织背景中见 R-S 样大细胞，CD30 强阳性、CD15 阳性、PAX5 弱阳性，证实经典型霍奇金淋巴瘤复发。',
        hlSubtype: 'chl_ns',
        hlSubtypeLabel: '经典型 · 结节硬化型（复发后移植随访）',
        ihcCd30Status: 'positive',
        ihcCd15Status: 'positive',
        ihcPax5Cd20Text: 'PAX5 弱阳性，CD20 阴性，PD-L1（22C3）高表达',
        eberIshStatus: 'negative',
        bulkyMediastinalText: '初诊纵隔曾伴肿块，复发时最大径 3.6 cm，ISRT 后纤维化残余',
        documentedAnnArborText: '复发期 Ann Arbor IIE 期（纵隔局部复发，ASCT 后达完全代谢缓解）',
        documentedBSymptomText: '复发期曾伴夜间盗汗，挽救治疗后完全消退',
        ipsDocumentedText: null,
        pathologyOrg: '上海某三甲医院病理科',
        reportRef: 'HL-PATH-20250410'
      },
      petAssessments: [
        {
          id: 'pet-b1',
          scannedOn: '2025-04-06',
          petTimepoint: 'relapse_pet',
          targetLesionSite: '前纵隔残余病灶区',
          suvmax: 11.4,
          mediastinalSuvmax: 2.0,
          liverSuvmax: 2.8,
          deauvilleScore: 5,
          luganoTextVerbatim: '复发基线 PET-CT：前纵隔结节 FDG 摄取增高（SUVmax 11.4），高于肝血池，提示局部复发。',
          scanOrg: '上海某三甲医院核医学科',
          note: '复发挽救前基线'
        },
        {
          id: 'pet-b2',
          scannedOn: '2025-07-18',
          petTimepoint: 'ipet2',
          targetLesionSite: '前纵隔原病灶区',
          suvmax: 1.9,
          mediastinalSuvmax: 2.0,
          liverSuvmax: 2.7,
          deauvilleScore: 2,
          luganoTextVerbatim: 'PD-1+ICE 挽救 3 周期后 PET-CT：纵隔原高代谢灶摄取明显减低至纵隔血池水平（SUVmax 1.9），Deauville 2 分，病历原话记录完全代谢缓解（CMR）。',
          scanOrg: '上海某三甲医院核医学科',
          note: '移植前达 CMR，顺利进入 ASCT'
        },
        {
          id: 'pet-b3',
          scannedOn: '2026-09-18',
          petTimepoint: 'followup_pet',
          targetLesionSite: '前纵隔',
          suvmax: 1.5,
          mediastinalSuvmax: 2.1,
          liverSuvmax: 2.8,
          deauvilleScore: 1,
          luganoTextVerbatim: 'ASCT 后 1 年随访 PET-CT：纵隔未见异常高代谢活性（SUVmax 1.5），Deauville 1 分，持续代谢缓解。',
          scanOrg: '上海某三甲医院核医学科',
          note: '移植后 1 年复查'
        }
      ],
      treatments: [
        {
          id: 'tr-b1',
          courseKind: 'pd1_salvage',
          title: 'PD-1 + ICE 挽救',
          regimenText: '替雷利珠单抗 200 mg + ICE 方案（异环磷酰胺 + 卡铂 + 依托泊苷）× 3 周期',
          startDate: '2025-04-20',
          endDate: '2025-07-05',
          totalDoseGy: null,
          fractions: null,
          cycleCount: 3,
          stemCellNote: null,
          statusText: '已完成（达 Deauville 2 分）',
          org: '上海某三甲医院血液科',
          note: '桥接自体干细胞动员采集成功'
        },
        {
          id: 'tr-b2',
          courseKind: 'asct',
          title: 'BEAM + ASCT 移植',
          regimenText: 'BEAM 预处理（卡莫司汀 + 依托泊苷 + 阿糖胞苷 + 美法仑）联合自体造血干细胞回输',
          startDate: '2025-09-04',
          endDate: '2025-09-28',
          totalDoseGy: null,
          fractions: null,
          cycleCount: 1,
          stemCellNote: '2025-09-12 回输 CD34+ 细胞 4.6 ×10⁶/kg，D+11 中性粒细胞植活',
          statusText: '已完成（植活稳定）',
          org: '上海某三甲医院移植病房',
          note: ''
        },
        {
          id: 'tr-b3',
          courseKind: 'isrt',
          title: '纵隔受累野放疗 ISRT',
          regimenText: '前纵隔巩固性受累野调强放疗（ISRT 30 Gy / 15 Fx）',
          startDate: '2025-11-10',
          endDate: '2025-12-01',
          totalDoseGy: 30,
          fractions: 15,
          cycleCount: null,
          stemCellNote: null,
          statusText: '已完成',
          org: '上海某三甲医院放疗科',
          note: '放疗后注意随访甲状腺与肺弥散功能'
        }
      ],
      labs: [
        { id: 'lb-1', metricKey: 'ESR', date: '2025-04-12', carePhase: '挽救PD-1免疫期', value: 58, unit: 'mm/h', refLow: 0, refHigh: 15, method: '魏氏法', org: '上海某三甲医院检验科', reportId: 'LAB-B01', private: false, note: '复发期明显升高' },
        { id: 'lb-2', metricKey: 'ESR', date: '2025-07-20', carePhase: '挽救PD-1免疫期', value: 22, unit: 'mm/h', refLow: 0, refHigh: 15, method: '魏氏法', org: '上海某三甲医院检验科', reportId: 'LAB-B02', private: false, note: '挽救后显著回落' },
        { id: 'lb-3', metricKey: 'ESR', date: '2026-09-18', carePhase: '长期随访期', value: 11, unit: 'mm/h', refLow: 0, refHigh: 15, method: '魏氏法', org: '上海某三甲医院检验科', reportId: 'LAB-B03', private: false, note: '正常范围' },
        { id: 'lb-4', metricKey: 'ESR', date: '2026-11-18', carePhase: '长期随访期', value: 9, unit: 'mm/h', refLow: 0, refHigh: 15, method: '魏氏法', org: '上海某三甲医院检验科', reportId: 'LAB-B04', private: false, note: '持续稳定' },

        { id: 'lb-5', metricKey: 'LDH', date: '2025-04-12', carePhase: '挽救PD-1免疫期', value: 312, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '上海某三甲医院检验科', reportId: 'LAB-B01', private: false, note: '复发期升高' },
        { id: 'lb-6', metricKey: 'LDH', date: '2025-07-20', carePhase: '挽救PD-1免疫期', value: 198, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '上海某三甲医院检验科', reportId: 'LAB-B02', private: false, note: '恢复正常' },
        { id: 'lb-7', metricKey: 'LDH', date: '2026-11-18', carePhase: '长期随访期', value: 174, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '上海某三甲医院检验科', reportId: 'LAB-B04', private: false, note: '正常' },

        { id: 'lb-8', metricKey: 'SUV_MAX', date: '2025-04-06', carePhase: '挽救PD-1免疫期', value: 11.4, unit: 'SUV', refLow: null, refHigh: null, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B01', private: false, note: '复发基线' },
        { id: 'lb-9', metricKey: 'SUV_MAX', date: '2025-07-18', carePhase: '挽救PD-1免疫期', value: 1.9, unit: 'SUV', refLow: null, refHigh: null, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B02', private: false, note: '移植前 CMR' },
        { id: 'lb-10', metricKey: 'SUV_MAX', date: '2026-09-18', carePhase: '长期随访期', value: 1.5, unit: 'SUV', refLow: null, refHigh: null, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B03', private: false, note: '移植后 1 年随访' },

        { id: 'lb-11', metricKey: 'DEAU_SCORE', date: '2025-04-06', carePhase: '挽救PD-1免疫期', value: 5, unit: '分', refLow: 1, refHigh: 3, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B01', private: false, note: '复发基线' },
        { id: 'lb-12', metricKey: 'DEAU_SCORE', date: '2025-07-18', carePhase: '挽救PD-1免疫期', value: 2, unit: '分', refLow: 1, refHigh: 3, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B02', private: false, note: '移植前 CMR' },
        { id: 'lb-13', metricKey: 'DEAU_SCORE', date: '2026-09-18', carePhase: '长期随访期', value: 1, unit: '分', refLow: 1, refHigh: 3, method: '18F-FDG PET-CT', org: '上海某三甲医院核医学科', reportId: 'PET-B03', private: false, note: '无异常摄取' },

        { id: 'lb-14', metricKey: 'ANC', date: '2025-09-23', carePhase: 'ASCT移植期', value: 1.25, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B02', private: false, note: 'ASCT D+11 植活' },
        { id: 'lb-15', metricKey: 'ANC', date: '2026-09-18', carePhase: '长期随访期', value: 3.18, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B03', private: false, note: '恢复正常' },
        { id: 'lb-16', metricKey: 'ANC', date: '2026-11-18', carePhase: '长期随访期', value: 3.42, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B04', private: false, note: '稳定' },

        { id: 'lb-17', metricKey: 'HB', date: '2025-09-23', carePhase: 'ASCT移植期', value: 92, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B02', private: false, note: '移植后恢复期' },
        { id: 'lb-18', metricKey: 'HB', date: '2026-09-18', carePhase: '长期随访期', value: 138, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B03', private: false, note: '恢复正常' },
        { id: 'lb-19', metricKey: 'HB', date: '2026-11-18', carePhase: '长期随访期', value: 141, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '上海某三甲医院检验科', reportId: 'LAB-B04', private: false, note: '稳定' },

        { id: 'lb-20', metricKey: 'DLCO_PCT', date: '2025-08-25', carePhase: 'ASCT移植期', value: 82, unit: '%', refLow: 80, refHigh: 120, method: '一氧化碳单次呼吸法', org: '上海某三甲医院肺功能室', reportId: 'PFT-B01', private: false, note: 'ASCT 移植前评估' },
        { id: 'lb-21', metricKey: 'DLCO_PCT', date: '2026-09-20', carePhase: '长期随访期', value: 79, unit: '%', refLow: 80, refHigh: 120, method: '一氧化碳单次呼吸法', org: '上海某三甲医院肺功能室', reportId: 'PFT-B02', private: false, note: '纵隔放疗后轻度边缘值，日常爬楼无气促' },

        { id: 'lb-22', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2025-04-12', carePhase: '挽救PD-1免疫期', value: 3, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '复发期伴夜间盗汗与明显乏力' },
        { id: 'lb-23', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2026-09-18', carePhase: '长期随访期', value: 1, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '体能基本恢复' },
        { id: 'lb-24', metricKey: 'HL_B_SYMPTOM_FATIGUE', date: '2026-11-18', carePhase: '长期随访期', value: 0, unit: '级', refLow: 0, refHigh: 1, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '日常工作正常，无 B 症状' }
      ],
      bSymptomLogs: [
        { id: 'bs-b1', loggedOn: '2026-11-18', feverOver38: 0, nightSweats: 0, weightKg: 71.2, pruritusFlag: 0, alcoholPainFlag: 0, fatigueLevel: 0, note: 'ASCT 后第 14 个月，体重稳定，无盗汗发热', private: false }
      ],
      pulmonaryCardiacLogs: [
        { id: 'pc-b1', assessedOn: '2026-09-20', dlcoPct: 79, fvcPct: 91, lvefPct: 62, respiratorySymptom: '剧烈运动偶有轻度气短，日常爬三层楼无碍', bleomycinStatus: '医生评估已减停博来霉素（既往一线用过）', org: '上海某三甲医院肺功能室', note: '继续年度肺功能与心超随访', private: false }
      ],
      fertilityThyroidLogs: [
        { id: 'ft-b1', loggedOn: '2026-09-20', fertilityMeasure: '既往治疗前已完成生育力咨询并冻精保存', tshMiuL: 6.45, ft4PmolL: 12.1, rtNeckMediastinal: 1, thyroidMedText: '左甲状腺素钠片（优甲乐）50 μg qd 晨起空腹口服', org: '上海某三甲医院内分泌科', note: '纵隔放疗后亚临床甲减，定期复查 TSH/FT4', private: false },
        { id: 'ft-b2', loggedOn: '2026-11-18', fertilityMeasure: '已冻精保存', tshMiuL: 3.12, ft4PmolL: 14.9, rtNeckMediastinal: 1, thyroidMedText: '左甲状腺素钠片（优甲乐）50 μg qd', org: '上海某三甲医院内分泌科', note: 'TSH 回落至参考范围', private: false }
      ],
      infectionMarrowLogs: [
        { id: 'im-b1', loggedOn: '2026-11-18', ancVal: 3.42, hbVal: 141, pltVal: 192, tempMaxC: 36.6, gcsfGiven: 0, prophylaxisNote: '移植后 1 年已完成重组带状疱疹疫苗与流感灭活疫苗补种（遵移植科医嘱）', emergencyFlag: 0, note: '血象完全恢复', private: false }
      ],
      meds: [
        { id: 'med-b1', name: '左甲状腺素钠片（优甲乐）', schedule: '50 μg 每日 1 次，早餐前 30–60 分钟温水送服', since: '2026-09-25', note: '纵隔放疗后甲状腺替代治疗', private: false }
      ],
      visitPrep: [
        { id: 'vp-b1', itemKind: 'question', content: 'ASCT 满 14 个月后，下一阶段复查周期是否可由每 3 个月调整为每 6 个月？', sourceRef: '长期随访节点', selectedForExport: true, addedOn: '2026-11-18', answered: false, private: false },
        { id: 'vp-b2', itemKind: 'question', content: 'DLCO% 为 79% 且既往接受过纵隔 ISRT 30 Gy，是否需要加做高分辨胸部 CT 或心超随访？', sourceRef: 'DLCO% 79% 与放疗史', selectedForExport: true, addedOn: '2026-11-19', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel-b1', kind: 'feel', notedOn: '2026-11-18', topic: '移植后复发恐惧与婚恋沟通', body: '私密心事：虽然移植后一年多 PET-CT 一直很好，但每次复查前还是会害怕再次复发，也不确定何时向新认识的朋友坦白病史。', author: '本人', private: true }
      ],
      reports: [
        { id: 'rep-b1', title: 'ASCT 移植后 1 年全身 PET-CT 复查报告', kind: 'PET-CT报告', reportedOn: '2026-09-18', sourceState: '原件已登记', keyFinding: '纵隔未见异常 FDG 浓聚（SUVmax 1.5），Deauville 1 分，持续完全代谢缓解。', fullText: 'ASCT 及纵隔 ISRT 治疗后 1 年复查，原纵隔受累区呈纤维化改变，未见异常高代谢活性，Deauville 1 分。', private: false }
      ],
      docs: [
        { id: 'doc-b1', name: '2025-09-28_ASCT出院小结.pdf', docType: '出院小结', docDate: '2025-09-28', state: '已核对', private: false },
        { id: 'doc-b2', name: '2026-09-18_移植后1年PET-CT.pdf', docType: '影像报告', docDate: '2026-09-18', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h-b1', name: '上海某三甲医院', dept: '血液内科 · 淋巴瘤与造血干细胞移植中心', contact: '住院部 B 栋移植随访门诊', ver: 1 }
      ],
      savedTrials: ['NCT05841225', 'NCT05128409']
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SNAPSHOT_META: TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
