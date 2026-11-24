/* 36 号 · 疾病概要（霍奇金淋巴瘤 Hodgkin Lymphoma · 小霍宝 HodgPal · NCCN #12）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '霍奇金淋巴瘤（Hodgkin Lymphoma · ICD-10: C81）',
  brand: '小霍宝 HodgPal',
  updated: '2026-11-24',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: '霍奇金淋巴瘤（HL）是一类起源于生发中心或生发中心后 B 细胞的淋巴系统恶性肿瘤，病理上以存在特征性 Reed-Sternberg（R-S）细胞或 LP 细胞为标志，分为经典型霍奇金淋巴瘤（cHL，约占 95%）和结节性淋巴细胞为主型霍奇金淋巴瘤（NLPHL，约占 5%）。',
      points: [
        '病理与免疫表型：cHL 常见结节硬化型（NSCHL）、混合细胞型（MCCHL）、富于淋巴细胞型（LRCHL）与淋巴细胞消减型（LDCHL），典型免疫组化表现为 CD30+、CD15+/-、PAX5 弱阳性而 CD20 多阴性；NLPHL 则呈 CD20 强阳性、CD30-/CD15-。',
        '分期与 B 症状：临床通常采用 Lugano 修订的 Ann Arbor 分期（I–IV 期），并记录有无 B 症状（不明原因发热 ≥38.0℃、浸透睡衣的夜间盗汗、6 个月内体重下降 >10%）及纵隔巨块。本工作台仅原话照录医生病历分期，绝不系统推算。',
        'iPET2 与 Deauville 5 分法：中期 18F-FDG PET-CT（常在第 2 周期化疗后，iPET2）采用 Deauville 5 分法评估代谢摄取变化（1–5 分），用于主诊医生制定升阶或降阶治疗决策。'
      ],
      sources: [
        {
          org: 'NCCN Clinical Practice Guidelines in Oncology',
          doc: 'Hodgkin Lymphoma (NCCN #12)',
          version: '公开指南条目',
          original: false,
          secondaryUrl: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1439',
          note: '官方入口（需注册访问原件）'
        },
        {
          org: 'National Cancer Institute (NCI PDQ)',
          doc: 'Adult Hodgkin Lymphoma Treatment (PDQ) — Patient Version',
          version: '2025–2026',
          original: false,
          secondaryUrl: 'https://www.cancer.gov/types/lymphoma/patient/adult-hodgkin-treatment-pdq',
          note: '公开科普与临床分型参考'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南整理客观字段结构，明确标注来源与原件取得状态，所有数值解读与治疗决策均归主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['NCCN', 'Hodgkin Lymphoma Guidelines (#12)', '公开条目', { url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1439', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 临床版需在官网注册登录后阅读，本台未随包分发原件' }, '对齐 cHL/NLPHL 分型、ABVD/A+AVD/PD-1/ISRT/ASCT 路径与随访重点'],
          ['Lugano / ICML', 'Lugano Classification & Deauville 5-Point Scale', '国际共识', { nolink: true, text: '公开文献口径已核', note: '对齐 Ann Arbor 分期原话与 Deauville 1–5 分客观记录口径' }, '明确 PET-CT SUVmax 与 Deauville 评分字段，仅照录医生原话'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '中性粒细胞减少（ANC）、贫血（HB）、肺弥散功能减低（DLCO%）与乏力对照'],
          ['ClinicalTrials.gov', 'API v2 离线快照', '2026-11-24', { url: 'https://clinicaltrials.gov/search?cond=Hodgkin%20Lymphoma', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台仅保存离线快照供粗筛对账' }, '展示研究三要素与粗筛符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'NCCN',
          doc: 'Hodgkin Lymphoma Guidelines (#12)',
          version: '官方入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1439',
          note: 'NCCN 官网目录入口（需注册）'
        },
        {
          org: 'NCI CTCAE',
          doc: 'CTCAE v5.0 Quick Reference',
          version: 'v5.0',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          note: '公开 PDF 原件'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 治疗版图与核心监测维度',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://www.cancer.gov/types/lymphoma/hp/adult-hodgkin-treatment-pdq',
        rationale: '严格按照 NCI PDQ 与 NCCN 霍奇金淋巴瘤指南的初诊一线、复发挽救与长期随访顺序呈现，不作个体排序推荐。'
      },
      intro: '霍奇金淋巴瘤的现代治疗已形成以 PET-CT 引导的个体化分层策略，同时高度重视博来霉素肺毒性、蒽环类心脏毒性、生育力保护及远期甲状腺/第二肿瘤随访。',
      points: [
        '初诊一线方案：早期（I–II 期）常用 ABVD 联合或不联合受累野放疗（ISRT 20–30 Gy）；进展期（III–IV 期）常用 A+AVD（维布妥昔单抗+AVD）、ABVD 或升级 BEACOPP 方案，部分新近临床研究亦将 PD-1 免疫检查点抑制剂（Nivolumab+AVD）纳入一线探索。',
        '复发难治（R/R cHL）挽救路径：常用 PD-1 单抗（纳武利尤单抗/帕博利珠单抗/替雷利珠单抗等）或联合挽救化疗（如 ICE/DHAP/GDP）达代谢缓解后，评估自体造血干细胞移植（ASCT）巩固；移植后或再次复发者可评估维布妥昔单抗（BV）维持或临床试验。',
        '4 组 8 项核心监测：炎症与负荷（ESR、LDH）、PET 代谢（SUVmax、Deauville 评分）、血象（ANC、HB）及毒性与症状（肺弥散 DLCO%、B 症状乏力离散自评），帮助患者系统梳理复诊事实。',
        '以上仅为公开指南中的常见治疗路径与监测框架，不代表任何一项适合你；具体治疗方案与用药调整需要问你的医生。'
      ],
      sources: [
        {
          org: 'National Cancer Institute (NCI PDQ)',
          doc: 'Adult Hodgkin Lymphoma Treatment (PDQ) — Health Professional Version',
          version: '2025–2026',
          original: false,
          url: 'https://www.cancer.gov/types/lymphoma/hp/adult-hodgkin-treatment-pdq',
          secondaryUrl: 'https://www.cancer.gov/types/lymphoma/hp/adult-hodgkin-treatment-pdq',
          note: '一线 ABVD/A+AVD、挽救治疗与 ASCT 循证摘要'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 临床研究趋势与远期生存者照护',
      intro: '近年霍奇金淋巴瘤临床研究聚焦“去博来霉素/减低放疗剂量”以减少远期心肺毒性，以及将 PD-1 单抗、CD30 靶向药物（BV）和新型双抗/CAR-T 前移或用于复发挽救。',
      points: [
        '一线免疫联合（如 SWOG S1826 等研究方向）：PD-1 抑制剂联合 AVD 方案在晚期 cHL 中正成为重要研究与临床进展方向，旨在提升无进展生存并降低博来霉素相关肺损伤。',
        '远期生存者长期随访：对于接受过颈部/纵隔放疗或高剂量化疗的长期缓解患者，需长期关注甲状腺功能（TSH/FT4）、心肺功能（LVEF/DLCO%）与生育力管理。',
        '本台临床试验检索采用「研究目的 / 给药方式 / 用药方案与关键入排」三要素展示，并严格执行健康人群/预防性疫苗红线排除（直接判定「硬性条件不满足」pct: 0）。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'Hodgkin Lymphoma Interventional Studies Snapshot',
          version: 'API v2',
          entry: true,
          url: 'https://clinicaltrials.gov/search?cond=Hodgkin%20Lymphoma',
          note: '公开试验检索入口，具体入组资格以研究中心现场核实为准'
        }
      ]
    }
  ]
};
