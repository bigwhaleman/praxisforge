// 求是天枢 · PraxisForge — 自选练习与案例对照 120 题库（V2.4 三分法元数据增强版）
// 结构：72 道经典文本辨析 MCQ（24篇 × 3题） + 48 道第一性原理方法论案例（16 contradiction_diag + 16 practice_audit + 16 historical_transfer）
// 三分法元数据：mode ('fact_check' | 'tradeoff' | 'editorial') · excludedIdx (底线排除项索引) · optionNotes (条件代价/排除依据/编者解读)
// 统计：fact_check 63 题 | tradeoff 14 题 | editorial 43 题（合计 120 题，零孤儿题、零断链）

export const DOJO_QUESTIONS = [
  // =========================================================================
  // 第一部分：72 道《毛选》经典文本与批注互文辨析 MCQ（24 篇 × 3 题）
  // =========================================================================
  {
    id: 'q-mcq-bookism-1',
    topicId: 'mx-oppose-bookism',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 1,
    prompt: '毛泽东在1930年撰写的《反对本本主义》中，将调查研究与解决问题的关系比喻为？',
    options: [
      '调查像“排兵布阵”，解决问题像“冲锋陷阵”',
      '调查像“十月怀胎”，解决问题像“一朝分娩”',
      '调查像“广撒渔网”，解决问题像“坐等收网”',
      '调查像“画龙描鳞”，解决问题像“最后点睛”'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东用“调查就像‘十月怀胎’，解决问题就像‘一朝分娩’”形象说明：调查本身就是孕育正确方案、解决问题的核心过程，绝非决策之外的可选点缀。',
    sourceRef: '《反对本本主义》（1930年5月），《毛泽东选集》第一卷'
  },
  {
    id: 'q-mcq-bookism-2',
    topicId: 'mx-oppose-bookism',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '关于《反对本本主义》对待马克思主义经典“本本”的态度，下列表述最准确的是？',
    options: [
      '彻底否定书本知识，认为只要有基层经验就不必再读理论著作',
      '认为书本条文与现实永远对立，只能二选一',
      '强调马克思主义的“本本”是要学习的，但必须同中国实际情况相结合',
      '主张先背熟全部经典条文，等将来条件成熟再做实地调查'
    ],
    answer: 2,
    excludedIdx: [0, 1, 3],
    optionNotes: [
      '底线排除：曲解原文立场——《反对本本主义》明确肯定“马克思主义的‘本本’是要学习的”，反对的是脱离实际的迷信，而非否定理论学习。',
      '底线排除：把理论与现实设为绝对二元对立，违背“理论与实际相结合”的辩证原则。',
      '编者解读：准确把握了学习经典理论与结合中国具体实际之间的统一关系。',
      '底线排除：先背条文再做调查颠倒了实践与认识的先后次序，仍属“唯书”倾向。'
    ],
    explanation: '文章明确指出“我们需要‘本本’，但是一定要纠正脱离实际情况的本本主义”，反对的是迷信和机械照搬，而非反对理论学习本身。',
    sourceRef: '《反对本本主义》，《毛泽东选集》第一卷第111-112页'
  },
  {
    id: 'q-mcq-bookism-3',
    topicId: 'mx-oppose-bookism',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '《反对本本主义》最后专节论述“调查的技术”，其中最核心的调研组织方式是？',
    options: [
      '仅凭阅读下级呈报的文字总结和统计汇总表作出判断',
      '派秘书匿名暗访并由他人代为整理口头传闻',
      '开讨论式调查会，决策者亲自出马、自带提纲、自己做记录并深入核实细节',
      '只向当地最高行政长官个别谈话，避免接触普通商民与农民'
    ],
    answer: 2,
    excludedIdx: [],
    explanation: '“调查的技术”七条原则明确倡导开调查会作讨论式调查、自己做记录、深入剖析各阶层生活与经济细节，以防二手传话失真。',
    sourceRef: '《反对本本主义》第七节“调查的技术”'
  },
  {
    id: 'q-mcq-practice-1',
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 1,
    prompt: '《实践论》指出，从感性认识跃升为理性认识必须经过的“十六字”思维加工工序是？',
    options: [
      '先入为主、以点带面、删繁就简、速战速决',
      '去粗取精、去伪存真、由此及彼、由表及里',
      '博闻强记、融会贯通、温故知新、举一反三',
      '实事求是、统筹兼顾、惩前毖后、治病救人'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东在《实践论》中提出，要将丰富的感觉材料加以“去粗取精、去伪存真、由此及彼、由表及里”的改造制作工夫，才能造成概念和理论的系统。',
    sourceRef: '《实践论》（1937年7月），《毛泽东选集》第一卷第291页'
  },
  {
    id: 'q-mcq-practice-2',
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '《实践论》认为“一切真知都是从直接经验发源的”，但同时又如何看待人类知识库中占绝大多数的“间接经验”？',
    options: [
      '间接经验都是不可靠的，凡事必须亲自重新试验一遍才能采信',
      '间接经验在我为间接经验、在古人外人仍为直接经验，只要经过科学实践检验就应善于吸收并在自身实践中再验证',
      '间接经验比直接经验更高级，可以完全取代当代实地实践',
      '只有自然科学存在间接经验，社会治理领域不存在任何可借鉴的间接经验'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：凡事重做一遍既违背《实践论》原文，也忽视人类知识积累的社会分工事实。',
      '编者解读：完整呈现直接经验与间接经验的转化关系——前人真知源于前人实践，吸收时须把握前提并在新实践中检验。',
      '底线排除：将间接经验凌驾于当代实践之上，易滑向脱离当下约束的教条主义。',
      '底线排除：否认社会治理领域存在可批判借鉴的历史与跨界经验，不符合史实与认识论。'
    ],
    explanation: '《实践论》辩证统一了直接经验与间接经验：人不可能事事直接经验，古人外人经实践证实的知识是人类共同财富，但吸收时须把握其前提并在新实践中检验。',
    sourceRef: '《实践论》，《毛泽东选集》第一卷第288页'
  },
  {
    id: 'q-mcq-practice-3',
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 3,
    prompt: '从《实践论》剖析“左”右倾机会主义的认识论根源来看，“思想超越客观过程的一定发展阶段，把幻想看作真理，勉强把将来才有的可能放到现在来做”属于？',
    options: [
      '右倾保守主义与顽固派的特征',
      '“左”倾冒险主义与空谈主义的认识论特征',
      '实事求是的超前战略预见',
      '注重群众路线的正常试错'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '《实践论》精准区分了两种主观与客观相分裂：思想落后于客观实际导致右倾顽固，思想超越客观发展阶段则导致“左”倾冒险。',
    sourceRef: '《实践论》，《毛泽东选集》第一卷第295页'
  },
  {
    id: 'q-mcq-contradiction-1',
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '在《矛盾论》中，毛泽东用“鸡蛋因得适当的温度而变化为鸡子，但温度不能使石头变为鸡子”这一著名比喻论证了什么哲学原理？',
    options: [
      '外因是事物变化的根本根据，内因只起辅助作用',
      '内因是变化的根据，外因是变化的条件，外因通过内因而起作用',
      '事物变化完全由偶然外部条件随机触发',
      '不同事物的内部规律可以无条件相互替换'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '鸡蛋与石头内部根据不同，即便给予同样温度（外因），结果截然不同。该比喻透彻揭示了内因根据与外因条件的辩证关系。',
    sourceRef: '《矛盾论》（1937年8月），《毛泽东选集》第一卷第302页'
  },
  {
    id: 'q-mcq-contradiction-2',
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '《矛盾论》被称为“关于事物矛盾的问题的精髓”，不懂得它就等于抛弃了辩证法的核心命题是？',
    options: [
      '单纯强调矛盾的普遍性，用统一公式解决一切问题',
      '矛盾的共性和个性、绝对和相对的道理',
      '只要有斗争就不必考虑矛盾双方的同一性',
      '事物一旦确定主要矛盾后在全过程内永不改变'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东明确指出：“这一共性个性、绝对相对的道理，是关于事物矛盾的问题的精髓，不懂得它，就等于抛弃了辩证法。”共性寓于个性之中，要求具体问题具体分析。',
    sourceRef: '《矛盾论》，《毛泽东选集》第一卷第320页'
  },
  {
    id: 'q-mcq-contradiction-3',
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 3,
    prompt: '延安时期毛泽东写作《实践论》《矛盾论》之前，密集写下一万二千余字批注并直接作为“两论”思想母胎的苏联哲学教科书是？',
    options: [
      '泡尔生《伦理学原理》',
      '西洛可夫、爱森堡等《辩证法唯物论教程》',
      '苏联科学院《政治经济学教科书》',
      '克劳塞维茨《战争论》'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '1936年底至1937年春，毛泽东在延安逐章批注西洛可夫等著《辩证法唯物论教程》逾一万二千字，并结合中国革命经验实现了哲学创造性跃升，直接孕育了“两论”。',
    sourceRef: '《毛泽东哲学批注集》（中央文献出版社1988年版）'
  },
  {
    id: 'q-mcq-correct-1',
    topicId: 'mx-correct-ideas',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '《人的正确思想是从哪里来的？》一文指出，人的正确思想只能从社会实践中来，具体概括为哪三项社会实践？',
    options: [
      '读书背诵、闭门冥想、名家讲学',
      '生产斗争、阶级斗争和科学实验',
      '文学创作、史籍考据、道德修身',
      '外交谈判、金融投机、军事演习'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '文章开篇点明：“人的正确思想，只能从社会实践中来，只能从社会的生产斗争、阶级斗争和科学实验这三项实践中来。”',
    sourceRef: '《人的正确思想是从哪里来的？》（1963年5月），《毛泽东文集》第八卷'
  },
  {
    id: 'q-mcq-correct-2',
    topicId: 'mx-correct-ideas',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 2,
    prompt: '在《人的正确思想是从哪里来的？》概括的“两个飞跃”中，由精神变物质（即从理性认识到实践）之所以更重要，是因为？',
    options: [
      '第一次飞跃完全不需要客观材料',
      '只有通过第二次飞跃放回社会实践，才能检验第一次飞跃得出的思想理论究竟是正确还是错误，并实现改造世界的目的',
      '第二次飞跃一定能一次成功，不再需要反复',
      '第二次飞跃可以脱离一切理论指导盲目行动'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '第一阶段得到的思想、理论、计划是否正确，在头脑中尚未被证明；只有放到社会实践中看是否达到预期目的，才能检验真伪并继续修正。',
    sourceRef: '《人的正确思想是从哪里来的？》，《毛泽东文集》第八卷第321页'
  },
  {
    id: 'q-mcq-correct-3',
    topicId: 'mx-correct-ideas',
    pillarId: 'pillar-philosophy',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '该短文指出，社会实践中的失败有时并非因为客观条件绝对不可克服，而常常是因为什么？',
    options: [
      '客观规律本身反复无常、毫无确定性',
      '先进阶级的思想在初次实践中尚未完全符合客观外界规律，须经多次反复方能修正达至成功',
      '行动者读的古书数量不够多',
      '实践本身无法检验任何认识的对错'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：将实践受挫归咎于“客观规律毫无确定性”，滑向不可知论，违背唯物论前提。',
      '编者解读：概括了认识需经“实践—认识—再实践”多次反复才能逼近客观规律的反馈机制（注：原文亦指出社会斗争中暂时失败有时源于力量对比）。',
      '底线排除：把实践成败归结为读古书数量，属书斋式错归因。',
      '底线排除：否认实践对认识的检验功能，直接与全文核心论断相悖。'
    ],
    explanation: '文章以辩证视角看待失败：一个正确认识往往需要由物质到精神、由精神到物质的多次反复才能完成，失败是逼近客观规律的反馈信号。',
    sourceRef: '《人的正确思想是从哪里来的？》，《毛泽东文集》第八卷第321-322页'
  },
  {
    id: 'q-mcq-classes-1',
    topicId: 'mx-classes-analysis',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 1,
    prompt: '《毛泽东选集》开卷第一篇《中国社会各阶级的分析》开宗明义提出“革命的首要问题”是？',
    options: [
      '如何迅速筹集现代化重武器装备',
      '谁是我们的敌人？谁是我们的朋友？',
      '是否应当立刻全面取消工商业',
      '如何模仿西方议会选举制度'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '全篇首句即振聋发聩地指出：“谁是我们的敌人？谁是我们的朋友？这个问题是革命的首要问题。”确立了战略格局分析的第一原则。',
    sourceRef: '《中国社会各阶级的分析》（1925年12月），《毛泽东选集》第一卷第3页'
  },
  {
    id: 'q-mcq-classes-2',
    topicId: 'mx-classes-analysis',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '毛泽东在分析中产阶级（主要指民族资产阶级）时，敏锐指出其对待中国革命的根本特征是？',
    options: [
      '始终坚定彻底支持无产阶级革命，毫无动摇',
      '完全等同于买办地主，绝无任何合作可能',
      '具有矛盾的两面性：受外资压迫时需要革命，见工农力量壮大又心生疑惧',
      '完全不关心政治与经济利益，永远保持绝对中立'
    ],
    answer: 2,
    excludedIdx: [],
    explanation: '毛泽东准确剖析民族资产阶级“举起你的左手打倒帝国主义，举起你的右手打倒共产党”的矛盾态度，为后来制定“又联合又斗争”的统一战线策略奠定基础。',
    sourceRef: '《中国社会各阶级的分析》，《毛泽东选集》第一卷第4-5页'
  },
  {
    id: 'q-mcq-classes-3',
    topicId: 'mx-classes-analysis',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '毛泽东在1925年写作此文时，针对党内当时存在的两种错误倾向（陈独秀右倾与张国焘“左”倾）共同忽视的最广大同盟军是？',
    options: [
      '海外华侨资本家',
      '广大的农民群众（半自耕农、贫农与雇农）',
      '旧军阀体系内的中小官僚',
      '洋行买办群体'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '陈独秀只重国民党而轻农民，张国焘只重工人而轻农民；毛泽东通过精细经济分层证明占人口绝大多数的广大农民是无产阶级最可靠、最广大的同盟军。',
    sourceRef: '《中国社会各阶级的分析》题解与正文，《毛泽东选集》第一卷'
  },
  {
    id: 'q-mcq-hunan-1',
    topicId: 'mx-hunan-peasant',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '1927年初，毛泽东历时32天亲自徒步考察湖南湘潭、湘乡、衡山、醴陵、长沙五县后写就《湖南农民运动考察报告》，其直接回应的时代争论是？',
    options: [
      '抗战应当打持久战还是速胜战',
      '农运兴起究竟是“好得很”还是“糟得很”',
      '建国后应当优先发展重工业还是轻工业',
      '文艺作品应当侧重普及还是提高'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '面对当时各界乃至党内部分人对农民运动“过火”“糟得很”的指责，毛泽东用五县32天一手实地考察数据雄辩地作出“好得很”的实证回应。',
    sourceRef: '《湖南农民运动考察报告》（1927年3月），《毛泽东选集》第一卷第15-16页'
  },
  {
    id: 'q-mcq-hunan-2',
    topicId: 'mx-hunan-peasant',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '毛泽东在《湖南农民运动考察报告》中，精辟概括了束缚旧中国农民特别是农村妇女的“四条极大绳索”，它们是？',
    options: [
      '军权、财权、文权、商权',
      '政权、族权、神权、夫权',
      '地权、税权、法权、盐权',
      '官权、绅权、外权、兵权'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东指出旧中国男子通常受政权、族权、神权三种系统支配，女子还多受一种夫权支配，这四种权力代表全部封建宗法的思想和制度。',
    sourceRef: '《湖南农民运动考察报告》，《毛泽东选集》第一卷第31页'
  },
  {
    id: 'q-mcq-hunan-3',
    topicId: 'mx-hunan-peasant',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '报告中指出“辛亥革命没有这个变动，所以失败了”，这里的“这个变动”是指？',
    options: [
      '缺乏西方列强的军事贷款援助',
      '没有发动一个触动封建土地与宗法结构的伟大农村社会变动',
      '没有及时改用白话文出版报刊',
      '没有建立统一的海军舰队'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '辛亥革命虽推翻帝制名号，却未触动占中国人口绝大多数的农村封建经济与基层权力结构，因而很快陷入军阀混战。',
    sourceRef: '《湖南农民运动考察报告》，《毛泽东选集》第一卷第16页'
  },
  {
    id: 'q-mcq-xunwu-1',
    topicId: 'mx-xunwu-survey',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 1,
    prompt: '1930年毛泽东完成的《寻乌调查》长达八万余字，其最独特且后来直接纠正苏区过“左”政策的调研突破是？',
    options: [
      '只统计了大地主的宅院面积，未涉及任何商业信息',
      '全景盘点了全县131家商号、商品流通与手工业账目，首次弄清了县城工商业与中小商人的真实生存生态',
      '完全根据旧县志抄录了明清两代的户口数据',
      '仅访谈了三名县衙旧书吏便得出全县结论'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东后来回忆，寻乌调查使他第一次彻底弄懂了城市与县城商业结构，直接推动苏区制定了保护中小工商业、避免盲目打击商贩的正确经济政策。',
    sourceRef: '《寻乌调查》（1930年5月），《毛泽东农村调查文集》'
  },
  {
    id: 'q-mcq-xunwu-2',
    topicId: 'mx-xunwu-survey',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '《兴国调查》围绕八户贫农家庭展开详尽的收支、税赋、耕地与生活状况剖析，这种调研范式最精准的方法论概括是？',
    options: [
      '全域普查法',
      '“解剖麻雀”典型深度样本法',
      '盲目抽签随机法',
      '纯文献考据法'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：八户家庭属典型微观样本而非全域普查，概念与调研事实不符。',
      '编者解读：以“解剖麻雀”概括深度剖析少数代表性家庭、以小见大透视区域结构的方法论特征。',
      '底线排除：《兴国调查》系有针对性选取代表样本详查，并非盲目随机抽签。',
      '底线排除：调查依托与农民面对面逐项核账的一手田野记录，而非纯文献考据。'
    ],
    explanation: '通过对八户具有高度代表性的贫农家庭做细微到一斗米、一吊钱的微观“解剖麻雀”，就能清晰透视整个区域的土地与剥削结构。',
    sourceRef: '《兴国调查》前言（1931年1月），《毛泽东农村调查文集》'
  },
  {
    id: 'q-mcq-xunwu-3',
    topicId: 'mx-xunwu-survey',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '毛泽东在《兴国调查》前言中特别强调，决定实际政策的依据决不能是什么？',
    options: [
      '基层田野核验后的真实收支数据',
      '“坐在房子里面想象的东西，和看到的粗枝大叶的书面报告上写着的东西”',
      '与农民面对面讨论核实的土地分配细则',
      '兼顾定性访谈与定量统计的一手档案'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '《兴国调查》前言尖锐指出：坐在房子里的主观想象和粗枝大叶的书面汇报决不是具体情况，绝不能拿来拍板制定关系民生的实际政策。',
    sourceRef: '《兴国调查》前言，《毛泽东农村调查文集》'
  },
  {
    id: 'q-mcq-prefaces-1',
    topicId: 'mx-rural-prefaces',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 1,
    prompt: '毛泽东在1941年《〈农村调查〉的序言和跋》中指出，搞好社会调查研究最关键的前提态度是？',
    options: [
      '保持领导威严，让汇报者严格按预定口径发言',
      '眼睛向下、放下臭架子、甘当群众的小学生',
      '只看统计局汇总的数字，不与具体个人交谈',
      '先提出一套完美结论，再下乡寻找支持该结论的孤证'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东深刻指出：“没有满腔的热忱，没有眼睛向下的决心，没有求知的渴望，没有放下臭架子、甘当小学生的精神，是一定不能做，也一定做不好的。”',
    sourceRef: '《〈农村调查〉的序言和跋》（1941年3月），《毛泽东选集》第三卷第790页'
  },
  {
    id: 'q-mcq-prefaces-2',
    topicId: 'mx-rural-prefaces',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '在《〈农村调查〉的序言和跋》中，毛泽东严厉批评了哪种脱离实际的调研恶习？',
    options: [
      '提前拟定调研提纲并亲手记录',
      '“东张西望，道听途说”与“闭塞眼睛捉麻雀”',
      '先做群众的学生，再做群众的先生',
      '召开有经验的基层代表座谈会'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '文章形象批判了“闭塞眼睛捉麻雀”“瞎子摸鱼”以及下车伊始哇啦哇啦发议论的主观主义作风，倡导扎实可靠的调查会制度。',
    sourceRef: '《〈农村调查〉的序言和跋》，《毛泽东选集》第三卷第790-791页'
  },
  {
    id: 'q-mcq-prefaces-3',
    topicId: 'mx-rural-prefaces',
    pillarId: 'pillar-investigation',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '毛泽东在该文中提出“先做群众的学生，然后再做群众的先生”，其蕴含的认识论逻辑是？',
    options: [
      '领导者可以彻底放弃决策责任，完全由群众随机投票决定一切',
      '先通过虚心调查向实践与一线获取真实材料和规律（学），再将系统化、科学化的方案返还指导实践（教）',
      '只要资历浅就必须永远当学生，资历深就可以永远当先生',
      '读书学习只适用于学校，工作后不必再学习'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把“当学生”曲解为放弃判断与责任、交由随机投票，混淆了虚心调研与尾巴主义。',
      '编者解读：点明了先向一线采集实情、经理性提炼后再返还指导实践的双向认识闭环。',
      '底线排除：以资历深浅固化“学生/先生”身份，违背持续向变化着的实践学习的原则。',
      '底线排除：把学习局限于校园阶段，割裂了工作实践与终身认知更新的联系。'
    ],
    explanation: '这与群众路线“从群众中来，到群众中去”及《实践论》完全贯通：先向一线学习实情并加以理性提炼，才有资格指导工作。',
    sourceRef: '《〈农村调查〉的序言和跋》，《毛泽东选集》第三卷第790页'
  },
  {
    id: 'q-mcq-spark-1',
    topicId: 'mx-single-spark',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 1,
    prompt: '1930年1月毛泽东撰写《星星之火，可以燎原》，直接针对当时红四军内部分同志提出的哪一悲观疑问？',
    options: [
      '“抗日战争能否在三个月内速胜？”',
      '“红旗到底打得多久？”',
      '“建国后重工业与轻工业如何排序？”',
      '“延安文艺应当如何普及？”'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '当时革命处于低潮，红四军内有人怀疑农村根据地能否长期存在，提出“红旗到底打得多久”的疑问并倾向“流动游击”。毛泽东以此长信系统论证农村包围城市道路。',
    sourceRef: '《星星之火，可以燎原》（1930年1月），《毛泽东选集》第一卷第97-98页'
  },
  {
    id: 'q-mcq-spark-2',
    topicId: 'mx-single-spark',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '毛泽东在《星星之火，可以燎原》中批判了单纯流动游击的“流寇主义”，代之以何种巩固与扩张战略？',
    options: [
      '立即放弃农村，集中全部兵力孤军突袭上海、武汉等中心大城市',
      '有根据地、有计划地建设政权、深入土地革命、扩大人民武装，并采取“波浪式推进”政策',
      '彻底解散武装，等待统治集团内部自动和平移交政权',
      '只守住一座孤立山头永不向外拓展'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东提出“朱德毛泽东式、方志敏式之有根据地的，有计划地建设政权的，深入土地革命的，扩大人民武装的路线”，主张稳扎稳打的波浪式推进。',
    sourceRef: '《星星之火，可以燎原》，《毛泽东选集》第一卷第98-100页'
  },
  {
    id: 'q-mcq-spark-3',
    topicId: 'mx-single-spark',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 2,
    prompt: '本文提出一句极具穿透力的研判方法论：“我们看事情必须要看它的实质，而把它的现象只看作入门的向导。”在1930年的历史语境下，“实质”是指？',
    options: [
      '红军当下武器装备已经全面超过国民党军',
      '帝国主义争夺与国内各派军阀混战不断加深，导致旧统治体系存在无法弥合的结构裂痕，革命高潮必将到来',
      '所有中间阶层已经完全消失',
      '世界经济危机使中国农村自动实现工业化'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '表象是敌强我弱、红军孤悬山乡，但深层实质是军阀混战与民生凋敝造成旧政权统治缝隙不断扩大，为红色根据地提供了生长土壤。',
    sourceRef: '《星星之火，可以燎原》，《毛泽东选集》第一卷第99页'
  },
  {
    id: 'q-mcq-war-1',
    topicId: 'mx-war-strategy',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 1,
    prompt: '《中国革命战争的战略问题》提出了认识战争规律的“三层阶梯”，其逻辑顺序是由一般到特殊，依次为？',
    options: [
      '战术规律 → 兵器规律 → 后勤规律',
      '战争规律 → 革命战争规律 → 中国革命战争规律',
      '苏联战争规律 → 欧洲战争规律 → 中国古代兵法',
      '陆战规律 → 海战规律 → 空战规律'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东深刻指出：不能只懂一般战争规律或照搬苏联内战条令，必须层层下钻，把握半殖民地大国、强敌、弱小红军与土地革命交织下的中国革命战争特殊规律。',
    sourceRef: '《中国革命战争的战略问题》（1936年12月），《毛泽东选集》第一卷第171页'
  },
  {
    id: 'q-mcq-war-2',
    topicId: 'mx-war-strategy',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '在总结第五次反“围剿”失利的惨痛教训时，毛泽东严厉批判了“御敌于国门之外”“不打烂坛坛罐罐”的路线，因为它违背了弱势方作战的哪一根本原则？',
    options: [
      '阵地固守与全线平分兵力原则',
      '积极防御、诱敌深入、主动退让以在运动中创造局部绝对优势歼灭敌人的原则',
      '依靠重型火炮正面强攻坚固堡垒的原则',
      '尽量避免与敌军发生任何接触的消极避战原则'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '弱小红军若全线硬扛“御敌于国门之外”，必陷入消耗战绝境；唯有主动退却、诱敌深入根据地，调动敌人暴露弱点，才能集中兵力各个歼灭。',
    sourceRef: '《中国革命战争的战略问题》第五章，《毛泽东选集》第一卷第204-216页'
  },
  {
    id: 'q-mcq-war-3',
    topicId: 'mx-war-strategy',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '毛泽东在《中国革命战争的战略问题》中多次援引《资治通鉴》与《左传》里的中国古代以弱胜强战例，下列哪组战例是文中重点剖析的经典？',
    options: [
      '长勺之战、成皋之战、昆阳之战、官渡之战、赤壁之战、淝水之战',
      '特洛伊之战、坎尼会战、滑铁卢之战、凡尔登战役',
      '牧野之战、长平之战、垓下之战、崖山海战',
      '巨鹿之战、漠北之战、靖难之役、萨尔浒之战'
    ],
    answer: 0,
    excludedIdx: [],
    explanation: '毛泽东专门剖析了长勺、成皋、昆阳、官渡、赤壁、彝陵、淝水等中国古代以弱胜强名战，指出其共同规律在于弱者退让后发、乘强敌骄傲分散时集中主力击其要害。',
    sourceRef: '《中国革命战争的战略问题》，《毛泽东选集》第一卷第207-210页'
  },
  {
    id: 'q-mcq-protracted-1',
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 1,
    prompt: '《论持久战》科学预见抗日战争必将经历的三个战略阶段依次是？',
    options: [
      '战略退却 → 战略决战 → 战略休整',
      '战略防御 → 战略相持 → 战略反攻',
      '阵地消耗 → 城市暴动 → 和平谈判',
      '游击袭扰 → 全面投降 → 外援反攻'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东在1938年5月精准预言抗战将经过战略防御、战略相持、战略反攻三阶段，并指出战略相持阶段最漫长艰苦，也是力量对比发生根本逆转的枢纽。',
    sourceRef: '《论持久战》（1938年5月），《毛泽东选集》第二卷第463-471页'
  },
  {
    id: 'q-mcq-protracted-2',
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '《论持久战》剖析中日双方互相矛盾的四个基本特点，其中决定战争必须“持久”的是哪一对，而决定最后胜利必属中国的是哪三对？',
    options: [
      '敌小我大决定持久；敌强我弱、敌进步我退步、敌多助我寡助决定胜负',
      '敌强我弱决定战争不能速胜而必须持久；敌退步我进步、敌小我大、敌寡助我多助三对特点决定中国不会亡且最后必胜',
      '四对特点全部只说明日本必然迅速崩溃',
      '决定最后胜负的唯一变量是地形气候，与其他三对无关'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '唯独把握四对矛盾的完整矩阵，才能既不因“敌强我弱”滑向亡国论，也不因“敌小寡助”滑向速胜论。',
    sourceRef: '《论持久战》，《毛泽东选集》第二卷第447-450页'
  },
  {
    id: 'q-mcq-protracted-3',
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '在撰写《论持久战》同期，毛泽东系统研读并批判性吸收了哪位西方军事理论家的名言“战争是政治通过另一种手段的继续”？',
    options: [
      '马汉《海权论》',
      '克劳塞维茨《战争论》',
      '约米尼《战争艺术概论》',
      '杜黑《制空权》'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东在延安精读克劳塞维茨《战争论》，高度认同并深化其“战争是政治的继续”论断，进一步提出“政治是不流血的战争，战争是流血的政治”。',
    sourceRef: '《论持久战》“战争和政治”节，《毛泽东选集》第二卷第479-480页'
  },
  {
    id: 'q-mcq-tenp-1',
    topicId: 'mx-ten-principles',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '1947年《目前形势和我们的任务》提出的“十大军事原则”中，关于作战首要目标的经典表述是？',
    options: [
      '以抢占和死守中心大城市为首要目标',
      '以歼灭敌人有生力量为主要目标，不以保守或夺取城市和地方为主要目标',
      '以拼消耗、打长时间阵地拉锯战为主要目标',
      '以彻底避免野战机动、固守防御工事为主要目标'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '保守或夺取地方是歼灭敌人有生力量的结果；清晰锁定“歼灭有生力量”核心目标函数，才能防止为了虚荣领地分散主力。',
    sourceRef: '《目前形势和我们的任务》（1947年12月），《毛泽东选集》第四卷第1247页'
  },
  {
    id: 'q-mcq-tenp-2',
    topicId: 'mx-ten-principles',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 2,
    prompt: '十大军事原则中关于每战兵力投入比例与风控底线的要求是？',
    options: [
      '以一敌五、孤军深入，敢打无准备的冒险之仗',
      '每战集中绝对优势兵力（两倍至六倍于敌）四面包围力求全歼；不打无准备之仗，不打无把握之仗',
      '平均分配兵力到全部战线，每处保持一比一对峙',
      '先攻打敌军最坚固、兵力最集中的核心堡垒'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '十大军事原则把“先打分散孤立之敌、每战集中2至6倍绝对优势兵力、不打无准备无把握之仗”凝练为高度可执行的胜算铁律。',
    sourceRef: '《目前形势和我们的任务》，《毛泽东选集》第四卷第1247-1248页'
  },
  {
    id: 'q-mcq-tenp-3',
    topicId: 'mx-ten-principles',
    pillarId: 'pillar-strategy',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '在十大军事原则里，如何平衡“连续作战的韧性”与“部队长期战斗力维护”？',
    options: [
      '永远不停歇地强行军，绝不允许休整',
      '一方面发扬勇敢战斗、连续作战的作风，另一方面善于利用两个战役之间的间隙休息和整训部队，时间一般不要过长以防敌喘息',
      '每次小规模战斗后必须停止作战半年以上',
      '完全依靠后方补充新兵，不注重整训与从实战俘获中补给'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '第十条原则明确提出“善于利用两个战役之间的间隙，休息和整训部队”，体现了对战斗节奏张弛有度的精准把控。',
    sourceRef: '《目前形势和我们的任务》，《毛泽东选集》第四卷第1248页'
  },
  {
    id: 'q-mcq-gutian-1',
    topicId: 'mx-gutian',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '1929年古田会议决议（《关于纠正党内的错误思想》）着力纠正的第一种错误思想是？',
    options: [
      '单纯军事观点（认为军事和政治对立、军事好政治自然会好）',
      '过度重视经济核算观点',
      '过度依赖现代化装甲部队观点',
      '全盘西化文化观点'
    ],
    answer: 0,
    excludedIdx: [],
    explanation: '古田决议开篇即痛批“单纯军事观点”，明确红军是执行革命政治任务的武装集团，确立了“思想建党、政治建军”根本原则。',
    sourceRef: '《关于纠正党内的错误思想》（1929年12月），《毛泽东选集》第一卷第85-87页'
  },
  {
    id: 'q-mcq-gutian-2',
    topicId: 'mx-gutian',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '《关于纠正党内的错误思想》在分析“极端民主化”和“绝对平均主义”的根源时，采用的结构化诊断范式是？',
    options: [
      '直接宣布开除所有持不同意见的战士，不做任何说理分析',
      '逐一剖析“具体表现形态 → 社会与思想根源 → 制度与教育纠正办法”三层闭环',
      '认为这些错误思想无伤大雅，只需口头提醒不必建章立制',
      '把所有思想问题一律归结为个别干部的天生性格缺陷'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：古田决议反对简单惩办与清洗，主张从思想根源和制度设计上系统纠偏。',
      '编者解读：提炼了古田决议剖析各类错误思想时“现象—根源—制度与教育办法”的三段式写作结构。',
      '底线排除：仅靠口头提醒而不建制度，无法根除小生产散漫性带来的组织失序。',
      '底线排除：将社会历史与组织根源简化为个人性格缺陷，背离唯物史观分析框架。'
    ],
    explanation: '古田决议对八种错误思想均做到追根溯源（指出其农民小资产阶级散漫性等社会根源），并同步开出思想教育与组织制度双重药方。',
    sourceRef: '《关于纠正党内的错误思想》，《毛泽东选集》第一卷第88-93页'
  },
  {
    id: 'q-mcq-gutian-3',
    topicId: 'mx-gutian',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'socratic',
    difficulty: 2,
    prompt: '关于“党内批评”，古田会议决议提出的正确导向是？',
    options: [
      '专门紧盯个人生活琐事与细枝末节进行情绪化人身攻击',
      '严禁下级在任何场合对上级提出意见',
      '防止主观武断和庸俗化，使批评着眼于政治与组织大局，成为坚强组织、增强战斗力的武器',
      '只在私下背后议论，不在正式会议上公开讲出'
    ],
    answer: 2,
    excludedIdx: [0, 1, 3],
    optionNotes: [
      '底线排除：紧盯琐事与情绪化人身攻击正是古田决议明确批判的“批评庸俗化”。',
      '底线排除：禁止下级对上级提意见会堵塞组织纠错通道，违背党内民主原则。',
      '编者解读：抓住“说话要有证据、批评要注意政治大局”这一原则性批评导向。',
      '底线排除：背后议论而不当面坦诚交流，正是后来延安整风持续批判的自由主义积弊。'
    ],
    explanation: '决议指出“党内批评要防止主观武断和把批评庸俗化，说话要有证据，批评要注意政治”，避免把严肃批评变成破坏团结的小团体意气之争。',
    sourceRef: '《关于纠正党内的错误思想》，《毛泽东选集》第一卷第92页'
  },
  {
    id: 'q-mcq-reform-1',
    topicId: 'mx-reform-study',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '在1941年《改造我们的学习》中，毛泽东对源自《汉书》的古语“实事求是”作出经典科学定义，其中“是”的含义是？',
    options: [
      '领导者主观肯定的标准答案',
      '客观事物的内部联系，即规律性',
      '书本上印好的现成结论',
      '大多数人一时的情绪共识'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东精辟诠释：“‘实事’就是客观存在着的一切事物，‘是’就是客观事物的内部联系，即规律性，‘求’就是我们去研究。”',
    sourceRef: '《改造我们的学习》（1941年5月），《毛泽东选集》第三卷第801页'
  },
  {
    id: 'q-mcq-reform-2',
    topicId: 'mx-reform-study',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '毛泽东在《改造我们的学习》中用一副辛辣对联画像脱离实际的主观主义空谈者，这副对联是？',
    options: [
      '横眉冷对千夫指，俯首甘为孺子牛',
      '墙上芦苇，头重脚轻根底浅；山间竹笋，嘴尖皮厚腹中空',
      '风声雨声读书声声声入耳，家事国事天下事事事关心',
      '铁肩担道义，妙手著文章'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '该对联极为传神地讽刺了那些“无实事求是之意，有哗众取宠之心”、背诵词句头头是道却对中国现状与历史漆黑一团的教条主义者。',
    sourceRef: '《改造我们的学习》，《毛泽东选集》第三卷第800页'
  },
  {
    id: 'q-mcq-reform-3',
    topicId: 'mx-reform-study',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '为彻底改造脱离实际的学风，《改造我们的学习》提出的三大系统研究方向是？',
    options: [
      '研究古希腊修辞、研究欧美外交史、研究玄学逻辑',
      '研究现状（系统周密调查周围环境）、研究历史（不割断历史，尤重近百年中国史）、研究国际革命经验（以解决中国实际问题为中心）',
      '只研究理论书本、不研究中国历史、不研究国外经验',
      '只做局部技术操作、全面取消历史与理论学习'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '现状、历史与理论应用（“有的放矢”）三者贯通，构成了实事求是治学体系的完整三维坐标。',
    sourceRef: '《改造我们的学习》，《毛泽东选集》第三卷第801-803页'
  },
  {
    id: 'q-mcq-rectify-1',
    topicId: 'mx-rectify-style',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '1942年延安整风运动中，《整顿党的作风》与《反对党八股》确立的“整顿三风”核心对应关系是？',
    options: [
      '反对官僚主义整顿军风、反对平均主义整顿民风、反对自由主义整顿家风',
      '反对主观主义以整顿学风、反对宗派主义以整顿党风、反对党八股以整顿文风',
      '反对经验主义以整顿厂风、反对保守主义以整顿商风、反对浪漫主义以整顿诗风',
      '反对形式主义以整顿会风、反对利己主义以整顿医风、反对享乐主义以整顿教风'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '反对主观主义（学风）、宗派主义（党风）、党八股（文风）三位一体，抓住了思想根源、组织团结与表达传播三条主线。',
    sourceRef: '《整顿党的作风》（1942年2月），《毛泽东选集》第三卷第812页'
  },
  {
    id: 'q-mcq-rectify-2',
    topicId: 'mx-rectify-style',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'socratic',
    difficulty: 2,
    prompt: '在《整顿党的作风》中，为克服过去党内斗争“残酷斗争、无情打击”的过火教训，毛泽东提出的两条核心纠错宗旨是？',
    options: [
      '一团和气、绝不批评',
      '惩前毖后、治病救人',
      '宁枉勿纵、彻底清除',
      '私下妥协、讳疾忌医'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“惩前毖后，治病救人”既要求对以前错误毫不留情地科学剖析，又坚持“好像医生治病一样，完全是为了救人”，实现了弄清思想与团结同志的统一。',
    sourceRef: '《整顿党的作风》，《毛泽东选集》第三卷第827-828页'
  },
  {
    id: 'q-mcq-rectify-3',
    topicId: 'mx-rectify-style',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '《反对党八股》痛斥党八股“八大罪状”时，援引鲁迅哪句名言批判靠情绪化贴标签、唬人而不是靠摆事实讲道理的恶劣文风？',
    options: [
      '“其实地上本没有路，走的人多了，也便成了路”',
      '“辱骂和恐吓决不是战斗”',
      '“不在沉默中爆发，就在沉默中灭亡”',
      '“哀其不幸，怒其不争”'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东在剖析“装腔作势，借以吓人”罪状时专门引用鲁迅名言“辱骂和恐吓决不是战斗”，强调科学真理只能靠摆事实讲道理取胜。',
    sourceRef: '《反对党八股》（1942年2月），《毛泽东选集》第三卷第836页'
  },
  {
    id: 'q-mcq-serve-1',
    topicId: 'mx-serve-people',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '1944年9月毛泽东在《为人民服务》演讲中引用“人固有一死，或重于泰山，或轻于鸿毛”，这句名言出自我国哪位史学家？',
    options: [
      '班固',
      '司马迁',
      '司马光',
      '陈寿'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '该句出自西汉史学家司马迁《报任安书》，毛泽东借此阐明为人民利益而死就比泰山还重的生命价值坐标。',
    sourceRef: '《为人民服务》（1944年9月），《毛泽东选集》第三卷第1004页'
  },
  {
    id: 'q-mcq-serve-2',
    topicId: 'mx-serve-people',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'socratic',
    difficulty: 2,
    prompt: '《为人民服务》中提到接受党外民主人士李鼎铭提出的哪项建设性建议，作为“只要你说得对，我们就改正”的典范？',
    options: [
      '实行大兵团正规阵地战',
      '“精兵简政”意见',
      '取消全部边区公粮征收',
      '立即全面推行重工业化'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '党外人士李鼎铭提出的“精兵简政”建议切中边区财政与民生要害，毛泽东不仅欣然采纳，更借此论证“不管是什么人，谁向我们指出都行”的开放纠错胸怀。',
    sourceRef: '《为人民服务》，《毛泽东选集》第三卷第1004-1005页'
  },
  {
    id: 'q-mcq-serve-3',
    topicId: 'mx-serve-people',
    pillarId: 'pillar-party',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '在《纪念白求恩》中，毛泽东除了赞颂白求恩“毫不利己专门利人”与国际主义精神外，还特别强调了哪一种专业职业操守？',
    options: [
      '淡薄专业技术、只做政治宣传',
      '对技术精益求精，以此批评见异思迁、鄙薄技术工作以为不足道的浮躁心态',
      '追求个人学术名利最大化',
      '只服务少数高层人物而不必下沉前线'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东指出白求恩“以医疗为职业，对技术精益求精”，在整个八路军医务系统中医术最高明，把崇高理想与极致专业主义紧密结合。',
    sourceRef: '《纪念白求恩》（1939年12月），《毛泽东选集》第二卷第660页'
  },
  {
    id: 'q-mcq-newdem-1',
    topicId: 'mx-new-democracy',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 1,
    prompt: '《新民主主义论》基于半殖民地半封建社会性质，明确论证中国革命必须分为哪两个前后衔接的历史步骤？',
    options: [
      '第一步复古礼教，第二步全盘西化',
      '第一步新民主主义革命，第二步社会主义革命',
      '第一步跳过民主阶段一步建成共产主义，第二步再补课发展商品经济',
      '第一步建立旧式欧美资产阶级专政，第二步永远停留于此'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东明确提出“民主主义革命是社会主义革命的必要准备，社会主义革命是民主主义革命的必然趋势”，既反右倾旧民主幻想，又反“毕其功于一役”的“左”倾急性病。',
    sourceRef: '《新民主主义论》（1940年1月），《毛泽东选集》第二卷第665-685页'
  },
  {
    id: 'q-mcq-newdem-2',
    topicId: 'mx-new-democracy',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '《新民主主义论》将新民主主义文化的三大基本特征精辟概括为？',
    options: [
      '古典的、精英的、纯粹审美的文化',
      '民族的、科学的、大众的文化',
      '西化的、商业的、娱乐的文化',
      '封闭的、单一的、神秘的文化'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“民族的科学的大众的文化”既坚持民族主体尊严，又坚持实事求是科学精神并服务占人口绝大多数的人民大众。',
    sourceRef: '《新民主主义论》，《毛泽东选集》第二卷第706-708页'
  },
  {
    id: 'q-mcq-newdem-3',
    topicId: 'mx-new-democracy',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '毛泽东在《新民主主义论》中论述吸收外国进步文化与对待中国古代文化遗产的正确方法论是？',
    options: [
      '对外国文化全盘照抄，对古代文化全盘焚毁',
      '像对待食物一样经口腔咀嚼和胃肠运动吸收精华、排泄糟粕；对古代文化“剔除其封建性的糟粕，吸收其民主性的精华”',
      '对外来文化一律排斥封锁，对古代典籍不加甄别全盘复古',
      '文化与经济政治完全无关，可放任自流'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '该论述反对“全盘西化”与“国粹盲从”两种极端，确立了以自身实践需要为主体的批判性吸收原则。',
    sourceRef: '《新民主主义论》，《毛泽东选集》第二卷第707-708页'
  },
  {
    id: 'q-mcq-coalition-1',
    topicId: 'mx-coalition-gov',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '1945年中共七大政治报告《论联合政府》正式提炼的中国共产党区别于其他政党的“三大优良作风”是？',
    options: [
      '武装斗争、土地革命、根据地建设',
      '理论和实践相结合、和人民群众紧密联系在一起、自我批评',
      '谦虚谨慎、艰苦奋斗、精兵简政',
      '积极防御、运动作战、游击牵制'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '三大优良作风将延安整风成果沉淀为全党持久的组织品格与自我进化机制。',
    sourceRef: '《论联合政府》（1945年4月），《毛泽东选集》第三卷第1093-1094页'
  },
  {
    id: 'q-mcq-coalition-2',
    topicId: 'mx-coalition-gov',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 2,
    prompt: '《论联合政府》提出评价中国一切政党政策及其实践好坏大小的根本客观标准是？',
    options: [
      '看它的宣传口号是否华丽动听',
      '归根到底，看它对于中国人民的生产力的发展是否有帮助及其帮助之大小，看它是束缚生产力的，还是解放生产力的',
      '看它拥有多少外国列强的口头赞许',
      '看它的历史资历是否最久远'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '生产力标准把政党竞争与政策评估从空洞辞藻拉回到历史唯物主义的客观硬尺度上，极具穿透力。',
    sourceRef: '《论联合政府》，《毛泽东选集》第三卷第1079页'
  },
  {
    id: 'q-mcq-coalition-3',
    topicId: 'mx-coalition-gov',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '毛泽东在《论联合政府》中用“房子是应该经常打扫的，不打扫就会积满了灰尘；脸是应该经常洗的，不洗也就会灰尘满面”来比喻哪项制度性习惯？',
    options: [
      '城市卫生防疫制度',
      '经常性的批评和自我批评，以此抵抗政治灰尘和微生物侵蚀',
      '定期更换办公场所',
      '战前清洗武器装备'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '这一生动比喻阐明了组织必须依靠常态化自我批评维持肌体健康，切忌讳疾忌医。',
    sourceRef: '《论联合政府》，《毛泽东选集》第三卷第1096页'
  },
  {
    id: 'q-mcq-foolish-1',
    topicId: 'mx-foolish-old-man',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '毛泽东在中共七大闭幕词《愚公移山》中，将《列子》原寓言里感动并派神仙背走大山的“上帝”创造性地转译为？',
    options: [
      '海外大国的外交斡旋力量',
      '全中国的人民大众',
      '少数精英谋士的奇计',
      '自然界偶然发生的地质变动'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东点睛指出：“这个上帝不是别人，就是全中国的人民大众。全国人民大众一齐起来和我们一道挖这两座山，有什么挖不平呢？”',
    sourceRef: '《愚公移山》（1945年6月），《毛泽东选集》第三卷第1102页'
  },
  {
    id: 'q-mcq-foolish-2',
    topicId: 'mx-foolish-old-man',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'prediction',
    difficulty: 2,
    prompt: '在《愚公移山》中，毛泽东清晰指出了路线制定后实现全国大动员的先后次序是？',
    options: [
      '坐等全国民众自发全部觉悟后，先锋队再开始行动',
      '首先使先锋队觉悟，下定决心、排除万难坚持实干，再通过先锋队的示范与宣传去唤醒广大人民大众',
      '只需高层开会通过决议即可自动完成目标，不必做群众工作',
      '通过强制命令一夜之间改变所有人的思想'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“首先使先锋队觉悟”体现了核心骨干率先突破、以可见的持续实践感召更广泛社会力量的组织动员规律。',
    sourceRef: '《愚公移山》，《毛泽东选集》第三卷第1101-1102页'
  },
  {
    id: 'q-mcq-foolish-3',
    topicId: 'mx-foolish-old-man',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '从方法论边界看，“愚公移山”精神的适用前提是？',
    options: [
      '不管方向对错、不计任何客观规律，只管盲目蛮干到底',
      '建立在路线方向正确、目标契合历史大势与人民根本利益前提下的战略定力与长期复利执行',
      '拒绝使用任何现代工具和科学方法，只准用原始锄头',
      '只要个人独自苦干，不必团结和动员他人'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把战略定力曲解为无视方向与规律的盲目蛮干，违背实事求是的根本前提。',
      '编者解读：厘清“愚公移山”的适用边界——须先经过方向与群众利益校验，再施以长期复利执行。',
      '底线排除：将寓言意象字面化为排斥现代工具与科学方法，属机械教条解读。',
      '底线排除：原文核心落脚点是感动并动员亿万大众共同挖山，而非孤立单干。'
    ],
    explanation: '《愚公移山》讲的是中共七大已经确立正确政治路线后的坚定执行与群众动员，绝非违背客观规律的盲目蛮干。',
    sourceRef: '《愚公移山》历史背景与文本分析'
  },
  {
    id: 'q-mcq-dict-1',
    topicId: 'mx-peoples-dictatorship',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 1,
    prompt: '1949年3月西柏坡中共七届二中全会上，毛泽东面对即将到来的全国胜利向全党提出的著名“两个务必”是？',
    options: [
      '务必迅速扩张城市规模、务必全面模仿外国管理',
      '务必继续保持谦虚、谨慎、不骄、不躁的作风；务必继续保持艰苦奋斗的作风',
      '务必永久保持农村工作重心、务必拒绝与知识分子合作',
      '务必取消一切批评争论、务必维持战时军事管制'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“两个务必”是党在由革命党转向执政党的历史转折关头安装的长效预警机制，防范胜利后的骄傲松懈与脱离群众风险。',
    sourceRef: '《在中国共产党第七届中央委员会第二次全体会议上的报告》（1949年3月），《毛泽东选集》第四卷第1438-1439页'
  },
  {
    id: 'q-mcq-dict-2',
    topicId: 'mx-peoples-dictatorship',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '在《论人民民主专政》中，面对即将全面展开的现代经济建设，毛泽东提出的对待陌生专业领域的学习态度是？',
    options: [
      '革命胜利者天然懂经济，不必向旧专业人员请教',
      '“我们必须克服困难，我们必须学会自己不懂的东西。我们必须向一切内行的人们（不管什么人）学经济工作。拜他们做老师，恭恭敬敬地学，老老实实地学。不懂就是不懂，不要装懂。”',
      '经济建设完全可以照搬打游击战的军事命令方式',
      '把经济建设无限期推迟，专心搞政治辩论'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东在建国前夜极其清醒地提醒全党“熟习的东西快要闲起来了”，必须彻底放下功臣架子、向一切内行恭敬求学、绝不装懂。',
    sourceRef: '《论人民民主专政》（1949年6月），《毛泽东选集》第四卷第1480-1481页'
  },
  {
    id: 'q-mcq-dict-3',
    topicId: 'mx-peoples-dictatorship',
    pillarId: 'pillar-united',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '毛泽东在《论人民民主专政》中将中国共产党28年革命实践总结为战胜敌人的“三大法宝”，它们是？',
    options: [
      '党的建设（一个有纪律的党）、武装斗争（党领导的军队）、统一战线（各革命阶级各革命派别的统一战线）',
      '重工业、轻工业、农业',
      '感性认识、理性认识、间接经验',
      '战略防御、战略相持、战略反攻'
    ],
    answer: 0,
    excludedIdx: [],
    explanation: '文章高度凝练地将党的领导、人民军队与统一战线概括为中国革命取得全国胜利的三大主要武器。',
    sourceRef: '《论人民民主专政》，《毛泽东选集》第四卷第1480页'
  },
  {
    id: 'q-mcq-yanan-1',
    topicId: 'mx-yanan-talks',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '毛泽东在《在延安文艺座谈会上的讲话》中明确指出，文化与文艺创作中“一个根本的问题，原则的问题”是？',
    options: [
      '采用文言文还是白话文的问题',
      '为什么人的问题',
      '作品字数长短的问题',
      '是否获得国外评论界认可的问题'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '明确服务对象（“为什么人”）是一切文化生产、公共传播乃至产品设计的根本定位前提。',
    sourceRef: '《在延安文艺座谈会上的讲话》（1942年5月），《毛泽东选集》第三卷第857页'
  },
  {
    id: 'q-mcq-yanan-2',
    topicId: 'mx-yanan-talks',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '在论述文化创作的“普及”与“提高”二者关系时，延安文艺座谈会讲话给出的辩证公式是？',
    options: [
      '先彻底放弃普及，只为极少数专家搞关门提高',
      '永远停留在低水平普及，不需要任何专业提高',
      '“我们的提高，是在普及基础上的提高；我们的普及，是在提高指导下的普及”',
      '普及与提高完全互斥，二者无法并存'
    ],
    answer: 2,
    excludedIdx: [],
    explanation: '普及与提高互为阶梯、双向牵引，既防止曲高和寡脱离群众，又防止迎合低俗停滞不前。',
    sourceRef: '《在延安文艺座谈会上的讲话》，《毛泽东选集》第三卷第863页'
  },
  {
    id: 'q-mcq-yanan-3',
    topicId: 'mx-yanan-talks',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '讲话用“源”与“流”的比喻阐明社会生活与前人经典作品之间的关系，其中正确的认知是？',
    options: [
      '前人经典是唯一的“源”，现实生活只是可有可无的“流”',
      '人类的社会生活是一切文学艺术取之不尽的唯一源泉（“源”），古今中外既有作品是“流”；可以借鉴“流”，但绝不可用模仿“流”替代深入“源”',
      '只要深入社会生活就应当完全拒绝阅读古今中外一切前人作品',
      '源与流没有先后主次之分'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '该论述极具普适启发：前人经验（流）值得批判继承以加速成长，但一切真正有生命力的创造都必须扎根真实生活与一线现实（源）。',
    sourceRef: '《在延安文艺座谈会上的讲话》，《毛泽东选集》第三卷第860-861页'
  },
  {
    id: 'q-mcq-work-1',
    topicId: 'mx-work-methods',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '《党委会的工作方法》中，毛泽东用“弹钢琴”生动比喻现代集体领导与多任务统筹的什么核心要义？',
    options: [
      '只需要动一根手指，其余九根完全不用管',
      '十个指头同时用力按下去，所有任务平均平推',
      '既要抓紧中心工作，又要围绕中心有序开展其他工作，十指动作有节奏、互相配合',
      '领导者只需专注艺术修养，不必过问具体业务节奏'
    ],
    answer: 2,
    excludedIdx: [],
    explanation: '“十个指头同时按下去不成调子，有的动有的不动也不行”精准道出了多线程管理中重点突出与节奏协同的辩证统一。',
    sourceRef: '《党委会的工作方法》（1949年3月），《毛泽东选集》第四卷第1442页'
  },
  {
    id: 'q-mcq-work-2',
    topicId: 'mx-work-methods',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'falsification',
    difficulty: 2,
    prompt: '《党委会的工作方法》第九条强调“胸中有‘数’”，其蕴含的科学管理思想是？',
    options: [
      '决策可以只靠定性感觉，不必理会具体数量指标',
      '对情况和问题一定要注意它们的数量方面，要有基本的数量分析；任何质量都表现为一定的数量，没有数量也就没有质量',
      '只看表面数字越大越好，不必区分统计口径',
      '把所有决策都交给算命术数决定'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东批评许多干部“胸中无数，结果就不能不犯错误”，明确要求决策者掌握决定事物质量界限的关键数量边界。',
    sourceRef: '《党委会的工作方法》，《毛泽东选集》第四卷第1443页'
  },
  {
    id: 'q-mcq-work-3',
    topicId: 'mx-work-methods',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'editorial',
    fpDim: 'socratic',
    difficulty: 2,
    prompt: '该文要求开会必须“安民告示”，且“要把问题摆到桌面上来”，这两条组织协作守则旨在消除什么管理顽疾？',
    options: [
      '旨在增加会议时长与层级仪式感',
      '消除“无准备的临时突击表决”以及“当面不说、背后乱说”的隐蔽内耗与信息孤岛',
      '取消一切集体讨论，改为班长一人拍板',
      '限制持不同意见的委员发言'
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：安民告示意在提高议事质量、减少无效空耗，而非拉长会议与搞仪式主义。',
      '编者解读：将传统党委会协作守则转译为现代团队的透明议事机制——会前充分酝酿、会上坦诚交锋。',
      '底线排除：与“党委集体领导”与“班长须善于团结和倾听委员”的原文精神完全相反。',
      '底线排除：把问题摆到桌面上正是为了鼓励异见公开讨论，而非限制发言。'
    ],
    explanation: '会前发通知让成员充分酝酿（安民告示）、会上坦诚交锋（摆到桌面上）、平时互通情报，是高透明度团队治理的黄金法则。',
    sourceRef: '《党委会的工作方法》，《毛泽东选集》第四卷第1441-1443页'
  },
  {
    id: 'q-mcq-tenrel-1',
    topicId: 'mx-ten-relationships',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '1956年毛泽东历时两个多月听取34个中央部委汇报后写就《论十大关系》，贯穿全篇十对矛盾的一条根本总方针是？',
    options: [
      '全面照搬苏联高度集中的单极重工业模式',
      '把国内外一切积极因素调动起来，为社会主义事业服务',
      '彻底放弃沿海工业与一切对外学习交流',
      '只保留中央一个积极性，全面收回地方全部权限'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“调动一切积极因素”是《论十大关系》的灵魂主线，旨在以多目标系统均衡激发大国建设的全部内生动力。',
    sourceRef: '《论十大关系》（1956年4月），《毛泽东文集》第七卷第23页'
  },
  {
    id: 'q-mcq-tenrel-2',
    topicId: 'mx-ten-relationships',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 2,
    prompt: '《论十大关系》第一大关系（重工业和轻工业、农业的关系）提出了一个极富系统穿透力的反直觉判断：如果真想把重工业发展得更快更好，反而应当怎么做？',
    options: [
      '彻底压榨农业与轻工业，把全部资金孤注一掷砸进重工业',
      '适当多发展一些农业和轻工业，因为农轻不仅保障人民生活，而且投资少、见效快，能为重工业提供更丰沛的资金积累与市场支撑',
      '完全停止重工业建设五十年',
      '把农业人口一夜之间全部强行迁入重工厂'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东用“真想发展还是假想发展”的辩证追问，深刻揭示了系统生态中“以轻养重、互为条件”的逆向因果律，直击苏联片面重工业化的弊端。',
    sourceRef: '《论十大关系》，《毛泽东文集》第七卷第24-25页'
  },
  {
    id: 'q-mcq-tenrel-3',
    topicId: 'mx-ten-relationships',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'retention',
    difficulty: 2,
    prompt: '在论述“中央和地方的关系”时，毛泽东提出的著名治理命题是？',
    options: [
      '只要有中央一个积极性就足够了，地方越多权越容易乱',
      '应当在巩固中央统一领导的前提下，扩大一点地方的权力，给地方更多的独立性——“有两个积极性，比只有一个积极性好得多”',
      '彻底取消中央宏观统筹，各省完全割据自治',
      '地方只需要机械照抄中央文件，绝不可因地制宜'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '在大国治理中，“统而不死、活而不乱”地发挥中央和地方“两个积极性”，是破解过度集权窒息基层活力的关键制度创新。',
    sourceRef: '《论十大关系》，《毛泽东文集》第七卷第31-33页'
  },
  {
    id: 'q-mcq-internal-1',
    topicId: 'mx-internal-contradictions',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'scaling',
    difficulty: 1,
    prompt: '1957年《关于正确处理人民内部矛盾的问题》打破苏联“无冲突论”教条，提出社会中必须严格区分哪两类性质完全不同的矛盾？',
    options: [
      '城市矛盾与乡村矛盾',
      '敌我之间的矛盾（对抗性）和人民内部的矛盾（非对抗性）',
      '古代矛盾与现代矛盾',
      '纯技术矛盾与纯艺术矛盾'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '严格区分对抗性的敌我矛盾与在根本利益一致基础上的非对抗性人民内部矛盾，是本文最核心的理论创造。',
    sourceRef: '《关于正确处理人民内部矛盾的问题》（1957年2月），《毛泽东文集》第七卷第205页'
  },
  {
    id: 'q-mcq-internal-2',
    topicId: 'mx-internal-contradictions',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'socratic',
    difficulty: 2,
    prompt: '对于非对抗性的人民内部思想与利益分歧，本文确立的正确化解公式是？',
    options: [
      '一律动用专政手段和行政命令强行压服',
      '“团结—批评—团结”的民主、说服教育与统筹兼顾方法',
      '放任不管，否认内部存在任何矛盾',
      '把提出批评意见的人一律划为敌对分子'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '“从团结的愿望出发，经过批评或者斗争使矛盾得到解决，从而在新的基础上达到新的团结”，避免了用粗暴压制激化内部矛盾。',
    sourceRef: '《关于正确处理人民内部矛盾的问题》，《毛泽东文集》第七卷第210页'
  },
  {
    id: 'q-mcq-internal-3',
    topicId: 'mx-internal-contradictions',
    pillarId: 'pillar-governance',
    kind: 'mcq',
    mode: 'fact_check',
    fpDim: 'counterfactual',
    difficulty: 3,
    prompt: '对于科学与艺术领域的是非争鸣，《关于正确处理人民内部矛盾的问题》提出的重要警示是？',
    options: [
      '应由行政机关迅速下发红头文件裁定科学理论的对错',
      '科学和艺术中的是非问题应当通过自由讨论和实践检验去解决，不应采取简单行政强制方法，否则极易把代表未来的新生幼芽当成“毒草”压杀',
      '科学与艺术领域永远不会产生任何错误观点，不必讨论',
      '只允许存在单一学派以节省争论时间'
    ],
    answer: 1,
    excludedIdx: [],
    explanation: '毛泽东以哥白尼日心说、达尔文进化论曾遭权威打压为例，深刻阐明了“百花齐放、百家争鸣”对于保护学术创新与科学真理检验的不可或缺性。',
    sourceRef: '《关于正确处理人民内部矛盾的问题》第八节，《毛泽东文集》第七卷第229-231页'
  },

  // =========================================================================
  // 第二部分：48 道第一性原理方法论实战推演案例
  // 16 道 contradiction_diag + 16 道 practice_audit + 16 道 historical_transfer
  // =========================================================================
  // ==================== A. contradiction_diag（主要矛盾与次要矛盾诊断 · 16 题） ====================
  {
    id: 'q-fp-cd-1',
    topicId: 'mx-oppose-bookism',
    pillarId: 'pillar-philosophy',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '某开源工程团队连续三个季度重构架构，文档越来越漂亮，但核心用户的真实崩溃率却节节攀升，新版本无人敢升级。会上有人争论代码缩进规范，有人争论是否换用最新流行语言。',
    prompt: '运用矛盾主次诊断法，当前阻碍该团队生存的压倒性主要矛盾是？',
    steps: [
      { id: 'a', label: '代码风格与缩进规范尚未实现全仓库 100% 统一', detail: '属于表层局部卫生问题，解决后仍无法止住核心用户流失。' },
      { id: 'b', label: '脱离真实生产场景的“炫技式重构”与用户核心稳定性刚需之间的尖锐错位', detail: '直击团队脱实向虚的根本症结，牵动用户留存与项目生死。' },
      { id: 'c', label: '尚未全面重写为最新发布的网红编程语言', detail: '典型的技术“本本主义”，只会放大稳定性灾难。' },
      { id: 'd', label: '官网宣传配图不够炫酷导致外部关注度偏低', detail: '产品基本盘失稳时，过度包装反而加速口碑崩塌。' }
    ],
    answer: 1,
    excludedIdx: [2, 3],
    optionNotes: [
      '次要视角：代码规范属于可随手改善的日常工程卫生，但解决它并不能止住生产崩溃与版本失信。',
      '编者解读：锁定“脱离真实生产痛点的炫技重构 vs 用户稳定性刚需”这一核心错位，优先恢复可升级性与稳定性。',
      '底线排除：在崩溃率高企时盲目更换流行语言重写，会成倍放大系统风险，属典型技术本本主义。',
      '底线排除：在产品基本盘失稳时加码官网视觉包装，只会拉高外部预期并加速口碑反噬。'
    ],
    explanation: '脱离一线真实痛点而沉溺于书本/前沿概念式重构，本质是技术版“本本主义”。捉住“一线稳定性与真实崩溃场景”这一主要矛盾，才能扭转局势。',
    sourceRef: '《反对本本主义》《矛盾论》'
  },
  {
    id: 'q-fp-cd-2',
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '一支人工智能科研小组在实验室公开数据集上把准确率刷到了 99.2%，但部署到医院真实临床影像环境后准确率骤降至 61%。组内争执不下：A派主张继续换更复杂的神经网络刷公开榜，B派主张立刻派人驻守医院标注真实脏数据并重建评估集。',
    prompt: '从《实践论》与《矛盾论》视角看，导致临床落差的主要矛盾及破局主攻方向是？',
    steps: [
      { id: 'a', label: '公开数据集上的模型层数还不够深，应继续堆叠参数冲到 99.8%', detail: '在失真评估体系内空转，脱离临床真实分布。' },
      { id: 'b', label: '实验室理想分布与真实临床噪声分布脱节；须转向医院现场采集真实样本并重构验证闭环', detail: '回归真实实践场景完成第二次飞跃校验，抓住根本瓶颈。' },
      { id: 'c', label: '医院医生不会配合使用，应要求院方更换全部影像设备适配算法', detail: '削足适履，把客观现实强行套入主观框架。' },
      { id: 'd', label: '立刻放弃全部深度学习理论，全面退回人工肉眼阅片', detail: '因一次受挫否定科学工具，走向狭隘经验主义。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：在公开理想集上继续堆参数刷榜无法弥合临床分布偏移，属脱离实战的指标空转。',
      '编者解读：回到真实医院影像分布采样标注并重建闭环验证，直面实验室与临床之间的落差。',
      '底线排除：要求医院更换全套临床设备迁就算法，本末倒置且不具备现实可行性。',
      '底线排除：因首次部署落差便全盘否定深度学习工具，属因噎废食的狭隘经验主义。'
    ],
    explanation: '脱离真实临床环境的刷榜只是“书斋里的自我循环”。把医院现场的真实分布偏差锁死为主要矛盾，通过实践反馈重塑训练集，才是认识螺旋上升的正途。',
    sourceRef: '《实践论》“第二次飞跃”原理'
  },
  {
    id: 'q-fp-cd-3',
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    kind: 'contradiction_diag',
    mode: 'tradeoff',
    fpDim: 'scaling',
    difficulty: 3,
    scenario: '某城市公共交通系统早晚高峰严重拥堵。调研发现：既有地铁换乘通道过窄的问题，也有公交车体老旧、站牌配色不统一、售票 App 广告过多等问题。其中地铁核心换乘站每小时积压客流达设计容量 1.8 倍，导致全线限流。',
    prompt: '区分“主要矛盾”与“次要矛盾”以及“两点论与重点论统一”，最科学的治理排序是？',
    steps: [
      { id: 'a', label: '将有限预算平均分给站牌配色、App改版、换乘改造和购车四个项目同时推进', detail: '平均用力导致核心瓶颈资金不足，拥堵依然无解。' },
      { id: 'b', label: '优先集中主要工程与调度资源打通核心换乘站限流瓶颈（主要矛盾），同时用低成本运维顺带清理 App 干扰弹窗（兼顾次要矛盾）', detail: '重点论牵引全局，两点论同步消除不耗大资源的用户痛点。' },
      { id: 'c', label: '只修地铁换乘站，对 App 频繁闪退和公交延误完全置之不理长达五年', detail: '落入忽视次要矛盾的片面一点论。' },
      { id: 'd', label: '先花半年统一全城三千块站牌视觉设计，因为形象工程最容易出政绩', detail: '本末倒置，回避硬骨头主要矛盾。' }
    ],
    answer: 1,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（均分推进）：适合各子系统缺口相近、预算宽裕的常规维护期；在换乘站已超载 1.8 倍的硬瓶颈下，摊薄资金会导致核心限流久拖不决。',
      '条件与代价（重点突破+低成本兼顾）：在资本预算受限且单点拥堵拖垮全网时最有效，既集中重资源打通换乘瓶颈，又用极低边际成本清理 App 弹窗。',
      '条件与代价（单点极致投入）：可把全部工程与管理带宽压向地铁改造，但长达五年放任公交延误与 App 闪退会持续损耗市民日常信任与满意度。',
      '底线排除：把有限公共预算优先用于站牌视觉统一等形象工程而回避严重安全与通行瓶颈，违背公共治理基本责任。'
    ],
    explanation: '《矛盾论》强调抓主要矛盾绝不等于排斥次要矛盾：把重资源压在核心换乘瓶颈上，同时以低边际成本协调次要体验问题，方为重点论与两点论的统一。',
    sourceRef: '《矛盾论》第四节“主要的矛盾和主要的矛盾方面”'
  },
  {
    id: 'q-fp-cd-4',
    topicId: 'mx-classes-analysis',
    pillarId: 'pillar-investigation',
    kind: 'contradiction_diag',
    mode: 'tradeoff',
    fpDim: 'prediction',
    difficulty: 2,
    scenario: '一家中型企业推行薪酬结构改革，希望提升研发创新激励。员工分成三类：核心攻关骨干（20%，支持拉开差距）、占多数的稳定熟练员工（65%，担心基本薪资被削减而观望焦虑）、少数靠资历混日子的中层（15%，极力阻挠）。',
    prompt: '借鉴《中国社会各阶级的分析》的力量格局诊断，决定本次改革成败的枢纽矛盾在于？',
    steps: [
      { id: 'a', label: '只要满足 20% 核心骨干诉求即可，65% 中间层员工的情绪无需考虑', detail: '忽视最大多数中间力量，改革必遭广泛抵触而流产。' },
      { id: 'b', label: '消除 65% 稳定熟练员工的底薪安全焦虑，将其转化为支持“增量共享”的同盟，从而孤立 15% 既得利益阻力', detail: '精准把握中间层两面性，以增量激励凝聚 85% 多数合力。' },
      { id: 'c', label: '为了安抚 15% 混日子中层，直接维持大锅饭不变', detail: '向阻力妥协，核心骨干将大批流失。' },
      { id: 'd', label: '把所有未立即鼓掌的员工一律视为改革敌人予以裁撤', detail: '严重混淆敌我友界限，犯关门主义大忌。' }
    ],
    answer: 1,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（强激进向骨干倾斜）：若企业已濒临生存危机且业务高度依赖极少数顶尖突破，或可短期止血，但在常规中型组织中忽视 65% 中坚层将引发大面积怠工与执行阻力。',
      '条件与代价（稳基本盘+增量共享）：通过守住 65% 熟练员工的底薪安全感、将拉开差距落在增量绩效上，改革推进周期略长，但能凝聚 85% 多数合力并自然孤立既得阻力。',
      '条件与代价（维持现状保平稳）：短期内摩擦成本最低、组织表面安定，但长期代价是 20% 核心攻关骨干持续流失、创新能力空心化。',
      '底线排除：把尚未表态或心存观望的多数员工一律定性为敌人并裁撤，既违背用工合规与公正底线，也会直接击穿企业日常运转。'
    ],
    explanation: '分清敌我友并争取最广泛的中间层，是一切复杂变革成败的枢纽。守住 65% 中间层的基本盘安全感并共享增量红利，即可孤立少数既得利益阻力。',
    sourceRef: '《中国社会各阶级的分析》'
  },
  {
    id: 'q-fp-cd-5',
    topicId: 'mx-hunan-peasant',
    pillarId: 'pillar-investigation',
    kind: 'contradiction_diag',
    mode: 'tradeoff',
    fpDim: 'prediction',
    difficulty: 2,
    scenario: '某高校推行“跨学科项目制通识课程改革”首学期，85% 的学生反馈动手解题与思辨能力大幅跃升，但也出现了评分标准不够统一、个别小组分工不均等粗糙现象。部分保守教务人员据此要求立刻叫停改革、恢复纯背诵期末闭卷考。',
    prompt: '运用《湖南农民运动考察报告》“主流与支流”分析法，最准确的矛盾主要方面判断是？',
    steps: [
      { id: 'a', label: '只要出现个别小组分工不均，就证明整场教改本质上“糟得很”，必须彻底废止', detail: '以局部支流否定全局主流，属保守片面观。' },
      { id: 'b', label: '肯定激发学生真实思辨与实践能力是改革的“本质主流”（矛盾主要方面），同时把细化评分细则与防搭便车机制作为下一轮迭代重点（修正支流）', detail: '既保护新生事物的进步方向，又务实治理衍生漏洞。' },
      { id: 'c', label: '既然主流很好，就无需理会评分混乱和搭便车问题，任其自由发展', detail: '放任支流蔓延最终可能反噬主流信誉。' },
      { id: 'd', label: '禁止学生和教师在问卷中反映任何课程缺点', detail: '掩盖问题，阻断纠错通道。' }
    ],
    answer: 1,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（回退传统闭卷考）：能迅速恢复统一、低争议的评分标准并降低教务管理成本，但代价是放弃已获 85% 学生认可的实践思辨收益。',
      '条件与代价（保留方向+细化规则）：需要投入额外教研成本设计同行评议与过程评分细则，但在守住教改主流成效的同时可逐步堵住搭便车漏洞。',
      '条件与代价（完全放任自流）：省去短期制度磨合成本，但评分不公与搭便车现象累积后会反噬学生参与意愿，最终毁掉改革声誉。',
      '底线排除：禁止师生在问卷中反映课程缺陷，属于掩盖真相、堵塞纠错反馈渠道的治理底线违背。'
    ],
    explanation: '判断事物性质要看矛盾的主要方面：新生改革释放的深层学习潜能是主流，而规则粗糙是可通过制度精细化补齐的支流，既不能因噎废食，也不能放任无序。',
    sourceRef: '《湖南农民运动考察报告》与《矛盾论》'
  },
  {
    id: 'q-fp-cd-6',
    topicId: 'mx-xunwu-survey',
    pillarId: 'pillar-investigation',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '某县推进农产品电商助农，县里投入资金建了漂亮直播间，但半年后销售额寥寥无几。调研团队深挖了 6 户代表性果农与 3 家收购商的账本后发现：冷链预冷缺失导致快递损耗高达 35%，且分级标准空白让差果充好果砸了招牌。',
    prompt: '基于账目实证，当前制约该县农产品上行的主要矛盾是？',
    steps: [
      { id: 'a', label: '直播间装修风格不够洋气、主播颜值不够高', detail: '停留在前端流量表象，未触及供应链根本硬伤。' },
      { id: 'b', label: '后端冷链预冷缺失与品控分级缺位导致的高损耗与信任坍塌', detail: '账目实证暴露出的核心结构瓶颈，直接决定复购与盈亏。' },
      { id: 'c', label: '果农不会写宏大的品牌公关软文', detail: '脱离农业产业链真实约束的次要因素。' },
      { id: 'd', label: '电商平台没有免费赠送全国弹窗广告', detail: '把内因短板归咎于外部恩赐。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：账目已证实 35% 损耗与品控失信在后端，只盯着直播间装修与颜值无法解决复购崩塌。',
      '编者解读：以农户与收购商账本为硬证据，直指冷链预冷缺失与分级标准空白这两条决定盈亏的供应链主矛盾。',
      '底线排除：强求果农写公关软文偏离农业生产分工现实，属次要甚至错位的归因。',
      '底线排除：将自身品控与损耗硬伤推卸给平台未给免费流量，忽视内因决定作用。'
    ],
    explanation: '正如《寻乌调查》通过账本看穿县域商贸血脉一样，深入拆解单户成本与损耗账目才能跳过“换主播、搞装修”的表层干扰，精准锚定冷链与分级品控这一真主要矛盾。',
    sourceRef: '《寻乌调查》《兴国调查》'
  },
  {
    id: 'q-fp-cd-7',
    topicId: 'mx-rural-prefaces',
    pillarId: 'pillar-investigation',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '一家大型医院连续开展三次“患者满意度提升月”，每次都由行政科室下发数十页礼仪考核表，要求护士背诵微笑用语，但患者投诉率不降反升。暗访发现患者最愤怒的是“检验报告跨科互认难、重复排队挂号三小时”。',
    prompt: '从矛盾诊断角度看，三次整改全部失效的根本症结在于？',
    steps: [
      { id: 'a', label: '护士背诵礼仪手册的惩罚力度还不够大', detail: '沿着错误靶心继续加码，反而激化一线疲劳与怨气。' },
      { id: 'b', label: '行政部门闭门拍板“礼仪形式”，错把表象礼节当成主矛盾，完全回避了“跨科数据孤岛与流程阻塞”这一真实主要矛盾', detail: '精准定位决策层与一线痛点脱节的结构根因。' },
      { id: 'c', label: '患者诉求太多无法满足，应当停止收集患者投诉', detail: '逃避矛盾，拒绝倾听群众呼声。' },
      { id: 'd', label: '医院走廊张贴的温馨标语字号太小', detail: '形式主义循环。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：在目标本就错位的情况下加重对一线护士的礼仪惩罚，只会加剧医护过劳与医患对立。',
      '编者解读：点破行政闭门拍板与患者真实痛点（跨科检验互认难、重复排队）之间的脱节。',
      '底线排除：通过停止收集投诉来“降低投诉率”，违背医疗公共服务基本伦理与纠错机制。',
      '底线排除：纠结标语字号属于典型的表层形式主义循环。'
    ],
    explanation: '“眼睛向下”才能看见真实的主要矛盾：患者在乎的是少跑冤枉路、快速准确诊疗，而非机械背诵微笑话术。没有实地调研，一切努力都会打偏靶心。',
    sourceRef: '《〈农村调查〉的序言和跋》'
  },
  {
    id: 'q-fp-cd-8',
    topicId: 'mx-reform-study',
    pillarId: 'pillar-party',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '某研究型机构每年举办上百场前沿概念沙龙，年轻研究员人均背诵数十个海外时髦理论词汇，但在承接本国实体产业的真实技术卡脖子攻关项目时，却连产线基本工艺参数和历史演进脉络都讲不清楚。',
    prompt: '对照《改造我们的学习》，该机构当前面临的最核心学风矛盾是？',
    steps: [
      { id: 'a', label: '引进海外新概念的速度还不够快，应把沙龙增加到每年三百场', detail: '加剧“言必称希腊”的脱实向虚。' },
      { id: 'b', label: '理论学习与现实产业现状、本土工程历史严重割裂，沦为无的放矢的“墙上芦苇”式学风', detail: '直指学风脱离实际的根本病灶。' },
      { id: 'c', label: '研究员外语词汇量还不够大', detail: '错把外在包装当成学术深度。' },
      { id: 'd', label: '沙龙茶歇和场地硬件档次不够高', detail: '完全偏离核心问题。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：继续把脱离产线的概念沙龙扩至三百场，只会强化“言必称希腊”的脱实向虚学风。',
      '编者解读：直指科研脱离产业现状与本土工程演进脉络的根本学风病灶。',
      '底线排除：把解决卡脖子工程难题的能力等同于外语术语储备，错把包装当深度。',
      '底线排除：场地与茶歇档次与科研攻关能力毫无实质关联。'
    ],
    explanation: '《改造我们的学习》要求把现状研究、历史研究与理论工具三者统一于“有的放矢”。脱离真实产线问题囤积术语，本质就是主观主义学风。',
    sourceRef: '《改造我们的学习》'
  },
  {
    id: 'q-fp-cd-9',
    topicId: 'mx-single-spark',
    pillarId: 'pillar-strategy',
    kind: 'contradiction_diag',
    mode: 'tradeoff',
    fpDim: 'prediction',
    difficulty: 3,
    scenario: '某国产精密仪器初创团队体量不到海外垄断巨头的 1%，资金紧张，部分合伙人见订单缓慢增长便动摇退缩，主张解散研发去接外包赚快钱。但深入行业发现：巨头交期拖延至 18 个月、售后傲慢且核心客户正急切寻找国产二供。',
    prompt: '运用《星星之火，可以燎原》“穿透现象看实质”的方法，该团队应当如何判断主次矛盾与战略路线？',
    steps: [
      { id: 'a', label: '体量 1% 的表象决定了必败无疑，立刻放弃核心研发全面转做零散外包', detail: '落入短期悲观与“流寇主义”，丧失长期护城河。' },
      { id: 'b', label: '认清“巨头垄断下的服务僵化与国产替代刚需”这一深层结构缝隙，拒绝流寇式赚快钱，死磕 1-2 个标杆客户建成稳固“根据地”后波浪式拓展', detail: '既正视短期体量弱势，又精准利用旧格局结构裂痕稳步生长。' },
      { id: 'c', label: '立刻借高利贷铺开全国三十个办事处与巨头打全面广告战', detail: '犯了忽视根据地积累的急躁盲动主义。' },
      { id: 'd', label: '什么产品都不交付，只靠发愿景新闻稿等待资本无限输血', detail: '脱离自我造血的空想。' }
    ],
    answer: 1,
    excludedIdx: [2, 3],
    optionNotes: [
      '条件与代价（转向外包保现金流）：若账面资金已不足支撑研发至首个客户交付，适度承接相近技术外包可解燃眉之急；但“彻底放弃核心研发全面转外包”会永久丧失在巨头服务缝隙中建立技术壁垒的机会。',
      '条件与代价（深耕标杆建根据地）：要求团队忍受前期增长较慢、拒绝赚快钱诱惑，但集中资源吃透 1–2 个急需国产二供的标杆客户，最有机会形成可复用的产品与现金流底座。',
      '底线排除：在产品尚未验证与盈利时借高利贷铺开 30 个办事处打全国广告战，违背基本财务风控底线，极易迅速资金链断裂。',
      '底线排除：不交付真实可用产品而只靠发愿景新闻稿索取资本输血，违背商业诚信与实体交付底线。'
    ],
    explanation: '表象上强弱悬殊，但旧体系内部存在无法自我修复的服务与供应链裂痕。依托标杆客户建稳“根据地”、波浪式推进，方是星星之火成燎原之势的正道。',
    sourceRef: '《星星之火，可以燎原》'
  },
  {
    id: 'q-fp-cd-10',
    topicId: 'mx-war-strategy',
    pillarId: 'pillar-strategy',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 3,
    scenario: '一支中小型应急救援工程队接到任务，某山区同时发生 12 处道路滑坡阻断。其中 2 处位于通往重灾区医院和物资集散地的唯一生命线主干道，其余 10 处为通往无人果园的支线土路。队内有人建议把 12 台挖掘机一处分一台同时开工。',
    prompt: '依据《中国革命战争的战略问题》“全局关节点”原则，正确的矛盾抓手判断是？',
    steps: [
      { id: 'a', label: '12 处滑坡一律平等，每处分 1 台机器体现公平公正', detail: '平均分兵导致生命线通车大幅延迟，危及重灾区救援全局。' },
      { id: 'b', label: '识别出 2 处生命线主干道为决定全局生死的关键关节，集中 10 台精锐机械突击抢通，仅留 2 台做次要路段勘察警戒', detail: '关照全局、集中绝对优势力量打穿决定性枢纽。' },
      { id: 'c', label: '先修最容易挖的 5 条果园支线土路以快速上报“已抢通 5 处”的亮眼数字', detail: '追求虚假数量指标而贻误全局战机。' },
      { id: 'd', label: '等待上级调来 100 台机械凑齐后再统一动工', detail: '消极等待，坐失黄金救援窗口。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：在重灾区医院生命线中断的紧急关头搞“12 处各分 1 台”的平均主义，会直接延误伤员救治与物资投送。',
      '编者解读：优先集中压倒性精锐力量打穿 2 处生命线主干道这一决定全局生死的关节点，其余路段先勘察警戒。',
      '底线排除：为了上报“已抢通 5 处”的虚荣数字而先挖无人果园土路、置重灾区生命线于不顾，严重违背应急救援生命至上底线。',
      '底线排除：坐等 100 台机械凑齐再动工，放弃黄金救援窗口，属消极渎职。'
    ],
    explanation: '战略指挥者的核心职责是把注意力集中在对全局有决定意义的关节点上。优先集中压倒性力量打通生命线主干道，一通百通。',
    sourceRef: '《中国革命战争的战略问题》第一章第二节'
  },
  {
    id: 'q-fp-cd-11',
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    kind: 'contradiction_diag',
    mode: 'tradeoff',
    fpDim: 'prediction',
    difficulty: 3,
    scenario: '一项国家级基础材料攻关预计需 8-10 年周期。攻关进入第 4 年时，实验室刚克服基础合成瓶颈，仍未实现工业量产降本，舆论开始出现“投入四年还没赚钱不如砍掉”的质疑，也有人鼓吹“明年就能全面替代进口”。',
    prompt: '用《论持久战》三阶段模型诊断，当前项目所处的真实阶段与主要矛盾是？',
    steps: [
      { id: 'a', label: '已证明项目彻底失败（“亡国论”），应立刻止损解散团队', detail: '无视基础合成已突破的质变积累，陷入短视线性外推。' },
      { id: 'b', label: '已进入战略反攻尾声（“速胜论”），明年必然轻松横扫全球市场', detail: '低估中试放大与成本爬坡的工程鸿沟。' },
      { id: 'c', label: '正处于最考验耐力与工程转化的“战略相持阶段”：主要矛盾已从“实验室有无”转化为“中试良率与规模降本”，需稳住长期资源并联动下游产线协同迭代', detail: '精准界定相持期枢纽矛盾，既顶住短视压力又务实破解量产转化关。' },
      { id: 'd', label: '只需把科学家关在实验室继续写论文，无需对接任何下游制造产线', detail: '割裂研发与产业化实践检验，永难跨越相持拐点。' }
    ],
    answer: 2,
    excludedIdx: [1],
    optionNotes: [
      '条件与代价（阶段性止损撤出）：若国家/机构资源约束极紧且已有更优替代技术路线，止损可释放资金；但仅因“第 4 年未盈利”就忽视已突破基础合成的质变积累，极易倒在黎明前。',
      '底线排除：无视中试放大、良率爬坡与成本控制的客观工程鸿沟，鼓吹“明年横扫全球”，违背科学实事求是底线且会透支长期信任。',
      '条件与代价（相持期转攻工程转化）：需继续承担中试周期长、短期财务回报低的压力，但把主攻点从“实验室有无”切换到“中试良率与产线协同降本”最契合阶段演进规律。',
      '条件与代价（纯学术深耕）：有助于在基础机理上继续发掘前沿论文，但在已明确面向替代进口的工程攻关任务中，长期不接产线会令成果停留在纸面。'
    ],
    explanation: '从实验室原理突破到工业量产降本，恰如持久战中最漫长煎熬的“战略相持阶段”。顶住“亡国论”动摇、警惕“速胜论”浮躁、集中力量打通工程转化拐点，才能迎来真正反攻。',
    sourceRef: '《论持久战》三阶段推演模型'
  },
  {
    id: 'q-fp-cd-12',
    topicId: 'mx-ten-principles',
    pillarId: 'pillar-strategy',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '某区域零售品牌在强敌环伺下原本凭借 15 家高复购核心门店稳步盈利。新任总监为了迅速做大“城市版图”，一年内分散兵力在 8 个陌生省份各开 1 家形象店，结果供应链拉断、现金流吃紧，连老根据地 15 家店的服务质量也大幅下滑。',
    prompt: '对照十大军事原则，这位总监犯下的最致命战略错误是？',
    steps: [
      { id: 'a', label: '把虚荣指标“占领城市版图数量”凌驾于核心目标“健康单店盈利与忠实客户复购（有生力量）”之上，且违背了集中优势兵力逐片巩固原则', detail: '精准对应“以保守/夺取地方为主”而损耗自身有生力量的战略大忌。' },
      { id: 'b', label: '跨省开店数量还太少，应该一口气在 30 个省各开 1 家', detail: '在错误方向上继续摊薄兵力，加速崩盘。' },
      { id: 'c', label: '老门店的服务员太保守，不懂全国扩张的宏大格局', detail: '盲目扩张反怪基层守业者。' },
      { id: 'd', label: '品牌标志颜色不够醒目', detail: '完全未触及兵力分散与供应链拉断的本质。' }
    ],
    answer: 0,
    excludedIdx: [1, 2, 3],
    optionNotes: [
      '编者解读：揭示把“开店城市数量”虚荣指标凌驾于单店健康盈利与供应链承载力之上的战略错位。',
      '底线排除：在供应链已拉断、现金流吃紧时加码到 30 省铺摊子，必然加速资金链崩盘。',
      '底线排除：把总部盲目摊薄资源导致的服务滑坡甩锅给老门店一线员工，颠倒因果。',
      '底线排除：将供应链与现金流危机归因于品牌标志颜色，完全偏离经营实质。'
    ],
    explanation: '十大军事原则警示我们：丧失有生力量（现金流与核心运营能力）去换取虚荣地盘，最终人地皆失；唯有在局部市场集中 2-6 倍资源吃透做稳，再波浪式外拓，方能长盛。',
    sourceRef: '《目前形势和我们的任务》十大军事原则'
  },
  {
    id: 'q-fp-cd-13',
    topicId: 'mx-new-democracy',
    pillarId: 'pillar-united',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'prediction',
    difficulty: 3,
    scenario: '一座工业基础薄弱的欠发达县城规划十年发展路径。方案甲主张直接跳过基础技能培训与农业加工，借债百亿强建“世界级元宇宙金融中心”；方案乙主张永久停留在原始自给农耕状态拒绝一切现代技术。',
    prompt: '借鉴《新民主主义论》“阶段论与连续论统一”的顶层规划思维，这两种方案共同违背了什么原则？',
    steps: [
      { id: 'a', label: '方案甲极富远见，只要喊出顶级概念就能跨越一切生产力阶段', detail: '陷入超越客观发展阶段的“毕其功于一役”空想。' },
      { id: 'b', label: '方案乙最稳妥，永远不冒任何变化风险', detail: '陷入停滞僵化的保守主义。' },
      { id: 'c', label: '二者均脱离当地所处的真实发展阶段：科学路线应立足当前禀赋分步递进（先做强特色农产品精深加工与职业教育夯实基础，再衔接数字与绿色产业升级）', detail: '尊重客观阶梯、分步衔接，既不超越阶段蛮干也不安于现状停滞。' },
      { id: 'd', label: '县城发展只需照搬国际一线大都市的五年规划文件原文即可', detail: '典型脱离本地约束的教条照搬。' }
    ],
    answer: 2,
    excludedIdx: [0, 1, 3],
    optionNotes: [
      '底线排除：工业基础薄弱却借债百亿强建“世界级元宇宙金融中心”，严重透支地方财政底线且脱离产业承载力。',
      '底线排除：永久停留在原始自给农耕状态、排斥一切现代技术与教育升级，会固化落后并加剧人口外流。',
      '编者解读：尊重当地要素禀赋与发展阶梯，先夯实特色农加工与职业教育第一步，再有序衔接绿色与数字升级。',
      '底线排除：直接照搬国际一线大都市规划原文，忽视本地人口、财力与产业约束。'
    ],
    explanation: '《新民主主义论》深刻揭示了尊重历史发展阶段的重要性：任何系统跃迁都必须先走实“第一步”积累基础条件，再自然衔接“第二步”升级，切忌跨越阶梯空想或固步自封。',
    sourceRef: '《新民主主义论》“两步走”思想'
  },
  {
    id: 'q-fp-cd-14',
    topicId: 'mx-work-methods',
    pillarId: 'pillar-governance',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 2,
    scenario: '某部门季度例会上，负责人一口气布置了 9 项“头等大事”，宣称“9 项全部都是第一优先级，月底全部必须拿满分”。结果各小组疲于应付，互相争抢共享测试环境，月底 9 项全线延期。',
    prompt: '运用《党委会的工作方法》“弹钢琴”原则，该团队陷入瘫痪的根本矛盾在于？',
    steps: [
      { id: 'a', label: '团队成员加班时长不够，应实行全员通宵制', detail: '用透支人力掩盖管理层的优先级失职。' },
      { id: 'b', label: '“所有事都是第一优先级”等于没有优先级，犯了“十个指头同时按下去不成调子”的节奏失控病，丧失了清晰中心工作', detail: '准确指出多任务并发失序的领导方法根因。' },
      { id: 'c', label: '应当以后每次例会只布置 1 件事，其余配套事务全部停摆', detail: '走向“只动一指、其余九指僵死”的另一极端。' },
      { id: 'd', label: '测试环境太小，只要无限扩容服务器即可自动解决管理混乱', detail: '未解决目标冲突与节奏失调。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：用全员通宵制透支团队健康来掩盖管理层未能排定优先级的失职，违背基本管理与劳保底线。',
      '编者解读：指出“9 项全第一优先级”实质是丧失中心工作与节奏协同，导致共享资源争抢和全线延期。',
      '底线排除：每次例会只做 1 件事而让其余配套事务彻底停摆，从平均主义滑向僵化单线程。',
      '底线排除：幻想靠无限扩容服务器替代优先级取舍与排期管理，未触及冲突根源。'
    ],
    explanation: '“弹钢琴”要求每一阶段明确 1-2 项核心主旋律（中心工作），其余任务按节拍错峰配合，并“胸中有数”核算资源上限，才能弹出和谐高效的乐章。',
    sourceRef: '《党委会的工作方法》第七条“学会‘弹钢琴’”'
  },
  {
    id: 'q-fp-cd-15',
    topicId: 'mx-ten-relationships',
    pillarId: 'pillar-governance',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 3,
    scenario: '某大型高校为冲击世界排名，连续五年将 95% 的资源与职称名额全部倾斜给高影响因子论文团队，大幅削减本科基础教学经费与实验工程师待遇。五年后论文数量暴涨，但本科生基础薄弱、实验平台维护人才流失殆尽，前沿课题反而因缺少可靠实验支撑陷入瓶颈。',
    prompt: '用《论十大关系》多目标动态权衡模型诊断，该高校遭遇反噬的深层机理是？',
    steps: [
      { id: 'a', label: '科研激励力度还不够极端，应该把 100% 经费都给论文团队', detail: '继续单极冒进将彻底摧毁人才培养与实验底座。' },
      { id: 'b', label: '犯了类似片面发展重工业而抽干农业轻工业的“单极失衡”错误——抽干本科生源基础与实验支撑生态，最终反噬科研本身的可持续造血能力', detail: '深刻洞察强耦合子系统间“互为条件、失衡反噬”的帕累托规律。' },
      { id: 'c', label: '高校应该彻底取消前沿科研，只保留本科讲课', detail: '从一端滑向另一端单极化。' },
      { id: 'd', label: '说明任何绩效考核制度都没有用，应该全面取消评估', detail: '因评价指标失衡而否定科学治理本身。' }
    ],
    answer: 1,
    excludedIdx: [0, 3],
    optionNotes: [
      '底线排除：将 100% 资源倾倒向单一论文指标会彻底摧毁本科培养与实验支撑底座，加剧系统枯竭。',
      '编者解读：精准剖析本科教学、实验工程梯队与前沿科研之间的强耦合关系——单极抽血终将反噬科研自身造血能力。',
      '对照视角：完全取消前沿科研转向纯教学型定位虽是一种特定院校的差异化路径，但对本案已投入科研体系的综合性大学而言属于从一端摆向另一端的过度纠偏。',
      '底线排除：因考核指标失衡便彻底否定一切评估机制，放弃科学治理与质量底线。'
    ],
    explanation: '《论十大关系》揭示的逆向赋能规律在教育与科研生态中同样成立：本科教学、实验工程梯队与前沿科研互为根脉，单极抽血必然触发系统瓶颈。',
    sourceRef: '《论十大关系》第一、三、四大关系'
  },
  {
    id: 'q-fp-cd-16',
    topicId: 'mx-internal-contradictions',
    pillarId: 'pillar-governance',
    kind: 'contradiction_diag',
    mode: 'editorial',
    fpDim: 'scaling',
    difficulty: 3,
    scenario: '某科技公司内部论坛上，数十名一线工程师联名发帖批评新推行的考勤打卡规则与研发夜间弹性工作节律冲突。管理层震怒，未做调研便将带头发帖的三名骨干定性为“煽动对抗公司”，直接发出严厉违纪警告，结果引发全研发中心士气雪崩、核心人才集体离职。',
    prompt: '依据《关于正确处理人民内部矛盾的问题》，管理层酿成严重危机的关键误判在于？',
    steps: [
      { id: 'a', label: '惩罚太轻，应该当场开除全部联名发帖的工程师', detail: '继续激化对抗，彻底摧毁组织信任。' },
      { id: 'b', label: '彻底混淆了两类不同性质的矛盾——把根本利益一致的“内部制度适配分歧”（非对抗性矛盾）错判为敌我对抗，用粗暴压制替代对话调适，亲手促使矛盾性质转化激化', detail: '精准击中“错判矛盾性质并误用解决手段”的治理死穴。' },
      { id: 'c', label: '说明公司以后不应该允许员工在内部拥有任何发声渠道', detail: '堵塞言路只会让潜伏矛盾在沉默中蓄积更大爆发。' },
      { id: 'd', label: '研发人员天然不能接受任何管理制度，应实行无政府自由散漫', detail: '将反对僵化考勤曲解为反对一切规则。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：对合理反映工作节律冲突的联名员工一律开除，严重违背劳动法精神与基本组织信任底线。',
      '编者解读：点破危机根源在于将内部制度适配分歧错判为对抗性冲突，用高压惩戒取代协商调适。',
      '底线排除：关闭内部发声渠道只会令问题转入地下蓄积，最终引发更剧烈的人才流失或突发危机。',
      '底线排除：把反对僵化打卡制度曲解为“反对一切管理规则”，属偷换概念的稻草人归因。'
    ],
    explanation: '非对抗性内部矛盾必须用民主讨论、利益微调与“团结—批评—团结”方法解决；一旦管理层错用对抗性压制手段，反而会把本可和平化解的问题人为推向决裂。',
    sourceRef: '《关于正确处理人民内部矛盾的问题》第一节'
  },

  // ==================== B. practice_audit（调查研究与本本主义排雷 · 16 题） ====================
  {
    id: 'q-fp-pa-1',
    topicId: 'mx-oppose-bookism',
    pillarId: 'pillar-philosophy',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '新任区域负责人走马上任第一天，没去过一个基层站点，只翻了半小时总部下发的《标准运营宝典》，就在全员大会上严厉批评本地团队“未严格对照宝典第 14 页执行”，并下令明天起一字不差照抄执行。',
    prompt: '对这一决策行为进行“反本本主义排雷审计”，其最致命的认识论漏洞是？',
    steps: [
      { id: 'a', label: '负责人记错了宝典页码，只要核对清楚页码就行', detail: '未触及脱离本地实际的本质问题。' },
      { id: 'b', label: '典型“唯上唯书不唯实”的本本主义：跳过实地调研核验本地边界条件，把一般参考手册当作脱离具体语境的绝对教条', detail: '精准识别“没有调查就发号施令”的教条地雷。' },
      { id: 'c', label: '说明总部编制的任何标准手册都是废纸，以后一律不得参考', detail: '走向否定间接经验的另一极端。' },
      { id: 'd', label: '负责人说话语气不够温和，只要微笑着下令照抄就没问题', detail: '只改情绪不改思想路线，照样脱离实际。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：问题根源不是记错页码，而是未经调研核验便把通用手册当成脱离本地约束的绝对命令。',
      '编者解读：精准排雷“唯上唯书不唯实”的典型本本主义——上级标准须与一线实情结合才能真正落地。',
      '底线排除：据此宣称总部手册全是废纸、一律不得参考，走向否定成熟间接经验的另一极端。',
      '底线排除：只改说话语气不改调研缺位，照样会因脱离实际导致执行走形。'
    ],
    explanation: '《反对本本主义》明确指出：“盲目地表面上完全无异议地执行上级的指示，这不是真正在执行上级的指示，这是反对上级指示或者对上级指示怠工的最妙方法。”必须先调研本地实情再结合落地。',
    sourceRef: '《反对本本主义》第五节'
  },
  {
    id: 'q-fp-pa-2',
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某消费品团队连续推出三款新品全部滞销，每次复盘会大家都很勤快地列出了 30 条零碎现象（“天气热”“快递慢”“包装偏绿”“某博主没转发”），但从未提炼用户真实购买动机与价格带模型，第四款新品依然靠拍脑袋上线。',
    prompt: '依据《实践论》审计该团队的复盘盲区，它陷入了哪一认识论陷阱？',
    steps: [
      { id: 'a', label: '陷入“教条主义”，理论模型过于高深抽象', detail: '恰恰相反，该团队根本没有上升到理性规律层面。' },
      { id: 'b', label: '停留在碎片化感性材料的低水平重复（经验主义），缺失“去粗取精、去伪存真、由此及彼、由表及里”向理性认识的第一次飞跃', detail: '精准定位只罗列现象不抽象本质规律的认知断层。' },
      { id: 'c', label: '滞销纯属运气不好，只要盲目推出一百款总有一款撞大运', detail: '放弃认识客观规律的赌博心态。' },
      { id: 'd', label: '说明复盘毫无意义，以后失败了直接忘掉往前看即可', detail: '彻底斩断认识螺旋的反馈机制。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：诊断方向相反——该团队恰恰缺乏抽象模型与规律提炼，而非理论过于高深。',
      '编者解读：指出停留在零碎现象罗列、缺失理性抽象与因果建模的经验主义断层。',
      '底线排除：将连续三次滞销归因于运气并靠盲目撒网赌概率，放弃认识客观市场规律。',
      '底线排除：彻底取消复盘会斩断纠错反馈回路，令同类失误不断重演。'
    ],
    explanation: '《实践论》指出：感觉只解决现象问题，理论才解决本质问题。把三十条零散现象堆在一起却不追问内在因果结构，即使试错十次也难以实现认知跃迁。',
    sourceRef: '《实践论》感性与理性飞跃论述'
  },
  {
    id: 'q-fp-pa-3',
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 3,
    scenario: '某咨询报告分析两家亏损企业：甲企业因核心技术落后于时代被淘汰，乙企业因过度举债扩张导致短期流动性断裂但产品供不应求。报告未做区分，对两家开出完全相同的“裁员 40%+全线砍研发”药方。',
    prompt: '从《矛盾论》矛盾特殊性视角审计该报告，其根本方法论错误是？',
    steps: [
      { id: 'a', label: '药方省时省力，体现了高度标准化咨询效率', detail: '把千篇一律的懒政包装成标准化。' },
      { id: 'b', label: '违背“不同质的矛盾只有用不同质的方法才能解决”原则：甲企业需技术重构或转型，乙企业需债务重组保核心产能，一刀切砍研发反而会杀死乙企业生命线', detail: '精准排雷“用通用模版掩盖矛盾特殊性”的教条诊断。' },
      { id: 'c', label: '两家企业亏损原因本质相同，都是员工不够努力', detail: '用笼统归因掩盖截然不同的底层结构矛盾。' },
      { id: 'd', label: '应该给两家企业都统一贷款十亿元解决一切问题', detail: '换一种同样无视矛盾特殊性的一刀切方案。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把无视病因差异的一刀切裁员包装为“标准化效率”，违背专业咨询勤勉尽责底线。',
      '编者解读：区分技术过时（甲）与短期流动性危机（乙）两类异质矛盾——对供不应求的乙企业盲目砍研发会自毁生命线。',
      '底线排除：把截然不同的技术与财务结构矛盾笼统甩锅为“员工不够努力”，掩盖真实症结。',
      '底线排除：不看偿债能力与业务前景一律贷款十亿，同样犯了无视矛盾特殊性的盲目一刀切错误。'
    ],
    explanation: '《矛盾论》反复强调“具体问题具体分析”是马克思主义的活的灵魂。忽视甲乙两企业截然不同的矛盾质性而套用统一裁员公式，必然开错致命药方。',
    sourceRef: '《矛盾论》第三节“矛盾的特殊性”'
  },
  {
    id: 'q-fp-pa-4',
    topicId: 'mx-classes-analysis',
    pillarId: 'pillar-investigation',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某社区公益项目筹备期，项目组仅在工作日上午 10 点采访了小区广场上正在散步的 20 位退休老人，便得出“全小区居民最急需扩建棋牌室、完全不需要夜间儿童托管与充电桩”的调研结论。',
    prompt: '对这份调研报告进行采样偏差审计，最核心的排雷结论是？',
    steps: [
      { id: 'a', label: '20 人样本已经足够多，结论完全代表全小区民意', detail: '典型的“幸存者/时空抽样偏差”，遗漏了绝大多数上班族与青年家庭。' },
      { id: 'b', label: '采样时空严重单一导致阶层与群体结构失真——必须按年龄、职业与作息分层（涵盖双职工家庭、租户、老人与商户）开展多时段调查，还原完整群体诉求图谱', detail: '直击未做结构分层导致的“以偏概全”调研地雷。' },
      { id: 'c', label: '以后调研不要采访老年人，只采访年轻人即可', detail: '从一个抽样偏见跳到另一个抽样偏见。' },
      { id: 'd', label: '直接取消所有社区调研，由项目经理凭自己喜好决定建什么', detail: '退回主观拍板。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：工作日上午 10 点广场采样结构性遗漏了上班族与双职工家庭，20 人样本不能代表全小区。',
      '编者解读：直指时空单一导致的抽样偏差，明确应按年龄、职业与作息分层开展多时段调查。',
      '底线排除：走向“只采年轻人不采老人”的反向抽样偏见，依然无法还原完整社区诉求。',
      '底线排除：取消社区调研改由项目经理主观拍板，违背公益项目服务居民的基本原则。'
    ],
    explanation: '《中国社会各阶级的分析》与《反对本本主义》都要求调研必须覆盖全部相关社会阶层，避免因采样时空单一把局部群体的声音误当成全体民意。',
    sourceRef: '《中国社会各阶级的分析》《反对本本主义》'
  },
  {
    id: 'q-fp-pa-5',
    topicId: 'mx-hunan-peasant',
    pillarId: 'pillar-investigation',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某政策评估小组受命考察一项基层乡村产业试点。小组未进一个农户家门，只在县城宾馆听取了三位与试点存在竞争关系的旧经销商的一面之词，便迅速撰写报告定性试点“乱象丛生、糟得很”。',
    prompt: '对照《湖南农民运动考察报告》的实证规范，该评估报告最严重的失实根源是？',
    steps: [
      { id: 'a', label: '在县城宾馆开会环境安静，有利于客观冷静思考', detail: '脱离现场的“闭门听偏词”恰恰是失实根源。' },
      { id: 'b', label: '既未亲赴田野核验一手事实，又单方面采信利益受损旧势力的片面口径，缺乏多方交叉印证与实地查账', detail: '一针见血拆穿“脱离现场+利益单一信源”的双重排雷点。' },
      { id: 'c', label: '应该把报告字数扩写到五万字以增强权威感', detail: '以篇幅堆砌掩盖信源失真。' },
      { id: 'd', label: '今后任何评估只需听取试点负责人的单方面自夸即可', detail: '滑向另一种单一信源偏差。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：留在宾馆回避田野现场却只听片面陈述，违背政策评估客观取证的基本底线。',
      '编者解读：揭露“未赴现场核查 + 仅采信存在利益冲突的单一信源”双重失实根源。',
      '底线排除：靠扩充字数粉饰缺乏一手证据的报告，属于以形式掩盖失真。',
      '底线排除：改为只听试点负责人自夸同样落入单一利益信源陷阱，评估须多方交叉核验。'
    ],
    explanation: '当年毛泽东面对满城风雨的“糟得很”论调，没有轻信传言，而是步行 32 天深入湘中五县实地核查每一件实事。真正的调查必须交叉核验正反多方信源并以现场事实为准。',
    sourceRef: '《湖南农民运动考察报告》'
  },
  {
    id: 'q-fp-pa-6',
    topicId: 'mx-xunwu-survey',
    pillarId: 'pillar-investigation',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '上级派人考察某镇帮扶成效，镇里提前一周规划好“精品参观路线”：把全镇唯一获得巨额补贴的示范村粉刷一新，沿途安排背熟台词的村民接受采访。考察组坐中巴绕了一圈赞不绝口，回去便要求全县照搬该村高投入模式。',
    prompt: '用“解剖麻雀”方法论对本次考察进行排雷，它踩中了哪颗最典型的地雷？',
    steps: [
      { id: 'a', label: '踩中“盆景麻雀”地雷——只看被特殊补贴粉饰的不可复制特例，既未随机抽查普通村庄，也未核算真实投入产出账目，盲目推广必致全县财政失血', detail: '精准揭露“看盆景、不看账本、不查普通样本”的调研失真。' },
      { id: 'b', label: '示范村既然很漂亮，说明全县其他五十个村也自然能无成本复制', detail: '忽视隐藏的巨额财政特供前提条件。' },
      { id: 'c', label: '说明“解剖麻雀”方法本身已经过时，只能靠卫星遥感', detail: '把执行中的形式主义归罪于方法论本身。' },
      { id: 'd', label: '只需在示范村多拍几张合影就能让报告更具说服力', detail: '加重形式主义。' }
    ],
    answer: 0,
    excludedIdx: [1, 2, 3],
    optionNotes: [
      '编者解读：一针见血拆穿“盆景麻雀”陷阱——忽略巨额特供补贴前提而全县照搬，必然引发不可持续的财政透支。',
      '底线排除：忽视特供资金约束并假设普通村可无成本复制，违背基本财务常识。',
      '底线排除：把路线造假与不查账本归罪于“解剖麻雀”方法论本身，开错药方。',
      '底线排除：在示范村多拍合影只会加重形式主义，丝毫不能增强证据效力。'
    ],
    explanation: '“解剖麻雀”的灵魂是选“真麻雀”（普通、典型、有代表性）并算清真实收支账；把巨额堆出来的“人工盆景”当成普遍样板推广，必然酿成灾难。',
    sourceRef: '《寻乌调查》《兴国调查》方法论反思'
  },
  {
    id: 'q-fp-pa-7',
    topicId: 'mx-rural-prefaces',
    pillarId: 'pillar-investigation',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '一位主管到基层开座谈会，刚坐下便先滔滔不绝讲了四十分钟自己对当前问题的“三大英明判断”，最后留五分钟问大家：“我刚才分析得对不对？大家补充几句吧。”全场鸦雀无声，随后人人点头称是。',
    prompt: '依据《〈农村调查〉的序言和跋》审计这场座谈会，为什么它完全采集不到有效信息？',
    steps: [
      { id: 'a', label: '因为基层员工语言表达能力太差，不善于补充发言', detail: '将沟通压抑错误甩锅给基层。' },
      { id: 'b', label: '主管带着“钦差大臣”架子先定调子，触发了强烈的权威暗示与确认偏误，彻底封死了群众说真话的心理安全空间', detail: '直击“先入为主定调子”扼杀真实反馈的心理学与组织学根因。' },
      { id: 'c', label: '因为会议时间太短，应该让主管再多讲两小时', detail: '进一步加剧一言堂。' },
      { id: 'd', label: '说明调查会形式本身无效，以后永远不要开座谈会', detail: '否定有效工具，未修正错误姿态。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把权威压抑下没人敢说真话的局面归咎于基层表达能力差，掩盖领导姿态问题。',
      '编者解读：直击“先定调子再让附和”触发权威暗示与确认偏误、扼杀真实反馈的机制根因。',
      '底线排除：让主管多讲两小时只会进一步强化一言堂，彻底封死信息上行通道。',
      '底线排除：因主持方式失当而永久废除座谈会，属于错把执行偏差当工具失效。'
    ],
    explanation: '毛泽东警告最忌“下车伊始，哇啦哇啦发议论、提意见”。真正的调查会应当主管少说多听、先提开放问题、虚心记录异见，绝不可先定基调逼人附和。',
    sourceRef: '《〈农村调查〉的序言和跋》'
  },
  {
    id: 'q-fp-pa-8',
    topicId: 'mx-reform-study',
    pillarId: 'pillar-party',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某团队为了证明自己“重视学习”，规定每人每月必须交 5000 字经典读后感，并在绩效里按字数排名。半年后大家纷纷复制粘贴网上的标准摘要凑字数，而团队反复出现的生产事故却无人去读过往事故复盘档案。',
    prompt: '对照《改造我们的学习》，这种“学习考核”机制的根本排雷点是？',
    steps: [
      { id: 'a', label: '字数要求还不够高，应提高到每月两万字手抄', detail: '用更大负荷强化形式主义。' },
      { id: 'b', label: '把学习变成了脱离现实问题、追求表面字数指标的“无的放矢”形式主义，完全背离了“围绕解决真实难题去研究现状、历史与理论”的实事求是学风', detail: '精准指出评价指挥棒偏离“有的放矢”的根因。' },
      { id: 'c', label: '说明员工天生厌恶学习，应当取消所有学习活动', detail: '放弃建设真正的问题导向学习机制。' },
      { id: 'd', label: '只需购买更昂贵的查重软件严抓抄袭即可彻底解决问题', detail: '仍停留在管制文字凑数层面，未把学习锚定到真实事故改进上。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把任务加码到每月两万字手抄，只会制造更大规模的时间浪费与形式主义内耗。',
      '编者解读：点破考核指挥棒错将字数当成果、脱离真实生产事故复盘的“无的放矢”病灶。',
      '底线排除：取消一切学习机制会削弱团队长期演进能力，正确做法是将学习锚定真实难题。',
      '底线排除：花钱买查重软件严抓文字抄袭仍停留在管制凑字数表层，未触及学用脱节本质。'
    ],
    explanation: '《改造我们的学习》强调以解决实际问题为中心考核学习成效：能用理论剖析历史事故根因、拿出有效改进方案，远胜过一万字空洞的“墙上芦苇”读后感。',
    sourceRef: '《改造我们的学习》'
  },
  {
    id: 'q-fp-pa-9',
    topicId: 'mx-correct-ideas',
    pillarId: 'pillar-philosophy',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某软件团队做了一个精妙的推荐算法理论推导，数学证明严丝合缝。负责人信心满满地宣布“逻辑上已经 100% 证明正确，不必做小流量 A/B 灰度实测，直接全量发布”，结果上线两小时服务器延迟暴涨导致大面积超时。',
    prompt: '依据《人的正确思想是从哪里来的？》，该负责人的盲区在于忽略了哪一关键环节？',
    steps: [
      { id: 'a', label: '忽略了数学公式字体的排版美观度', detail: '无关痛痒。' },
      { id: 'b', label: '把头脑与纸面的“逻辑自洽”误当成真理终极证明，跳过了“精神变物质”的小步实践检验飞跃，未能在真实高并发环境下暴露延迟约束', detail: '精准命中认识论“第二次飞跃不可省略”的工程铁律。' },
      { id: 'c', label: '说明一切理论推导和数学建模都毫无用处', detail: '因省略实测而否定理性抽象的价值。' },
      { id: 'd', label: '服务器硬件太差，跟算法设计理念毫无关系', detail: '割裂算法与真实物理运行约束。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：公式排版美观度与高并发生产延迟毫无关系。',
      '编者解读：阐明纸面逻辑自洽不能替代真实环境灰度实测——“第二次飞跃”是工程发布不可逾越的检验关。',
      '底线排除：因跳过灰度出事故就全盘否定数学建模与理论推导，滑向反智经验主义。',
      '底线排除：将算法高复杂度带来的延迟风险全盘推给硬件，割裂设计与真实运行约束。'
    ],
    explanation: '任何理性推导都暗含理想化假设，唯有放到真实物理与生产环境中经受“精神变物质”的实测检验（如灰度实验），才能验证真伪并修正隐藏漏洞。',
    sourceRef: '《人的正确思想是从哪里来的？》'
  },
  {
    id: 'q-fp-pa-10',
    topicId: 'mx-gutian',
    pillarId: 'pillar-party',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '一个跨部门攻坚小组号称推行“绝对扁平民主”：哪怕是一次微小的接口命名修改或紧急线上止血，都必须召开全员 30 人会议逐一表决全票通过才能执行。结果每次线上故障都错过黄金止血期，小组很快解散。',
    prompt: '对照《关于纠正党内的错误思想》（古田决议），这种组织失灵属于哪种典型病灶？',
    steps: [
      { id: 'a', label: '属于典型的“极端民主化”——混淆了战略议事的民主讨论与高压执行期的集中指挥，用无休止形式表决瓦解了组织行动效率', detail: '精准识别古田决议剖析的“极端民主化”组织病灶。' },
      { id: 'b', label: '属于“家长制专断”，因为没有把表决范围扩大到全公司三千人', detail: '诊断方向完全相反。' },
      { id: 'c', label: '说明团队以后应当彻底禁止一切民主讨论，永远一人独断', detail: '从极端民主化摆向另一极端专断。' },
      { id: 'd', label: '只是因为线上故障恰好发生在不凑巧的时间', detail: '用偶然借口掩盖制度设计硬伤。' }
    ],
    answer: 0,
    excludedIdx: [1, 2, 3],
    optionNotes: [
      '编者解读：精准识别“极端民主化”病灶——将重大议事的民主讨论误用于分秒必争的应急止血，瓦解行动效率。',
      '底线排除：将凡事 30 人全票表决反诊为“家长制专断”，与事实完全相反。',
      '底线排除：由极端表决跳向“彻底禁止民主讨论、永远一人独断”，违背健康组织议事与授权平衡。',
      '底线排除：把制度瘫痪导致的响应延误轻描淡写为“故障发生时间不凑巧”，回避结构问题。'
    ],
    explanation: '古田会议决议早在一百年前就深刻剖析了“极端民主化”从下面破坏组织行动力的危害：健康的组织必须在充分民主讨论基础上确立清晰的集中授权与应急指挥链。',
    sourceRef: '《关于纠正党内的错误思想》“关于极端民主化”节'
  },
  {
    id: 'q-fp-pa-11',
    topicId: 'mx-rectify-style',
    pillarId: 'pillar-party',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '一份呈报给一线操作工人的安全操作指南长达 80 页，通篇充斥着“多维赋能、底层抓手、生态闭环、颗粒度对齐”等晦涩黑话，按“甲乙丙丁一二三四”罗列了上百条抽象原则，却唯独没写清“机器冒烟时按哪个红色按钮”。',
    prompt: '用《反对党八股》“八大罪状”对这份指南做文风审计，最一针见血的诊断是？',
    steps: [
      { id: 'a', label: '写得极具专业格调，工人看不懂是因为工人水平不够', detail: '典型的“不看对象、装腔作势”官僚心态。' },
      { id: 'b', label: '集齐了“空话连篇、装腔作势、无的放矢不看对象、甲乙丙丁开中药铺”四大党八股通病——真正的好文档必须瞄准一线受众，用平实精准语言直指关键操作动作', detail: '精准排雷现代职场“黑话党八股”。' },
      { id: 'c', label: '只要把 80 页字体加粗并配齐华丽封面就能解决安全问题', detail: '用视觉包装掩盖内容空洞。' },
      { id: 'd', label: '应该再增加 40 页国内外安全哲学发展史作为前言', detail: '雪上加霜，进一步拖垮可读性。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：安全操作指南漏写紧急停机按钮却反怪一线工人水平低，严重违背安全生产与岗位责任底线。',
      '编者解读：用《反对党八股》直指职场黑话堆砌、不看受众对象的形式主义顽疾，要求文档精准直达操作动作。',
      '底线排除：只加粗字体和换封面而不补齐紧急处置步骤，无法消除任何现场安全隐患。',
      '底线排除：再塞入 40 页安全哲学史会彻底淹没关键操作指令，危及一线响应速度。'
    ],
    explanation: '《反对党八股》指出写文章、做文档必须先问“给谁看、解决什么问题”。堆砌黑话、开中药铺式罗列而不解决一线真实操作步骤，是对受众极不负责的形式主义。',
    sourceRef: '《反对党八股》'
  },
  {
    id: 'q-fp-pa-12',
    topicId: 'mx-serve-people',
    pillarId: 'pillar-party',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '一名入职仅半年的年轻测试员在公开评审会上，指出首席架构师主导的新方案存在严重的并发数据竞态漏洞。架构师觉得在众人面前丢了面子，脱口反驳“你才工作几天也敢质疑我的十年经验？先管好你自己的测试用例吧！”',
    prompt: '对照《为人民服务》的纠错原则审计架构师的反应，问题核心在于？',
    steps: [
      { id: 'a', label: '架构师维护权威很必要，新人确实不该在公开场合挑错', detail: '把个人面子置于系统安全与用户利益之上。' },
      { id: 'b', label: '违背了“不管是什么人，谁向我们指出都行，只要你说得对我们就改正”的公共价值准则，以资历权威压制真实技术预警，极易将小漏洞拖成线上大事故', detail: '精准揭露“看人下菜、护短遮丑”的组织免疫失灵。' },
      { id: 'c', label: '年轻测试员以后发现漏洞应该隐瞒不说以维持表面和谐', detail: '滋长明哲保身的自由主义，害人害己。' },
      { id: 'd', label: '应该立刻取消代码评审会以免伤和气', detail: '拆掉纠错防火墙。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：以资深权威和个人面子压制并发数据竞态漏洞预警，违背工程安全与职业伦理底线。',
      '编者解读：回归“以客观对错与系统安全为唯一尺度、不看资历深浅”的开放纠错准则。',
      '底线排除：鼓励新人发现高危漏洞隐瞒不报以维系表面和谐，将直接把隐患放大为线上事故。',
      '底线排除：为避免争执而取消代码评审会，等同于拆除研发质量防火墙。'
    ],
    explanation: '《为人民服务》给出了团队纠错的最高心法：因为大家共同服务于真实公共与产品价值而非个人面子，所以评判批评的唯一尺度是“说得对不对”，而非“提意见的人资历深不深”。',
    sourceRef: '《为人民服务》'
  },
  {
    id: 'q-fp-pa-13',
    topicId: 'mx-coalition-gov',
    pillarId: 'pillar-united',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某地方政府推出一项“数字乡村示范平台”工程，耗资数千万建成炫酷大屏，获得了多项行业包装大奖；但实地暗访发现，全县 90% 的农户既用不上该平台卖出一斤粮食，还要被迫花时间每天在手机上拍照打卡应付活跃度考核。',
    prompt: '用《论联合政府》提出的“生产力标准”对该项目进行实质性审计，结论应是？',
    steps: [
      { id: 'a', label: '既然拿了多项行业大奖、大屏数据漂亮，就证明项目非常成功', detail: '被虚荣指标与包装奖项蒙蔽。' },
      { id: 'b', label: '该平台不仅没有解放和发展农业生产力，反而以强制打卡增加了基层负担（束缚生产力），属于典型的脱离群众与实效的形式主义工程', detail: '用“是否真正解放生产力、惠及群众”硬尺度一剑穿破虚假包装。' },
      { id: 'c', label: '农户不爱打卡说明农民素质有待提高，应加强打卡罚款', detail: '颠倒主仆关系，用行政强制掩盖产品无用。' },
      { id: 'd', label: '说明一切乡村信息化探索都毫无必要，应彻底禁止科技下乡', detail: '把形式主义工程等同于真正惠农的实用技术。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：以包装奖项和大屏炫酷掩盖“90% 农户用不上反增负担”的事实，违背公共资金绩效底线。',
      '编者解读：以“是否解放生产力、惠及一线”作为穿透虚荣包装的硬审计标尺。',
      '底线排除：对无实际用途的打卡工具施以罚款强制推广，严重背离服务基层初衷。',
      '底线排除：把形式主义大屏等同于一切农业信息化探索，走向因噎废食。'
    ],
    explanation: '《论联合政府》提出检验一切政策与项目优劣的终极硬标尺：看它是束缚生产力还是解放生产力。凡是不能给一线创造真实价值、反增负担的“政绩大屏”，一审计便原形毕露。',
    sourceRef: '《论联合政府》生产力标准论述'
  },
  {
    id: 'q-fp-pa-14',
    topicId: 'mx-foolish-old-man',
    pillarId: 'pillar-united',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某创业团队开发一款早已被智能手机彻底取代的纯离线功能机配件，连续三年亏损且毫无市场需求。面对团队成员建议复盘转型的呼声，创始人拍案高喊“我们要发扬愚公移山精神，越没人买越要死磕十年！”',
    prompt: '对这种“伪愚公精神”进行方法论排雷，创始人曲解了《愚公移山》哪一根本前提？',
    steps: [
      { id: 'a', label: '创始人精神极其可嘉，只要坚持挖十年，功能机时代一定会奇迹回归', detail: '无视技术代际更替的客观规律，把固执当定力。' },
      { id: 'b', label: '《愚公移山》的坚持建立在“方向契合历史趋势、目标代表真实大众刚需”之上；脱离客观市场规律与群众真实需求去死磕过时方向，不是战略定力而是主观蛮干', detail: '精准划清“正确方向的长期主义”与“错误方向的沉没成本执念”界限。' },
      { id: 'c', label: '说明《愚公移山》精神在现代商业社会完全不适用，遇到任何困难都该立刻放弃', detail: '从一个极端走向轻言放弃的浮躁短视。' },
      { id: 'd', label: '只需要把配件价格涨价十倍就能自动扭亏为盈', detail: '脱离真实需求的无效幻想。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：技术代际更替已使功能机配件丧失真实市场需求，幻想“死磕十年自动回潮”违背商业现实。',
      '编者解读：划清“方向正确前提下的长期主义”与“无视客观规律的沉没成本执念”之间的边界。',
      '底线排除：由此得出“遇困难就应立刻放弃”的结论，抛弃了真正有价值的长期深耕定力。',
      '底线排除：对无人问津的过时产品涨价十倍只会进一步清零需求，属脱离市场常识的空想。'
    ],
    explanation: '愚公之所以能感动“上帝”（人民大众），是因为搬走眼前大山符合全村子孙的真实长远利益。离开实事求是的方向校验谈坚持，只会把宝贵生命浪费在错误赛道上。',
    sourceRef: '《愚公移山》适用边界与《实践论》'
  },
  {
    id: 'q-fp-pa-15',
    topicId: 'mx-peoples-dictatorship',
    pillarId: 'pillar-united',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某传统硬件企业在上一代产品大获成功后，进军全新云服务领域。核心高管团仍以“开国功臣”自居，拒绝聘请和倾听懂云原生架构的专业内行，坚持用当年管理流水线工厂的思维外行领导内行，两年烧光储备资金。',
    prompt: '对照1949年七届二中全会“两个务必”与《论人民民主专政》“向内行学习”警示，该企业触碰了哪颗致命暗雷？',
    steps: [
      { id: 'a', label: '触碰了“成功者傲慢+拒绝本领转换”暗雷：大胜之后失去谦虚谨慎，不懂装懂、拒绝拜新领域内行为师，用旧时代成功经验强行套用新战场', detail: '精准对应1949年西柏坡与建国前夜“两个务必”及“不懂不要装懂”历史警示。' },
      { id: 'b', label: '说明功臣团队永远不该拓展任何新业务，只需守着旧硬件等衰退', detail: '因怕犯错而放弃进化。' },
      { id: 'c', label: '云原生专家肯定不懂商业，还是老高管闭门拍板最可靠', detail: '固守路径依赖与外行傲慢。' },
      { id: 'd', label: '只是当年市场运气不好，与管理层学习态度无关', detail: '推卸认知懒惰之责。' }
    ],
    answer: 0,
    excludedIdx: [1, 2, 3],
    optionNotes: [
      '编者解读：以“两个务必”与“向一切内行学习”精准剖析大胜后路径依赖、不懂装懂导致跨代转型失败的根因。',
      '底线排除：因害怕跨界失误便主张守着旧硬件坐等衰退，放弃组织持续演进能力。',
      '底线排除：预设立场贬低新领域专业内行并坚持外行闭门拍板，违背科学决策原则。',
      '底线排除：将两年战略失察全盘推给“市场运气不好”，回避核心治理反思。'
    ],
    explanation: '毛泽东在1949年全国胜利前夜清醒指出“我们熟习的东西有些快要闲起来了”，告诫全党务必谦虚谨慎、向一切内行恭敬求学、不懂绝不装懂——这是跨越组织代际转型的生存铁律。',
    sourceRef: '七届二中全会报告与《论人民民主专政》'
  },
  {
    id: 'q-fp-pa-16',
    topicId: 'mx-yanan-talks',
    pillarId: 'pillar-governance',
    kind: 'practice_audit',
    mode: 'editorial',
    fpDim: 'falsification',
    difficulty: 2,
    scenario: '某科普教育产品团队设计面向中学生的物理启发课程，编剧与教研员从未旁听过一节真实中学课堂，也没访谈过任何中学生，而是照搬大学研究生教材目录，堆砌大量生僻希腊字母推导，结果上线后完课率不足 4%。',
    prompt: '对照《在延安文艺座谈会上的讲话》“为什么人”与“普及提高”原则，该课程失利的核心排雷点是？',
    steps: [
      { id: 'a', label: '中学物理本来就应该越晦涩越显得高级，完课率低是学生不够努力', detail: '脱离受众定位的孤芳自赏。' },
      { id: 'b', label: '未解决“为什么人”的定位且脱离中学生真实认知生活（“源”），企图脱离普及基础搞空中楼阁式的伪“提高”——应深入课堂贴近直觉体验，在普及基础上阶梯式提高', detail: '直击教育与内容产品脱离真实受众场景的根本误区。' },
      { id: 'c', label: '干脆删除全部科学原理，把课程改成纯段子娱乐短视频以追求 100% 完课率', detail: '放弃“在提高指导下普及”，滑向低俗迎合。' },
      { id: 'd', label: '只需要把讲师换成明星配音即可，课程内容一字不改', detail: '治标不治本，未解决认知阶梯断裂。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：面向中学生却照搬研究生推导、反责学生不够努力，违背教育产品“以学习者为中心”的基本定位。',
      '编者解读：指出脱离受众认知起点（源）搞空中楼阁式“提高”的误区，回归在普及基础上阶梯提高。',
      '底线排除：删除全部科学原理沦为纯段子娱乐，虽可能刷高表面完课率，却违背科普教育传授科学思维的底线。',
      '底线排除：内容一字不改仅换明星配音，无法修复认知阶梯断裂的结构硬伤。'
    ],
    explanation: '无论是文艺创作还是科普教育，都必须先深入目标受众的真实认知起点（源），把高深原理转化为可感知的阶梯，做到“普及基础上提高，提高指导下普及”。',
    sourceRef: '《在延安文艺座谈会上的讲话》'
  },

  // ==================== C. historical_transfer（历史条件与策略转化推演 · 16 题） ====================
  {
    id: 'q-fp-ht-1',
    topicId: 'mx-single-spark',
    pillarId: 'pillar-strategy',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '1927年大革命失败后，部分党内同志坚持照搬俄国十月革命“先占领彼得格勒等中心城市、再向农村辐射”的既定路径，接连发动中心城市暴动均遭惨重损失；而毛泽东转向湘赣边界罗霄山脉中段开辟井冈山根据地。',
    prompt: '从“历史条件改变引发策略转化”视角推演，为何同一套革命理想在俄国与中国必须走截然不同的空间路径？',
    steps: [
      { id: 'a', label: '因为俄国人喜欢城市，中国人只喜欢爬山', detail: '流于表面庸俗归因，毫无结构分析。' },
      { id: 'b', label: '因为俄国是资本主义工业占优且全国统治高度集中的帝国，而近代中国是半殖民地半封建农业大国、城市强敌重兵把守而农村军阀割据缝隙极大，条件差异决定了“农村包围城市”的历史必然', detail: '精准把握社会经济结构与敌人控制力分布两大硬条件差异。' },
      { id: 'c', label: '因为中心城市暴动在任何国家任何时代都永远不可能成功', detail: '把中国特殊经验教条化为放之四海而皆准的新教条。' },
      { id: 'd', label: '纯属秋收起义途中迷路后的偶然选择，毫无理论依据', detail: '低估了井冈山斗争到《星星之火，可以燎原》的深刻战略自觉。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把重大历史道路分化归结为民族性格好恶，属毫无结构依据的庸俗归因。',
      '编者解读：从工业化程度、统治集中度与城乡力量对比等硬结构条件解释为何须因地制宜走出农村包围城市新路。',
      '底线排除：把特定历史条件下的中国经验反手绝对化为“城市暴动在任何时代任何国家永不可能成功”，陷入新教条。',
      '底线排除：将深刻理论探索与井冈山实践贬为“迷路偶然”，不符合历史事实。'
    ],
    explanation: '策略是目标与具体历史条件的函数。当边界条件（城市敌强我弱 vs 农村统治薄弱且农民占绝大多数）截然不同时，死守外国成功模版必然碰壁，顺应本土结构条件创造新路方能突围。',
    sourceRef: '《星星之火，可以燎原》与《井冈山的斗争》'
  },
  {
    id: 'q-fp-ht-2',
    topicId: 'mx-war-strategy',
    pillarId: 'pillar-strategy',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '中央苏区前四次反“围剿”采取诱敌深入、大踏步后退再集中优势兵力运动歼敌，连战连捷；但到了1948年辽沈、淮海、平津三大战役时，人民解放军却转为大兵团攻坚与战略大决战，一举解放全中国。',
    prompt: '这种从“诱敌深入游击运动战”向“大兵团战略决战”的剧烈策略转换，验证了哪条核心辩证法规律？',
    steps: [
      { id: 'a', label: '说明早期诱敌深入的战术其实是错误的，一开始就该打大决战', detail: '脱离1930年代初红军仅数万人的悬殊兵力条件做历史倒推。' },
      { id: 'b', label: '战略战术不是一成不变的死教条，而随敌我兵力对比、装备水平、后方工业与群众基础等条件演化发生阶段跃迁——条件变了，打法必须随之转换', detail: '深刻阐明“战争规律是发展的，随历史条件跃迁而变阵”。' },
      { id: 'c', label: '说明三大战役后解放军完全抛弃了集中优势兵力原则', detail: '混淆了具体战术形态演变与底层优势配置原则的传承。' },
      { id: 'd', label: '变化仅仅是因为换了一批指挥员的个人性格偏好', detail: '忽视背后翻天覆地的客观力量对比转化。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：用 1948 年百万大军的条件倒推否定 1930 年代初数万红军诱敌深入的正确性，属脱离历史条件的后见之明谬误。',
      '编者解读：阐明作战打法随兵力对比、装备与根据地基础发生阶段跃迁的动态规律。',
      '底线排除：三大战役依然贯彻集中优势兵力各个歼敌原则，只是战术载体由小规模运动战升级为大兵团战役决战。',
      '底线排除：把宏观力量对比巨变简化为指挥员个人性格偏好，忽视决定性客观条件。'
    ],
    explanation: '《中国革命战争的战略问题》特别指出“战争情况的不同，决定着不同的战争指导规律，有时间、地域和性质的差别”。绝不可用幼年阶段的打法束缚壮年阶段，也不可用壮年阶段的打法透支幼年阶段。',
    sourceRef: '《中国革命战争的战略问题》第一章'
  },
  {
    id: 'q-fp-ht-3',
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '1937年七七事变爆发前，国内主要矛盾是国共代表的阶级对抗，党实行没收地主土地分配给农民的土地革命政策；全面抗战爆发后，党主动将“没收地主土地”调整为“减租减息、交租交息”，并在根据地政权推行“三三制”。',
    prompt: '这一重大历史策略转化的内在逻辑机制是？',
    steps: [
      { id: 'a', label: '说明党放弃了农民根本利益与最终历史理想', detail: '混淆了战略阶段策略调整与长远根本宗旨。' },
      { id: 'b', label: '因为中日民族矛盾跃升为压倒一切的主要矛盾，国内阶级矛盾退居次要服从地位；调整土地与政权政策是为了争取地主开明士绅与中间阶层共同抗日，凝聚最广泛民族统一战线', detail: '精准呈现“主要矛盾转换 → 统战边界重划 → 具体政策同步调适”的闭环逻辑。' },
      { id: 'c', label: '因为减租减息在所有历史时期都绝对优于彻底土地改革', detail: '无视后来解放战争爆发后主要矛盾再次转换、重新实行“耕者有其田”的历史演进。' },
      { id: 'd', label: '纯属临时应付舆论的口头姿态，并未真正执行', detail: '违背陕甘宁等抗日根据地扎实推行减租减息与三三制的真实史实。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：抗战期政策调整服从救亡大局且仍切实减轻农民负担，并非放弃农民根本利益。',
      '编者解读：清晰展示“主要矛盾切换（民族矛盾上升）→ 统战范围重划 → 具体政策调适”的历史闭环。',
      '底线排除：把阶段性策略绝对化为“在一切时期都优于彻底土改”，违背抗战胜利后依据新矛盾重行土改的史实。',
      '底线排除：抗日根据地扎实推行了减租减息与三三制政权建设，称其仅为口头姿态违背史实。'
    ],
    explanation: '当主要矛盾发生历史性切换，服务于旧阶段的具体政策必须果断微调以服从新阶段大局；而当1946年抗战结束、内战爆发，主要矛盾再度切换，土地政策又及时升级为“五四指示”和《中国土地法大纲》。',
    sourceRef: '《矛盾论》《论持久战》及抗战统战史实'
  },
  {
    id: 'q-fp-ht-4',
    topicId: 'mx-ten-principles',
    pillarId: 'pillar-strategy',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '1947年秋，解放战争进入战略反攻。面对从战略防御“内线作战”转向挺进中原“外线作战”的重大转折，有人担心离开老根据地依托风险太大、主张继续固守陕北山东老区等待敌人再次进攻。',
    prompt: '推演“挺进中原、把战争引向国民党统治区”这一历史策略转化的深层系统收益是？',
    steps: [
      { id: 'a', label: '毫无收益，纯粹是冒失孤军深入', detail: '只看到局部补给压力，看不到全国战略大棋盘。' },
      { id: 'b', label: '及时抓住敌军机动兵力枯竭的转折窗口，既减轻了老根据地沉重的人力物力消耗，又把战火烧到敌人腹心逼其回援，一举夺取全国战略主动权', detail: '精准推演攻守易势临界点的战略破局效应。' },
      { id: 'c', label: '只要离开老根据地，就再也不需要群众基础与后方补给', detail: '忽视开辟新根据地与统筹后方支援的同步布局。' },
      { id: 'd', label: '只是为了抢占几座无人防守的空城做宣传', detail: '背离歼灭有生力量的核心准则。' }
    ],
    answer: 1,
    excludedIdx: [2, 3],
    optionNotes: [
      '条件与代价（固守内线依托老区）：优势是补给线短、群众依托稳固、单次战役风险较低；但在 1947 年敌军机动兵力已现枯竭、老区人力物力长期透支的条件下，继续纯内线防守会丧失战略反攻窗口并被持续消耗拖累。',
      '条件与代价（挺进中原外线出击）：须承受初期无后方依托、补给艰苦与强敌合围的高战术风险，但在攻守易势临界点上，能把战火引向敌腹心、缓解老区压力并夺取全国战略主动权。',
      '底线排除：认为离开老区就不再需要群众基础与后方支援，违背人民战争与后勤保障基本规律（实际上挺进中原后立即着手开辟大别山等新根据地）。',
      '底线排除：把挺进中原曲解为抢占空城做宣传，违背以歼灭敌人有生力量为中心的军事原则。'
    ],
    explanation: '当力量消长越过相持拐点，如果思想仍停留在防御阶段不敢主动跃出外线，老根据地将被长期消耗拖垮。及时识别转折点果断转入战略进攻，是战略主动权的巅峰体现。',
    sourceRef: '《目前形势和我们的任务》第一节'
  },
  {
    id: 'q-fp-ht-5',
    topicId: 'mx-new-democracy',
    pillarId: 'pillar-united',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '近代中国思想界长期在“全盘西化”（彻底抛弃中国传统、全套照搬欧美制度）与“复古守旧”（盲目崇拜封建礼教、排斥现代科学与民主）两极间剧烈摇摆，始终未能找到现代化的自主支点。',
    prompt: '《新民主主义论》的文化战略转化如何打破这一百年二元死结，并可迁移至当代全球化竞争？',
    steps: [
      { id: 'a', label: '继续在“全盘照搬”与“闭关锁国”之间每隔十年轮流切换一次', detail: '陷入无休止的极端钟摆。' },
      { id: 'b', label: '确立“以我为主、消化吸收”的主体性辩证法：对外来先进文明批判性吸收（像咀嚼食物取营养），对传统文化剔除封建糟粕、继承民主精华，融铸现代民族科学大众文化', detail: '跳出非此即彼死结，建立开放而自主的文化与制度创新范式。' },
      { id: 'c', label: '宣布一切古代典籍与外国科技著作均无价值，从零重新发明全部知识', detail: '历史虚无主义与封闭盲动。' },
      { id: 'd', label: '只引进外国机器设备，完全拒绝学习任何现代科学方法论', detail: '重蹈晚清“洋务运动”只学皮毛不革体制的覆辙。' }
    ],
    answer: 1,
    excludedIdx: [0, 2],
    optionNotes: [
      '底线排除：在“全盘照搬”与“闭关锁国”两极间周期性剧烈摇摆，会持续摧毁制度与文化积累，属内耗死结。',
      '条件与代价（以我为主批判吸收）：甄别与转化的认知与组织成本较高、难以一蹴而就，但既能借用外来先进科学制度，又能守住自身文化根脉与自主创新能力。',
      '底线排除：否定一切人类既有文明成果、要求从零重新发明全部知识，属封闭盲动与历史虚无主义。',
      '条件与代价（只引硬件不学方法）：短期内落地快、触动既有观念与体制阻力最小；但长期代价是缺乏底层科学方法与自主研发能力，易陷入持续依附与代际落后。'
    ],
    explanation: '“以我为主、古今中西融通”是摆脱盲目崇外与狭隘排外的根本钥匙——无论在文化建设还是现代科技产业自主创新中，皆须在开放吸收中筑牢自身主体性。',
    sourceRef: '《新民主主义论》第十五节'
  },
  {
    id: 'q-fp-ht-6',
    topicId: 'mx-work-methods',
    pillarId: 'pillar-governance',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '毛泽东在读《旧唐书·魏徵传》《马周传》和《新唐书·刘洎传》时，高度赞叹贞观年间“房谋杜断”的互补协同与唐太宗纳谏，但也敏锐看到唐玄宗由开元虚心纳谏滑向天宝宠信奸佞的剧变。',
    prompt: '把这一历史镜鉴迁移转化为现代组织治理制度，最核心的制度跃升在于？',
    steps: [
      { id: 'a', label: '寄希望于每一代组织领导者都天生拥有圣人般永不变质的个人品格', detail: '重蹈古代人治兴衰周期律，缺乏制度冗余。' },
      { id: 'b', label: '把古代偶然的“明君个人纳谏”升级为现代可约束的集体制度（党委会工作方法：班长制、安民告示、问题摆上桌面、团结异见者与民主集中制），降低对单一领导人情绪的脆弱依赖', detail: '完成从“人治偶然开明”向“制度化集体纠错”的历史性转化。' },
      { id: 'c', label: '为防止领导变质，彻底取消任何负责人角色，让组织无序自转', detail: '走向极端无政府主义。' },
      { id: 'd', label: '模仿唐朝建立世袭门阀贵族制度来制约最高领导', detail: '倒退至封闭特权阶层。' }
    ],
    answer: 1,
    excludedIdx: [2, 3],
    optionNotes: [
      '条件与代价（依赖领导者个人开明）：决策链条短、顺境与创业初期执行效率高；但长期存在极高的“关键人脆弱性”，一旦领导者晚年变质或换届，纠错机制即刻失效。',
      '条件与代价（制度化集体议事与民主集中）：会前酝酿与透明讨论需付出一定协调时间成本，但能把纠错能力沉淀为组织常规机制，大幅降低对个人情绪与品格的单一依赖。',
      '底线排除：取消一切负责人角色放任无序自转，会导致权责真空与组织瘫痪。',
      '底线排除：退回世袭门阀贵族制衡，违背现代平等法治与任人唯贤底线。'
    ],
    explanation: '两《唐书》的盛衰对照证明：靠个人一时开明无法穿越周期，唯有将透明议事、会前酝酿、兼容异见与民主集中制度化，才能让组织长期保持清醒与纠错力。',
    sourceRef: '《党委会的工作方法》与《毛泽东评点二十四史·两唐书》互文'
  },
  {
    id: 'q-fp-ht-7',
    topicId: 'mx-ten-relationships',
    pillarId: 'pillar-governance',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '1950年代初新中国工业化起步时，因缺乏经验曾大量学习苏联高度集中的计划建设模式；但到1956年，毛泽东听取34个部委汇报后敏锐发现苏联片面重工业化、挖苦农民、中央捆死地方的严重弊病，遂作《论十大关系》。',
    prompt: '从“向先行者学习”到“以先行者为鉴自主创新”的策略转化中，最值得当代组织与国家迁移的方法论是？',
    steps: [
      { id: 'a', label: '起步时也绝不该学习任何先行者，应该从第一天就闭门造车', detail: '忽视起步期吸收成熟间接经验的加速价值。' },
      { id: 'b', label: '先行者模式一旦有效就应奉为永恒圣经，永不反思其副作用', detail: '陷入路径锁定与教条崇拜。' },
      { id: 'c', label: '在“借梯上楼”吸收先行者长处的同时，密切观测本地实践暴露出的结构副作用，及时“以之为鉴”动态纠偏，探索契合自身超大体量约束的多目标均衡路径', detail: '完整呈现“学习长处 → 实证察弊 → 自主迭代”的演进逻辑。' },
      { id: 'd', label: '发现先行者存在弊病后，连同其科学管理与基础工业技术一并彻底抛弃', detail: '倒洗澡水连孩子一起倒掉的极端反弹。' }
    ],
    answer: 2,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（从零闭门自主摸索）：可避免照搬外部模式的路径依赖，但在起步期缺乏基础经验时试错成本极高、追赶周期过长。',
      '条件与代价（长期照搬先行者范式）：初期导入快、减少摸索成本，但随着本地体量与约束差异显现，若不反思其结构副作用，会陷入严重路径锁定。',
      '条件与代价（借梯上楼+实证察弊+动态纠偏）：要求组织同时具备谦逊学习力与独立实证判断力，管理复杂度更高，但是超大体量系统实现自主跃迁的最稳健路径。',
      '底线排除：发现先行者模式存在弊端便连同其科学管理与基础工业技术一并彻底抛弃，属情绪化极端反弹，违背实事求是原则。'
    ],
    explanation: '《论十大关系》提出的“以苏为鉴”绝非封闭排外，而是高阶自主演进范式：一切民族与国家的长处都要学，但必须带着自己的问题意识有分析有批判地学。',
    sourceRef: '《论十大关系》第十大关系“中国和外国的关系”'
  },
  {
    id: 'q-fp-ht-8',
    topicId: 'mx-internal-contradictions',
    pillarId: 'pillar-governance',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '历史上，苏联在宣布建成社会主义后长期流行“社会主义社会无矛盾论”，结果1956年波匈事件爆发令各方措手不及；毛泽东1957年公开承认社会主义社会依然普遍存在基本矛盾与人民内部矛盾，并力图探索和平治理之道。',
    prompt: '将这一历史理论突破迁移到现代组织管理与公共治理中，其最深远的防危机价值在于？',
    steps: [
      { id: 'a', label: '既然组织达成大目标后依然有矛盾，说明一切改革与制度建设都徒劳无功', detail: '陷入虚无主义，误解了矛盾是推动系统持续演进的常态动力。' },
      { id: 'b', label: '破除“一劳永逸无冲突”的乌托邦幻想，承认即使在共同体内部也永恒存在利益摩擦与认知差异，从而提前建立制度化疏导、申诉对话与利益调节安全阀，防止小摩擦积累成大震荡', detail: '将矛盾常态观转化为前瞻性的制度安全阀设计。' },
      { id: 'c', label: '为了保持表面和谐，应当禁止报告任何内部矛盾与分歧', detail: '重蹈“无冲突论”掩耳盗铃的覆辙。' },
      { id: 'd', label: '刻意人为制造内部对立斗争以证明矛盾存在', detail: '严重歪曲“正确处理、化解矛盾、增进团结”的治理初衷。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把矛盾的常态性曲解为“制度建设徒劳无功”，陷入消极虚无主义。',
      '编者解读：承认共同体内部摩擦永续存在，正是主动设计法治化、民主化疏导安全阀的成熟治理起点。',
      '底线排除：禁止报告内部矛盾重蹈“无冲突论”覆辙，只会掩耳盗铃并放大突发震荡风险。',
      '底线排除：人为制造内部对立斗争严重违背“化解矛盾、增进团结”的治理初衷与伦理底线。'
    ],
    explanation: '承认矛盾的常态性并非悲观，恰恰是走向成熟治理的起点：只有正视共同体内部持续存在的利益与观念张力，才能主动安装法治化、民主化的调节安全阀。',
    sourceRef: '《关于正确处理人民内部矛盾的问题》'
  },
  {
    id: 'q-fp-ht-9',
    topicId: 'mx-correct-ideas',
    pillarId: 'pillar-philosophy',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '1937年抗战前夜毛泽东在延安写就长篇哲学专著《实践论》供高级干部系统研习；到1963年面向海量基层农村干部普及认识论时，他将宏大哲学体系凝练为仅一千三百余字、通俗晓畅的问答短文《人的正确思想是从哪里来的？》。',
    prompt: '这种“同一哲学内核在不同历史受众与传播条件下的表达转化”，对知识传播与组织赋能有何启示？',
    steps: [
      { id: 'a', label: '普及版因为字数短就一定肤浅低级，丧失了哲学价值', detail: '以篇幅和晦涩度衡量思想含金量的书斋偏见。' },
      { id: 'b', label: '高阶思想体系既需要严密厚重的学术母本（《实践论》），也需要随受众结构与传播场景转化为极简精准、可即时落地的“行动心法”（千字短文），实现思想穿透力的最大化', detail: '精准迁移“母本深耕 + 场景化凝练转译”的知识传播策略。' },
      { id: 'c', label: '以后所有哲学与科学著作都只准写一千字，禁止写长篇专著', detail: '取消了系统理论建构的深度母本。' },
      { id: 'd', label: '基层干部不需要懂任何哲学方法论，只要机械执行指令即可', detail: '轻视一线执行者的认知赋能。' }
    ],
    answer: 1,
    excludedIdx: [2, 3],
    optionNotes: [
      '条件与代价（仅保留学术长篇母本）：概念严密、论证完整，适合专业研究者深研；但直接面向海量一线基层传播时门槛过高，难以转化为即时行动心法。',
      '条件与代价（母本深耕+场景化分层转译）：需要作者与组织投入二次提炼成本并防范简化失真，但能兼顾理论深度与大规模一线穿透力。',
      '底线排除：以普及为由禁止撰写系统长篇专著，会抽空思想体系的学理根基。',
      '底线排除：认为基层无需懂方法论只需机械执行，否定一线实践者的主体判断力与赋能价值。'
    ],
    explanation: '由博返约、深入浅出是真正吃透第一性原理的标志：面向研究与深度研修用系统专著，面向广泛一线实践则凝练为直指要害的极简认知框架。',
    sourceRef: '《实践论》（1937）与《人的正确思想是从哪里来的？》（1963）互文'
  },
  {
    id: 'q-fp-ht-10',
    topicId: 'mx-gutian',
    pillarId: 'pillar-party',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '青年毛泽东曾读《曾文正公家书》佩服湘军自律实干，但湘军本质上依靠封建宗法乡谊、私人门生关系和赏银维系，太平天国后迅速腐化沦为军阀私产；而毛泽东在三湾改编与古田会议中创立了“支部建在连上”与思想建军。',
    prompt: '从组织演化史来看，古田会议相对于传统旧式军队（如湘军）实现的根本制度转化是？',
    steps: [
      { id: 'a', label: '只是把军服颜色和兵营口号换了新样式', detail: '停留在表层形式。' },
      { id: 'b', label: '把依赖“宗法私恩、乡党依附与金钱雇佣”的旧式依附型组织，彻底转化为由共同公共理想、平等官兵关系与基层组织网络驱动的现代使命型组织', detail: '揭示古田会议穿透千年旧军队周期律的制度革命意义。' },
      { id: 'c', label: '完全依靠提高军饷赏银十倍来维系忠诚', detail: '恰恰相反，红军在极端物质匮乏下反而爆发空前战斗力。' },
      { id: 'd', label: '照搬湘军“兵为将有”的私人隶属传统', detail: '与古田确立的党对军队绝对领导及官兵平等背道而驰。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：把三湾改编与古田会议的制度革命简化为换军服、改口号，完全忽视组织内核变革。',
      '编者解读：揭示从宗法乡谊与赏银依附转向共同使命、官兵平等与基层组织网络的现代制度跃迁。',
      '底线排除：红军在物质极度匮乏条件下依靠理想与纪律凝聚战斗力，“十倍军饷”与历史事实完全相反。',
      '底线排除：古田会议恰恰确立了党对军队绝对领导与废除封建依附，而非照搬湘军“兵为将有”。'
    ],
    explanation: '依靠私人乡谊与物质赏赐维系的组织，顺境易骄、逆境易散；唯有确立超越私利的公共使命感与扎根基层的民主组织肌体，团队才能在极端逆境中打不垮、拖不烂。',
    sourceRef: '《关于纠正党内的错误思想》与《青年读曾文正公家书》批注互文'
  },
  {
    id: 'q-fp-ht-11',
    topicId: 'mx-rectify-style',
    pillarId: 'pillar-party',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '1930年代初王明“左”倾教条主义占统治地位时期，党内对待持不同意见者实行“残酷斗争、无情打击”，造成巨大内耗与人才惨重损失；1942年延安整风总结惨痛教训，转为“惩前毖后、治病救人”的理性纠偏路线。',
    prompt: '将这一历史纠错范式转化迁移到现代创新型组织的复盘文化中，最核心的机制变化是？',
    steps: [
      { id: 'a', label: '从“出了错就严惩个人、互相揭短站队”的恐惧追责文化，转化为“彻底剖析系统错误根源（惩前毖后）+ 保护和帮助成员成长迭代（治病救人）”的高心理安全复盘文化', detail: '精准迁移“对事严密剖析、对人立足团结成长”的组织免疫机制。' },
      { id: 'b', label: '彻底取消一切批评与复盘，犯了多大错都一团和气互相表扬', detail: '滑向放弃原则、讳疾忌医的庸俗自由主义。' },
      { id: 'c', label: '只要把犯错的人全部迅速开除，系统就永远不会再出错', detail: '忽视制度与流程漏洞，换人后依然会重蹈覆辙。' },
      { id: 'd', label: '只允许领导批评下属，严禁下属指出系统设计问题', detail: '单向压制，丧失双向纠偏能力。' }
    ],
    answer: 0,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（对事严剖析+对人促成长）：需要管理者克制情绪追责冲动并具备系统根因分析能力，前期文化建设耗心血，但能同时守住质量严谨与团队敢于暴露问题的心理安全。',
      '条件与代价（取消批评一团和气）：短期人际气氛缓和、无表面冲突，但隐患被礼貌掩盖，终将酿成更大的系统事故。',
      '条件与代价（出错即严惩开除）：能快速向外界展示追责姿态、短期震慑明显，但在复杂创新型业务中极易诱发隐瞒报喜、互相甩锅与人才不敢担当。',
      '底线排除：只允许上级单向批评而严禁下属指出系统设计缺陷，违背双向纠偏与组织学习底线。'
    ],
    explanation: '“惩前毖后”保证对错误的解剖不打折扣、防止重犯，“治病救人”保证成员敢于坦诚暴露问题而非隐瞒甩锅——二者缺一不可，共同构筑高韧性学习型组织。',
    sourceRef: '《整顿党的作风》'
  },
  {
    id: 'q-fp-ht-12',
    topicId: 'mx-serve-people',
    pillarId: 'pillar-party',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '1917年二十四岁的毛泽东在泡尔生《伦理学原理》批注中推崇“精神之个人主义”与“大我小我”；到1939年《纪念白求恩》与1944年《为人民服务》，他已将其彻底升华为“毫不利己专门利人”与“完全彻底为人民服务”。',
    prompt: '追踪这段跨越二十余年的伦理思想演进，毛泽东对青年时期“主体性大我观”完成了怎样的创造性扬弃？',
    steps: [
      { id: 'a', label: '彻底否定了青年时期的主动奋斗精神，转向消极顺从宿命论', detail: '恰恰相反，奋斗与主体能动性始终一脉相承。' },
      { id: 'b', label: '保留并升华了青年期“拒绝庸俗苟且、在阻力中成大事、追求宏大人生意义”的精神烈度，同时剥离其早期个人英雄色彩，将抽象“宇宙大我”落脚为具象可感的“亿万人民根本利益”', detail: '清晰展现从青年新康德式主体伦理向人民立场实践伦理的辩证跃升。' },
      { id: 'c', label: '两者毫无关系，是完全割裂的两个世界观', detail: '忽视思想成长的连续性与内在扬弃脉络。' },
      { id: 'd', label: '放弃了对专业技能的追求，只强调抽象道德牺牲', detail: '忽略了《纪念白求恩》高度强调的“对技术精益求精”。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：毛泽东终生强调实践能动性与奋斗精神，从未转向消极顺从宿命论，与史实相悖。',
      '编者解读：勾勒青年时期主体精神烈度经社会变革洗礼、扬弃个人英雄色彩并落脚人民立场的思想演进脉络。',
      '底线排除：割裂青年批注与成熟期著作之间的内在扬弃联系，缺乏思想史连续视角。',
      '底线排除：《纪念白求恩》明确强调“对技术精益求精”，说其放弃专业追求不符合文本事实。'
    ],
    explanation: '把《伦理学原理》万字批注与“老三篇”对照研读，能清晰看见伟人思想并非凭空降世，而是在持续投身中国社会变革的实践中，将抽象大我升华为扎根人民的实践伦理。',
    sourceRef: '《〈伦理学原理〉批注》（1917-1918）与《为人民服务》（1944）互文'
  },
  {
    id: 'q-fp-ht-13',
    topicId: 'mx-coalition-gov',
    pillarId: 'pillar-united',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '1945年抗战胜利前夜，中共七大一面在《论联合政府》中高举和平、民主、团结建国大旗争取全国中间派与国际同情，一面保持高度清醒准备应对国民党顽固派可能发动的全面内战。',
    prompt: '这种“争取最好结果、做足最坏打算”的历史策略转化智慧，在复杂商业谈判与战略博弈中应如何正确迁移？',
    steps: [
      { id: 'a', label: '只要诚意提出和平合作方案，就可以立刻解散自身核心防御与备选预案', detail: '缺乏底线实力支撑的单方面善意极易遭对手撕毁协议。' },
      { id: 'b', label: '既然存在对方违约的可能，就干脆拒绝一切谈判与合作，直接全面对抗', detail: '失去道义高地与中间力量支持，陷入自我孤立。' },
      { id: 'c', label: '公开秉持最大诚意提出共赢方案以赢得道义与中间盟友，同时暗中夯实自身独立底盘与应急预案（B计划），确保无论合作达成或对方毁约均立于不败之地', detail: '精准迁移“道义主动 + 底线实力”两手准备的成熟博弈范式。' },
      { id: 'd', label: '在谈判中漫天要价、反复无常以制造混乱', detail: '摧毁自身公信力，吓跑所有中间伙伴。' }
    ],
    answer: 2,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（单方面解除防备示诚意）：可最大限度释放善意并节省备选预案维护成本；但在对手违约成本低、博弈高度不确定时，缺乏底线实力托底将面临毁约即崩盘的致命风险。',
      '条件与代价（拒绝谈判直接全面对抗）：彻底排除被对手欺骗偷袭的风险；但会主动让出合作道义高地、推走中间摇摆伙伴，使自身陷入高成本孤立消耗。',
      '条件与代价（诚意共赢方案+独立底盘B计划）：需同时投入资源维系谈判与备选方案，组织复杂度与双线成本更高，但在不确定博弈中进退有据、兼具道义与底线韧性。',
      '底线排除：在谈判中漫天要价、反复无常制造混乱，违背契约诚信底线，会迅速摧毁自身公信力与联盟基础。'
    ],
    explanation: '有底线实力兜底的善意才会被真正尊重，高举共赢大旗的博弈才能赢得中间多数。在高度不确定的战略十字路口，“两手准备”是最高级的风控。',
    sourceRef: '《论联合政府》与重庆谈判历史策略'
  },
  {
    id: 'q-fp-ht-14',
    topicId: 'mx-foolish-old-man',
    pillarId: 'pillar-united',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '毛泽东在读《战国策·触龙说赵太后》与创作《愚公移山》时，都高度注重如何跨越冰冷说教，用生动形象的故事与长远利害推演去唤醒人心、化解阻力、撬动大规模协作。',
    prompt: '将这一历史沟通与动员策略迁移到推动一项跨部门复杂变革中，最能撬动杠杆的做法是？',
    steps: [
      { id: 'a', label: '只群发一封枯燥的五千字行政命令邮件，要求各部门一周内必须服从', detail: '冷冰冰的强压只会引发敷衍与隐性抵制。' },
      { id: 'b', label: '先在小范围先锋试点做出看得见的成功样板（挖山示范），再用贴近各部门长远切身利益的生动案例沟通（触龙计深远），由点及面感召多数人主动加入共建', detail: '完美融合“先锋示范 + 长远利害共情 + 生态动员”三步杠杆。' },
      { id: 'c', label: '隐瞒变革的全部真实难度，许诺大家不用付出任何努力就能躺赢', detail: '虚假承诺一旦破灭将彻底丧失公信力。' },
      { id: 'd', label: '完全靠个人单打独斗把所有跨部门工作自己通宵干完', detail: '没有撬动“上帝”（大众协作），个人再拼也搬不走大山。' }
    ],
    answer: 1,
    excludedIdx: [2],
    optionNotes: [
      '条件与代价（自上而下行政命令强推）：启动速度最快、在合规红线或紧急止血事项中必要；但在跨部门复杂变革中单靠冷冰冰命令极易引发敷衍应付和隐性抵制。',
      '条件与代价（先锋试点样板+长远利害共情）：前期启动节奏较慢、需精挑试点并反复沟通，但通过可见成效与利益对齐撬动“我要改”，变革留存率与扩散力最高。',
      '底线排除：刻意隐瞒真实难度、许诺不用付出即可躺赢，违背沟通诚信底线，承诺破灭后将彻底失去组织公信力。',
      '条件与代价（个人单打独斗通宵扛完）：可暂时绕开跨部门协调摩擦、快速交付小范围成果，但完全不可规模化且难以沉淀组织能力。'
    ],
    explanation: '真正高明的动员者懂得先靠核心小团队拿出可见实绩（先觉带后觉），再站在对方长远切身利益角度讲清故事，把“要我改”转化为“我要改”。',
    sourceRef: '《愚公移山》与《战国策·触龙说赵太后》批注互文'
  },
  {
    id: 'q-fp-ht-15',
    topicId: 'mx-peoples-dictatorship',
    pillarId: 'pillar-united',
    kind: 'historical_transfer',
    mode: 'editorial',
    fpDim: 'counterfactual',
    difficulty: 3,
    scenario: '毛泽东读《史记·项羽本纪》《高祖本纪》和《红楼梦》“百足之虫，死而不僵，必须先从家里自杀自灭起来”时，反复思考历史上强大王朝或豪门为何常在巅峰过后迅速由盛转衰，并在1949年西柏坡提出“两个务必”与“决不当李自成”。',
    prompt: '从跨时代历史规律转化视角看，一个组织跨越“巅峰诅咒 / 历史周期律”最根本的内因防线在于？',
    steps: [
      { id: 'a', label: '只要曾经取得过辉煌胜利，组织惯性就会保证它永远不衰败', detail: '违背历史辩证法与《红楼梦》荣宁二府败落的深刻教训。' },
      { id: 'b', label: '大胜之后主动在内部建立常态化警示、反特权约束、基层监督反馈与持续向新领域学习机制，防止内部腐化与路径依赖从内部瓦解肌体', detail: '直击“内因是根据”，以自我革新免疫系统对抗盛极而衰惯性。' },
      { id: 'c', label: '通过不断制造外部紧张冲突来转移内部腐化注意力', detail: '饮鸩止渴，无法修复内部肌体坏死。' },
      { id: 'd', label: '把所有功臣元老的回忆录封存起来不准再读历史', detail: '割断历史镜鉴，丧失警钟。' }
    ],
    answer: 1,
    excludedIdx: [0, 2, 3],
    optionNotes: [
      '底线排除：迷信过往辉煌惯性、忽视盛极而衰的内部腐化规律，正中历史周期律陷阱。',
      '编者解读：立足“内因是根据”，强调通过常态警示、反特权约束、基层监督与向新领域学习构筑自我革新防线。',
      '底线排除：企图靠制造外部冲突转移内部腐化矛盾，饮鸩止渴且危害系统稳定底线。',
      '底线排除：封存历史镜鉴不准反思过往得失，会令组织丧失预警免疫机制。'
    ],
    explanation: '从李自成入京骄奢溃败、贾府由内部自杀自灭，到西柏坡“两个务必”，历史反复印证外因通过内因起作用——唯有永葆谦虚清醒与制度化自我革命，才能穿越周期。',
    sourceRef: '七届二中全会报告与《红楼梦》《史记》批注互文'
  },
  {
    id: 'q-fp-ht-16',
    topicId: 'mx-yanan-talks',
    pillarId: 'pillar-governance',
    kind: 'historical_transfer',
    mode: 'tradeoff',
    fpDim: 'counterfactual',
    difficulty: 2,
    scenario: '1965年毛泽东致陈毅谈诗信中强调“诗要用形象思维”，并在一生中反复品评《楚辞》、李白、李贺、辛弃疾，创造性化用古句（如把李贺感伤的“天若有情天亦老”转化为壮阔的“天若有情天亦老，人间正道是沧桑”）。',
    prompt: '这种“立足新时代语境对古典美学进行创造性转化”的文化方法论，对当代中国原创内容与品牌叙事的启示是？',
    steps: [
      { id: 'a', label: '原封不动照搬古人辞藻与哀怨情调，越晦涩越显得有文化', detail: '陷入“生搬古流、脱离当下”的复古教条。' },
      { id: 'b', label: '彻底割断与中华古典诗词美学的联系，全面模仿欧美流行套路', detail: '丧失深层文化根脉与辨识度。' },
      { id: 'c', label: '深入汲取古典审美的风骨气象与形象思维技法（流），将其注入当代真实生活体验与昂扬时代精神（源）之中，实现“化古出新、雅俗共赏”', detail: '精准迁移“源流相济、化古出新”的文化创造力公式。' },
      { id: 'd', label: '只需把古诗词随机拆成毫无逻辑的碎片当装饰背景即可', detail: '浮于皮毛的贴标签式国风，缺乏精神内核。' }
    ],
    answer: 2,
    excludedIdx: [3],
    optionNotes: [
      '条件与代价（原样仿古守旧）：可赢得特定古典审美小众圈层的纯粹认可，但脱离当代生活体验与语言节律，难以引发广泛大众共鸣。',
      '条件与代价（全盘套用欧美流行模板）：可快速借用成熟工业化叙事范式降低试错成本，但长期代价是缺乏深层本土文化根脉与不可替代的品牌辨识度。',
      '条件与代价（化古出新、源流相济）：对创作者的古典修养与当代洞察双重门槛更高、打磨周期更长，但最能兼顾文化厚度与时代生命力。',
      '底线排除：将古诗词无逻辑拆成零碎标签充当廉价装饰，既失敬于经典又缺乏真实内容内核。'
    ],
    explanation: '真正的文化自信既不是僵化复古，也不是盲从外潮，而是像毛泽东化用李贺名句那样，让千年古典审美基因在当代鲜活实践中焕发崭新的生命力。',
    sourceRef: '《在延安文艺座谈会上的讲话》与《批注楚辞与唐宋诗词》互文'
  }
];
