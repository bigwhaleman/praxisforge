// 求是天枢 · PraxisForge — Site-Specific Core Configuration

export const RADAR_DIM_IDS = [
  'prediction',
  'counterfactual',
  'falsification',
  'scaling',
  'socratic',
  'retention',
];

export const SITE_CONFIG = {
  slug: 'praxisforge',
  title: '求是天枢 · PraxisForge',
  domain: 'praxis',
  eventPrefix: 'praxisforge',
  storagePrefix: 'praxisforge',
  apiBase: '/api',
  radarDims: [
    {
      id: 'prediction',
      label: '先验研判力',
      shortLabel: '先验研判',
      desc: '方法论沙盒 POE 先验押注命中率与形势推演校准',
    },
    {
      id: 'counterfactual',
      label: '条件转化力',
      shortLabel: '反事实条件',
      desc: '反事实条件切换探索与历史语境迁移辨析能力',
    },
    {
      id: 'falsification',
      label: '教条排雷力',
      shortLabel: '反本本排雷',
      desc: '识别教条主义、经验主义与调查研究偏差的敏锐度',
    },
    {
      id: 'scaling',
      label: '矛盾抓主线',
      shortLabel: '主要矛盾',
      desc: '复杂局面中抓主要矛盾与十大关系统筹兼顾的建模力',
    },
    {
      id: 'socratic',
      label: '独立思辨深度',
      shortLabel: '苏格拉底',
      desc: '苏格拉底教练多轮自主推演与读书笔记审校深度',
    },
    {
      id: 'retention',
      label: '长时内化巩固',
      shortLabel: '长时留存',
      desc: '艾宾浩斯记忆稳定性与思辨道场错题熔炉清零率',
    },
  ],
};

export default SITE_CONFIG;
