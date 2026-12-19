// 求是天枢 · PraxisForge — 6 大交互式方法论仿真模型 POE 先验门禁与反事实协议
// 严格对齐 CONTRACTS.md 第 3 节 LAB_PROTOCOLS 契约

export const LAB_PROTOCOLS = {
  contradiction_phase: {
    id: 'contradiction_phase',
    title: '矛盾主次转化与条件相图',
    subtitle: '内因张力、外部条件与主导力投入如何触发主次易位与质变临界',
    mode: 'phase-diagram',
    poe: {
      prompt: '在复杂系统中，当次要矛盾的潜在内因张力持续累积，但主导方仍只按旧阶段“静态经验”配置资源时，最先发生的变化是什么？',
      options: [
        { id: 'a', label: '原主要矛盾自动永远占据支配地位，系统保持永恒稳态' },
        { id: 'b', label: '随着关键外部条件越过临界阈值，主次矛盾位势发生交叉易位，静态应对迅速失效' },
        { id: 'c', label: '外因无需任何内因基础即可瞬间单独决定系统质变' }
      ],
      correctId: 'b',
      explanation: '依据《矛盾论》，事物发展的根本根据在内因，但主次矛盾的转化离不开特定条件。一旦条件跨过相变临界点，旧平衡必然破裂，固守旧阶段判断的“静态观”会立刻错判主攻方向。'
    },
    counterfactual: {
      label: '开启反事实：教条主义静态观',
      desc: '强行锁死旧阶段的主次矛盾权重，无视外部条件与内因张力的实时跃迁。',
      effectSummary: '决策光标与真实主矛盾位势严重错位，错失转化窗口并导致次要隐患失控放大。'
    }
  },

  practice_spiral: {
    id: 'practice_spiral',
    title: '实践—认识—再实践螺旋收敛模型',
    subtitle: '调研深度、反馈频次与反思抽象率如何驱动认知误差收敛至客观规律靶心',
    mode: 'spiral-convergence',
    poe: {
      prompt: '若一个团队逻辑推演能力极强，但将“一线实践反馈频次”降为零（闭门造车），其认知轨迹在相空间中会呈现何种形态？',
      options: [
        { id: 'a', label: '凭借纯逻辑推导依然能够快速直线收敛到客观规律靶心' },
        { id: 'b', label: '被锁死在主观预设的偏见环上原地空转，认知误差无法收敛甚至发散' },
        { id: 'c', label: '第一次推理就一次性穷尽全部绝对真理，不再需要再实践' }
      ],
      correctId: 'b',
      explanation: '依据《实践论》，从感性到理性的第一次飞跃必须接受“第二次飞跃（回到实践检验）”的反馈校准。没有实践反馈闭环的纯推演只会在自洽的偏见轨道上循环，无法逼近真实规律。'
    },
    counterfactual: {
      label: '开启反事实：本本主义零调研',
      desc: '切断一线实践反馈通道，仅靠书本条文与主观假设进行自循环推演。',
      effectSummary: '轨迹被死锁在远离靶心的主观偏见环上永不收敛，误差读数持续停留在高位。'
    }
  },

  protracted_war: {
    id: 'protracted_war',
    title: '持久战三阶段力量消长推演',
    subtitle: '战略防御 → 战略相持 → 战略反攻的非线性力量逆转曲线',
    mode: 'three-stage-dynamics',
    poe: {
      prompt: '在初始战力明显处于劣势（敌强我弱）时，为什么单凭开战初期的静态装备与兵力对比做线性外推，必然推导出错误的“亡国论”结论？',
      options: [
        { id: 'a', label: '因为强敌的消耗成本随战线拉长递增，而弱势方通过民众动员与游击牵制能在相持期改变力量消长斜率' },
        { id: 'b', label: '因为初始强弱对比毫无意义，弱者无需任何努力只要等待时间流逝就会自动获胜' },
        { id: 'c', label: '因为只要在一场局部战役中拼光主力就能实现“速胜”' }
      ],
      correctId: 'a',
      explanation: '《论持久战》指出中日存在四对互相交织的动态矛盾。线性外推只看初始强弱一点，忽略了战线拉长带来的边际消耗、敌后游击牵制与全民族动员所激发的非线性逆转斜率。'
    },
    counterfactual: {
      label: '开启反事实：亡国论/速胜论线性外推',
      desc: '关闭游击牵制与民众动员的非线性增益，改用单一维度的初始强弱静态线性外推。',
      effectSummary: '力量曲线失去相持拐点与反攻交叉点，暴露片面静止思维为何必然误判长期博弈。'
    }
  },

  united_front: {
    id: 'united_front',
    title: '统一战线与力量格局平衡推演',
    subtitle: '进步势力、中间势力与顽固势力的三方动态博弈及“又联合又斗争”合力计算',
    mode: 'triadic-balance',
    poe: {
      prompt: '当进步力量采取“关门主义/一切斗争”策略、拒绝兼顾摇摆中间势力的合理关切时，全局力量格局会发生什么连锁反应？',
      options: [
        { id: 'a', label: '中间势力因畏惧而自动全部转化为坚定进步力量' },
        { id: 'b', label: '中间势力大规模流失甚至倒向对立面，进步核心陷入自我孤立、总合力急剧萎缩' },
        { id: 'c', label: '顽固势力会因为我方立场纯洁而自动瓦解' }
      ],
      correctId: 'b',
      explanation: '《中国社会各阶级的分析》与统一战线策略深刻揭示：中间阶层体量庞大且具两面性。唯有坚持“发展进步势力、争取中间势力、孤立顽固势力”并做到有理有利有节，才能形成压倒性合力。'
    },
    counterfactual: {
      label: '开启反事实：关门主义“一切斗争”',
      desc: '取消利益兼顾与统战弹性，对中间势力采取排斥打击的“左”倾关门政策。',
      effectSummary: '中间阵营迅速瓦解外流，孤立度飙升，统一战线总合力跌破安全阈值。'
    }
  },

  investigation_sparrow: {
    id: 'investigation_sparrow',
    title: '调查研究“解剖麻雀”信息熵收敛模型',
    subtitle: '走马观花大样本浅访 vs 典型解剖深度核验的隐情揭示率与置信区间演进',
    mode: 'entropy-convergence',
    poe: {
      prompt: '在时间与经费有限时，为什么“分层选取 3 个典型样本做全链条深度解剖”往往比“走马观花泛访 100 个点听口头汇报”获得更低的信息熵与更高决策准确度？',
      options: [
        { id: 'a', label: '因为浅层走马观花只能采集修饰过的表象与套话，而典型解剖配合账目核验能穿透信息噪音直达结构因果' },
        { id: 'b', label: '因为样本数量越少越好，甚至随便找一个特例就完全代表全体' },
        { id: 'c', label: '因为深度调研不需要任何定量数据，只需听个人直觉' }
      ],
      correctId: 'a',
      explanation: '《反对本本主义》与《寻乌调查》《兴国调查》表明：复杂社会系统的隐情隐藏在利益链与账目细节里。深度解剖分层选出的真实典型，能迅速剥离官样文章噪音，使决策置信区间大幅收窄。'
    },
    counterfactual: {
      label: '开启反事实：先入为主“带答案下乡”',
      desc: '调研者预设结论并只采信符合偏见的迎合汇报，屏蔽一线异见与硬账目校验。',
      effectSummary: '确认偏误持续放大，表面置信度虚高，真实隐情揭示率跌至谷底导致决策失真。'
    }
  },

  ten_relations_pareto: {
    id: 'ten_relations_pareto',
    title: '《论十大关系》多目标动态权衡模型',
    subtitle: '重工业与农轻、沿海与内地、中央与地方、三方利益的多维耦合帕累托前沿',
    mode: 'pareto-radar',
    poe: {
      prompt: '在多子系统强耦合的大国建设或复杂组织中，如果把单一目标（如重工业积累或中央集权度）推向 100% 极端，系统整体长期发展活力指数会如何变化？',
      options: [
        { id: 'a', label: '单极投入越高，全局长期发展活力指数线性单调上升' },
        { id: 'b', label: '先出现短期局部冲高，随即因抽干配套生态与窒息基层积极性触发资源瓶颈，全局活力大幅衰减' },
        { id: 'c', label: '各子系统彼此完全独立，单极拉满不会对其他维度产生任何负外部性' }
      ],
      correctId: 'b',
      explanation: '《论十大关系》揭示了复杂系统的协同约束原理：重工业依赖农轻造血，内地发展依赖沿海托举，中央权威依赖地方积极性。只有落在动态权衡的帕累托前沿附近，才能“调动一切积极因素”。'
    },
    counterfactual: {
      label: '开启反事实：单极冒进失衡',
      desc: '强行抽干农业轻工业与地方自主权，将全部资源单极押注单一指标。',
      effectSummary: '系统雷达发生严重畸变，生态瓶颈与激励枯竭迅速拉低全局发展活力指数。'
    }
  }
};

export const TOPIC_LAB_PRESETS = {
  'mx-oppose-bookism': { labId: 'investigation_sparrow', presetLabel: '寻乌调查与反本本主义核验' },
  'mx-practice': { labId: 'practice_spiral', presetLabel: '感性—理性—再实践双飞跃螺旋' },
  'mx-contradiction': { labId: 'contradiction_phase', presetLabel: '主次矛盾位势转化相图' },
  'mx-correct-ideas': { labId: 'practice_spiral', presetLabel: '物质变精神与多次反复收敛' },
  'mx-classes-analysis': { labId: 'united_front', presetLabel: '中国社会五大阶层利益格局' },
  'mx-hunan-peasant': { labId: 'investigation_sparrow', presetLabel: '湘中五县三十二天一线实证' },
  'mx-xunwu-survey': { labId: 'investigation_sparrow', presetLabel: '寻乌百余商号与兴国八户解剖' },
  'mx-rural-prefaces': { labId: 'investigation_sparrow', presetLabel: '甘当小学生破除信息势差' },
  'mx-single-spark': { labId: 'contradiction_phase', presetLabel: '低潮表象与结构裂痕相变' },
  'mx-war-strategy': { labId: 'protracted_war', presetLabel: '积极防御与诱敌深入局部优势' },
  'mx-protracted-war': { labId: 'protracted_war', presetLabel: '抗战三阶段力量逆转曲线' },
  'mx-ten-principles': { labId: 'protracted_war', presetLabel: '战略反攻与单点绝对优势配置' },
  'mx-gutian': { labId: 'practice_spiral', presetLabel: '思想纠偏与组织反馈闭环' },
  'mx-reform-study': { labId: 'practice_spiral', presetLabel: '有的放矢与实事求是学风收敛' },
  'mx-rectify-style': { labId: 'investigation_sparrow', presetLabel: '破除党八股与实情穿透' },
  'mx-serve-people': { labId: 'united_front', presetLabel: '公共价值凝聚与开放纳谏合力' },
  'mx-new-democracy': { labId: 'united_front', presetLabel: '新民主主义多阶层联合同盟' },
  'mx-coalition-gov': { labId: 'united_front', presetLabel: '争取中间力量与和平建国合力' },
  'mx-foolish-old-man': { labId: 'united_front', presetLabel: '先锋示范唤醒亿万民众杠杆' },
  'mx-peoples-dictatorship': { labId: 'united_front', presetLabel: '三大法宝与人民政权结构均衡' },
  'mx-yanan-talks': { labId: 'practice_spiral', presetLabel: '生活源泉与普及提高双轮螺旋' },
  'mx-work-methods': { labId: 'ten_relations_pareto', presetLabel: '“弹钢琴”十指节奏多目标协调' },
  'mx-ten-relationships': { labId: 'ten_relations_pareto', presetLabel: '十大关系大国治理帕累托前沿' },
  'mx-internal-contradictions': { labId: 'contradiction_phase', presetLabel: '两类不同性质矛盾识别与防激化' }
};
