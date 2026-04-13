import type { SupportedLocale } from '../../types/domain'

type CatalogItemTranslation = {
  'zh-HK': string
  en: string
  'zh-CN': string
}

const itemNameMap: Record<string, CatalogItemTranslation> = {
  // 客廳餐廳
  'ld-01': { 'zh-HK': '石膏板吊頂', en: 'Plasterboard Suspended Ceiling', 'zh-CN': '石膏板吊顶' },
  'ld-02': { 'zh-HK': '頂面批灰', en: 'Ceiling Putty', 'zh-CN': '顶面腻子' },
  'ld-03': { 'zh-HK': '頂面乳膠漆', en: 'Ceiling Latex Paint', 'zh-CN': '顶面乳胶漆' },
  'ld-04': { 'zh-HK': '牆面批灰', en: 'Wall Putty', 'zh-CN': '墙面腻子' },
  'ld-05': { 'zh-HK': '牆面乳膠漆', en: 'Wall Latex Paint', 'zh-CN': '墙面乳胶漆' },
  'ld-06': { 'zh-HK': '門檻石安裝', en: 'Door Threshold Stone Installation', 'zh-CN': '门槛石安装' },
  'ld-07': { 'zh-HK': '電視牆造型', en: 'Feature TV Wall', 'zh-CN': '电视墙造型' },
  'ld-08': { 'zh-HK': '強化木地板找平', en: 'Laminate Floor Levelling', 'zh-CN': '强化木地板地面找平' },

  // 主臥
  'mb-01': { 'zh-HK': '頂面批灰', en: 'Ceiling Putty', 'zh-CN': '顶面腻子' },
  'mb-02': { 'zh-HK': '頂面乳膠漆', en: 'Ceiling Latex Paint', 'zh-CN': '顶面乳胶漆' },
  'mb-03': { 'zh-HK': '牆面批灰', en: 'Wall Putty', 'zh-CN': '墙面腻子' },
  'mb-04': { 'zh-HK': '牆面乳膠漆', en: 'Wall Latex Paint', 'zh-CN': '墙面乳胶漆' },
  'mb-05': { 'zh-HK': '強化木地板找平', en: 'Laminate Floor Levelling', 'zh-CN': '强化木地板地面找平' },

  // 次臥
  'sb-01': { 'zh-HK': '頂面批灰', en: 'Ceiling Putty', 'zh-CN': '顶面腻子' },
  'sb-02': { 'zh-HK': '頂面乳膠漆', en: 'Ceiling Latex Paint', 'zh-CN': '顶面乳胶漆' },
  'sb-03': { 'zh-HK': '牆面批灰', en: 'Wall Putty', 'zh-CN': '墙面腻子' },
  'sb-04': { 'zh-HK': '牆面乳膠漆', en: 'Wall Latex Paint', 'zh-CN': '墙面乳胶漆' },
  'sb-05': { 'zh-HK': '強化木地板找平', en: 'Laminate Floor Levelling', 'zh-CN': '强化木地板地面找平' },

  // 衛生間
  'ba-01': { 'zh-HK': '地面防水處理', en: 'Floor Waterproofing', 'zh-CN': '地面防漏处理' },
  'ba-02': { 'zh-HK': '地面找平處理', en: 'Floor Levelling', 'zh-CN': '地面找平处理' },
  'ba-03': { 'zh-HK': '地面鋪地磚 300×300', en: 'Floor Tile 300×300 mm', 'zh-CN': '地面铺地砖300*300' },
  'ba-04': { 'zh-HK': '上下水管道', en: 'Water Supply & Drainage', 'zh-CN': '上下水管道' },
  'ba-05': { 'zh-HK': '牆面防水處理', en: 'Wall Waterproofing', 'zh-CN': '墙面防水处理' },
  'ba-06': { 'zh-HK': '牆面磚 250×330', en: 'Wall Tile 250×330 mm', 'zh-CN': '墙面墙砖250*330' },

  // 廚房
  'ki-01': { 'zh-HK': '地面防水處理', en: 'Floor Waterproofing', 'zh-CN': '地面防漏处理' },
  'ki-02': { 'zh-HK': '地面鋪地磚 300×300', en: 'Floor Tile 300×300 mm', 'zh-CN': '地面铺地砖300*300' },
  'ki-03': { 'zh-HK': '上下水管道', en: 'Water Supply & Drainage', 'zh-CN': '上下水管道' },
  'ki-04': { 'zh-HK': '牆面防水處理', en: 'Wall Waterproofing', 'zh-CN': '墙面防水处理' },
  'ki-05': { 'zh-HK': '牆面磚 250×330', en: 'Wall Tile 250×330 mm', 'zh-CN': '墙面墙砖250*330' },

  // 陽台
  'bl-01': { 'zh-HK': '頂面批灰', en: 'Ceiling Putty', 'zh-CN': '顶面腻子' },
  'bl-02': { 'zh-HK': '頂面乳膠漆', en: 'Ceiling Latex Paint', 'zh-CN': '顶面乳胶漆' },
  'bl-03': { 'zh-HK': '地面防水處理', en: 'Floor Waterproofing', 'zh-CN': '地面防漏处理' },
  'bl-04': { 'zh-HK': '地面鋪地磚', en: 'Floor Tiling', 'zh-CN': '地面铺地砖' },

  // 水工程
  'wa-01': { 'zh-HK': '廚房水管鋪設', en: 'Kitchen Water Pipe Installation', 'zh-CN': '厨房水管铺设' },
  'wa-02': { 'zh-HK': '衛生間水管鋪設', en: 'Bathroom Water Pipe Installation', 'zh-CN': '卫生间水管铺设' },
  'wa-03': { 'zh-HK': '廚房煤氣管及配件', en: 'Kitchen Gas Pipe & Fittings', 'zh-CN': '厨房煤气管及配件' },

  // 電工程
  'el-01': { 'zh-HK': '弱電部分', en: 'Low-Voltage Wiring', 'zh-CN': '弱电部分' },
  'el-02': { 'zh-HK': '強電部分', en: 'High-Voltage Wiring', 'zh-CN': '强电部分' },
  'el-03': { 'zh-HK': '電路人工費', en: 'Electrical Labour', 'zh-CN': '电路人工费' },
  'el-04': { 'zh-HK': '修補門洞', en: 'Door Opening Repair', 'zh-CN': '修补门洞' },
  'el-05': { 'zh-HK': '石工開槽費', en: 'Masonry Chasing', 'zh-CN': '石工开槽费' },
  'el-06': { 'zh-HK': '補線管槽', en: 'Conduit Slot Patching', 'zh-CN': '补线管槽' },
  'el-07': { 'zh-HK': 'PVC 線管', en: 'PVC Conduit', 'zh-CN': 'PVC线管' },

  // 直接費用
  'dc-01': { 'zh-HK': '成品保護費', en: 'Finished Work Protection', 'zh-CN': '成品保护费' },
  'dc-02': { 'zh-HK': '拆牆', en: 'Wall Demolition', 'zh-CN': '拆墙' },
  'dc-03': { 'zh-HK': '砌牆', en: 'Wall Construction', 'zh-CN': '砌墙' },
  'dc-04': { 'zh-HK': '吊頂塗料臨時設施費', en: 'Ceiling Paint Temp Facilities', 'zh-CN': '吊平顶涂料临时设施费' },
  'dc-05': { 'zh-HK': '材料搬運費', en: 'Materials Handling Fee', 'zh-CN': '材料搬运费' },
  'dc-06': { 'zh-HK': '鞋櫃', en: 'Shoe Cabinet', 'zh-CN': '鞋柜' },
}

const unitMap: Record<string, CatalogItemTranslation> = {
  '平方米': { 'zh-HK': '平方米', en: 'sq m', 'zh-CN': '平方米' },
  '块': { 'zh-HK': '塊', en: 'pc', 'zh-CN': '块' },
  '项': { 'zh-HK': '項', en: 'item', 'zh-CN': '项' },
  '间': { 'zh-HK': '間', en: 'room', 'zh-CN': '间' },
  '米': { 'zh-HK': '米', en: 'm', 'zh-CN': '米' },
}

const moduleNameMap: Record<string, CatalogItemTranslation> = {
  direct_cost: { 'zh-HK': '直接費用', en: 'Direct Costs', 'zh-CN': '直接费用' },
  water: { 'zh-HK': '水工程', en: 'Plumbing', 'zh-CN': '水工程' },
  electric: { 'zh-HK': '電工程', en: 'Electrical', 'zh-CN': '电工程' },
  living_dining: { 'zh-HK': '客廳餐廳', en: 'Living & Dining', 'zh-CN': '客厅餐厅' },
  master_bed: { 'zh-HK': '主臥', en: 'Master Bedroom', 'zh-CN': '主卧' },
  secondary_bed: { 'zh-HK': '次臥', en: 'Secondary Bedroom', 'zh-CN': '次卧' },
  kitchen: { 'zh-HK': '廚房', en: 'Kitchen', 'zh-CN': '厨房' },
  bathroom: { 'zh-HK': '衛生間', en: 'Bathroom', 'zh-CN': '卫生间' },
  balcony: { 'zh-HK': '陽台', en: 'Balcony', 'zh-CN': '阳台' },
}

const tierMap: Record<string, CatalogItemTranslation> = {
  high: { 'zh-HK': '高', en: 'High', 'zh-CN': '高' },
  medium: { 'zh-HK': '中', en: 'Mid', 'zh-CN': '中' },
  low: { 'zh-HK': '低', en: 'Low', 'zh-CN': '低' },
}

export function resolveRenItemName(id: string, locale: SupportedLocale): string {
  const entry = itemNameMap[id]
  if (!entry) return id
  return entry[locale] ?? entry['zh-HK']
}

export function resolveRenUnit(unit: string, locale: SupportedLocale): string {
  const entry = unitMap[unit]
  if (!entry) return unit
  return entry[locale] ?? entry['zh-HK']
}

export function resolveRenModuleName(moduleId: string, locale: SupportedLocale): string {
  const entry = moduleNameMap[moduleId]
  if (!entry) return moduleId
  return entry[locale] ?? entry['zh-HK']
}

export function resolveRenTier(tier: string, locale: SupportedLocale): string {
  const entry = tierMap[tier]
  if (!entry) return tier
  return entry[locale] ?? entry['zh-HK']
}
