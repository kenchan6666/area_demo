/** Static content data for 014-homepage-carousel */

export interface Slide {
  id: string
  headline: string
  subline: string
  badge?: string
  background: string
  cta: { label: string; href: string }
}

export interface PainPoint {
  id: string
  icon: string
  title: string
  description: string
}

export interface FeatureCard {
  id: string
  icon: string
  title: string
  description: string
}

export interface BenefitStat {
  id: string
  value: number
  unit: string
  suffix?: string
  label: string
}

export interface ComparisonRow {
  id: string
  dimension: string
  traditional: string
  tool: string
}

export const SLIDES: Slide[] = [
  {
    id: 'slide-1',
    headline: '装修报价，从此告别混乱',
    subline: '工程寶让您在分钟内生成专业装修报价，清晰透明，不再漏项超支。',
    badge: '智能报价',
    background: 'linear-gradient(135deg, #1a2e22 0%, #243d2d 60%, #1e3327 100%)',
    cta: { label: '立即免费试用', href: '/register' },
  },
  {
    id: 'slide-2',
    headline: '面积精准计算，一键生成',
    subline: '上传平面图，AI 自动识别房间划分，精准计算每个空间面积，告别手工量房误差。',
    badge: 'AI 识别',
    background: 'linear-gradient(135deg, #1e2836 0%, #243040 60%, #1a2530 100%)',
    cta: { label: '查看功能演示', href: '/register' },
  },
  {
    id: 'slide-3',
    headline: '多方协作，透明管理预算',
    subline: '业主、承包商、监工实时同步进度与报价变更，减少沟通成本，决策有据可查。',
    badge: '团队协作',
    background: 'linear-gradient(135deg, #2b1e30 0%, #3a2840 60%, #251a2b 100%)',
    cta: { label: '开始使用', href: '/register' },
  },
]

export const PAIN_POINTS: PainPoint[] = [
  {
    id: 'pain-1',
    icon: '⏱',
    title: '手工报价极耗时',
    description: '传统Excel报价动辄2–3天，项目变更后需全部重算，浪费大量人力。',
  },
  {
    id: 'pain-2',
    icon: '💸',
    title: '漏项导致超预算',
    description: '经验不足时容易遗漏水电、砸墙等隐性工程，最终决算比预算超出20%以上。',
  },
  {
    id: 'pain-3',
    icon: '📋',
    title: '报价黑盒不透明',
    description: '收到一份总价，却不知道每个房间、每道工序的细目，无从核查合理性。',
  },
  {
    id: 'pain-4',
    icon: '🔄',
    title: '修改牵一发动全身',
    description: '客户要求修改某个房间方案，整份报价需人工逐项核算，效率极低。',
  },
]

export const FEATURE_CARDS: FeatureCard[] = [
  {
    id: 'feat-1',
    icon: '🏠',
    title: 'AI 面积识别',
    description: '上传平面图，自动识别并标注各功能空间，输出精准面积数据，无需手工量房。',
  },
  {
    id: 'feat-2',
    icon: '📊',
    title: '智能分区报价',
    description: '按房间、工种自动生成明细报价，单价范围基于本地施工标准，真实可信。',
  },
  {
    id: 'feat-3',
    icon: '📐',
    title: '装修项目选配',
    description: '从墙面、地板到水电，按需勾选装修项目与档次，实时预览价格变化。',
  },
  {
    id: 'feat-4',
    icon: '📈',
    title: '进度追踪',
    description: '施工阶段可视化，业主随时掌握工程进度，关键节点自动提醒，不再靠电话催问。',
  },
]

export const BENEFIT_STATS: BenefitStat[] = [
  { id: 'stat-1', value: 80, unit: '%', label: '报价时间节省' },
  { id: 'stat-2', value: 95, unit: '%', label: '面积识别准确率' },
  { id: 'stat-3', value: 3, unit: '分钟', suffix: '内', label: '完成初步报价' },
  { id: 'stat-4', value: 60, unit: '%', label: '漏项风险降低' },
]

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    id: 'cmp-1',
    dimension: '生成报价所需时间',
    traditional: '2–3 工作日',
    tool: '< 5 分钟',
  },
  {
    id: 'cmp-2',
    dimension: '面积测量方式',
    traditional: '人工量房，易出错',
    tool: 'AI 识别，自动计算',
  },
  {
    id: 'cmp-3',
    dimension: '价格透明度',
    traditional: '总价一行，无细目',
    tool: '房间级、工种级明细',
  },
  {
    id: 'cmp-4',
    dimension: '方案变更响应',
    traditional: '重新计算，耗时数小时',
    tool: '实时更新，秒级响应',
  },
  {
    id: 'cmp-5',
    dimension: '漏项风险',
    traditional: '高（依赖个人经验）',
    tool: '低（系统自动检查）',
  },
]

export const NAV_LINKS = [
  { label: '产品功能', anchor: '#features' },
  { label: '问题场景', anchor: '#problems' },
  { label: '数据优势', anchor: '#benefits' },
  { label: '效果对比', anchor: '#comparison' },
]
