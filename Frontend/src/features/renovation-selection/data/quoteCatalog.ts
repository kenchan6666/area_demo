import type { RenovationCatalogItem } from '../types'

export const QUOTE_CATALOG: RenovationCatalogItem[] = [
  // 客厅餐厅
  { id: 'ld-01', moduleKey: 'living_dining', itemName: '石膏板吊顶', unit: '平方米', unitPrice: 4120.64 / 32.6, quantityMode: 'area_driven' },
  { id: 'ld-02', moduleKey: 'living_dining', itemName: '顶面腻子', unit: '平方米', unitPrice: 603.263 / 32.6, quantityMode: 'area_driven' },
  { id: 'ld-03', moduleKey: 'living_dining', itemName: '顶面乳胶漆', unit: '平方米', unitPrice: 397.72 / 32.6, quantityMode: 'area_driven' },
  { id: 'ld-04', moduleKey: 'living_dining', itemName: '墙面腻子', unit: '平方米', unitPrice: 1820.52 / 104, quantityMode: 'area_driven' },
  { id: 'ld-05', moduleKey: 'living_dining', itemName: '墙面乳胶漆', unit: '平方米', unitPrice: 1268.8 / 104, quantityMode: 'area_driven' },
  { id: 'ld-06', moduleKey: 'living_dining', itemName: '门槛石安装', unit: '块', unitPrice: 20.8, quantityMode: 'manual' },
  { id: 'ld-07', moduleKey: 'living_dining', itemName: '电视墙造型', unit: '项', unitPrice: 4500.8, quantityMode: 'manual' },
  { id: 'ld-08', moduleKey: 'living_dining', itemName: '强化木地板地面找平', unit: '平方米', unitPrice: 978 / 32.6, quantityMode: 'area_driven' },

  // 主卧
  { id: 'mb-01', moduleKey: 'master_bed', itemName: '顶面腻子', unit: '平方米', unitPrice: 294.2295 / 15.9, quantityMode: 'area_driven' },
  { id: 'mb-02', moduleKey: 'master_bed', itemName: '顶面乳胶漆', unit: '平方米', unitPrice: 193.98 / 15.9, quantityMode: 'area_driven' },
  { id: 'mb-03', moduleKey: 'master_bed', itemName: '墙面腻子', unit: '平方米', unitPrice: 889.254 / 50.8, quantityMode: 'area_driven' },
  { id: 'mb-04', moduleKey: 'master_bed', itemName: '墙面乳胶漆', unit: '平方米', unitPrice: 619.76 / 50.8, quantityMode: 'area_driven' },
  { id: 'mb-05', moduleKey: 'master_bed', itemName: '强化木地板地面找平', unit: '平方米', unitPrice: 477 / 15.9, quantityMode: 'area_driven' },

  // 次卧
  { id: 'sb-01', moduleKey: 'secondary_bed', itemName: '顶面腻子', unit: '平方米', unitPrice: 177.648 / 9.6, quantityMode: 'area_driven' },
  { id: 'sb-02', moduleKey: 'secondary_bed', itemName: '顶面乳胶漆', unit: '平方米', unitPrice: 117.12 / 9.6, quantityMode: 'area_driven' },
  { id: 'sb-03', moduleKey: 'secondary_bed', itemName: '墙面腻子', unit: '平方米', unitPrice: 560.16 / 32, quantityMode: 'area_driven' },
  { id: 'sb-04', moduleKey: 'secondary_bed', itemName: '墙面乳胶漆', unit: '平方米', unitPrice: 390.4 / 32, quantityMode: 'area_driven' },
  { id: 'sb-05', moduleKey: 'secondary_bed', itemName: '强化木地板地面找平', unit: '平方米', unitPrice: 288 / 9.6, quantityMode: 'area_driven' },

  // 卫生间
  { id: 'ba-01', moduleKey: 'bathroom', itemName: '地面防漏处理', unit: '平方米', unitPrice: 252 / 6.3, quantityMode: 'area_driven' },
  { id: 'ba-02', moduleKey: 'bathroom', itemName: '地面找平处理', unit: '平方米', unitPrice: 166.95 / 6.3, quantityMode: 'area_driven' },
  { id: 'ba-03', moduleKey: 'bathroom', itemName: '地面铺地砖300*300', unit: '平方米', unitPrice: 351.54 / 6.3, quantityMode: 'area_driven' },
  { id: 'ba-04', moduleKey: 'bathroom', itemName: '上下水管道', unit: '间', unitPrice: 148, quantityMode: 'manual' },
  { id: 'ba-05', moduleKey: 'bathroom', itemName: '墙面防水处理', unit: '平方米', unitPrice: 1476 / 24, quantityMode: 'area_driven' },
  { id: 'ba-06', moduleKey: 'bathroom', itemName: '墙面墙砖250*330', unit: '平方米', unitPrice: 1344 / 24, quantityMode: 'area_driven' },

  // 厨房
  { id: 'ki-01', moduleKey: 'kitchen', itemName: '地面防漏处理', unit: '平方米', unitPrice: 328.5 / 7.3, quantityMode: 'area_driven' },
  { id: 'ki-02', moduleKey: 'kitchen', itemName: '地面铺地砖300*300', unit: '平方米', unitPrice: 407.34 / 7.3, quantityMode: 'area_driven' },
  { id: 'ki-03', moduleKey: 'kitchen', itemName: '上下水管道', unit: '间', unitPrice: 148, quantityMode: 'manual' },
  { id: 'ki-04', moduleKey: 'kitchen', itemName: '墙面防水处理', unit: '平方米', unitPrice: 1764 / 28, quantityMode: 'area_driven' },
  { id: 'ki-05', moduleKey: 'kitchen', itemName: '墙面墙砖250*330', unit: '平方米', unitPrice: 1568 / 28, quantityMode: 'area_driven' },

  // 阳台
  { id: 'bl-01', moduleKey: 'balcony', itemName: '顶面腻子', unit: '平方米', unitPrice: 162.84 / 8.8, quantityMode: 'area_driven' },
  { id: 'bl-02', moduleKey: 'balcony', itemName: '顶面乳胶漆', unit: '平方米', unitPrice: 80.96 / 8.8, quantityMode: 'area_driven' },
  { id: 'bl-03', moduleKey: 'balcony', itemName: '地面防漏处理', unit: '平方米', unitPrice: 554.4 / 8.8, quantityMode: 'area_driven' },
  { id: 'bl-04', moduleKey: 'balcony', itemName: '地面铺地砖', unit: '平方米', unitPrice: 484 / 8.8, quantityMode: 'area_driven' },

  // 水工程（整屋面积口径）
  { id: 'wa-01', moduleKey: 'water', itemName: '厨房水管铺设', unit: '间', unitPrice: 474.5, quantityMode: 'manual' },
  { id: 'wa-02', moduleKey: 'water', itemName: '卫生间水管铺设', unit: '间', unitPrice: 606, quantityMode: 'manual' },
  { id: 'wa-03', moduleKey: 'water', itemName: '厨房煤气管及配件', unit: '间', unitPrice: 151.5, quantityMode: 'manual' },

  // 电工程（整屋面积口径）
  { id: 'el-01', moduleKey: 'electric', itemName: '弱电部分', unit: '项', unitPrice: 655.5, quantityMode: 'manual' },
  { id: 'el-02', moduleKey: 'electric', itemName: '强电部分', unit: '平方米', unitPrice: 5520 / 92, quantityMode: 'area_driven' },
  { id: 'el-03', moduleKey: 'electric', itemName: '电路人工费', unit: '平方米', unitPrice: 1656 / 92, quantityMode: 'area_driven' },
  { id: 'el-04', moduleKey: 'electric', itemName: '修补门洞', unit: '项', unitPrice: 200.5, quantityMode: 'manual' },
  { id: 'el-05', moduleKey: 'electric', itemName: '石工开槽费', unit: '平方米', unitPrice: 1150 / 92, quantityMode: 'area_driven' },
  { id: 'el-06', moduleKey: 'electric', itemName: '补线管槽', unit: '米', unitPrice: 2760 / 92, quantityMode: 'manual' },
  { id: 'el-07', moduleKey: 'electric', itemName: 'PVC线管', unit: '平方米', unitPrice: 446.2 / 92, quantityMode: 'area_driven' },

  // 直接费用（默认全选，整屋面积口径）
  { id: 'dc-01', moduleKey: 'direct_cost', itemName: '成品保护费', unit: '平方米', unitPrice: 386.4 / 92, quantityMode: 'area_driven' },
  { id: 'dc-02', moduleKey: 'direct_cost', itemName: '拆墙', unit: '项', unitPrice: 177.5, quantityMode: 'manual' },
  { id: 'dc-03', moduleKey: 'direct_cost', itemName: '砌墙', unit: '项', unitPrice: 542, quantityMode: 'manual' },
  { id: 'dc-04', moduleKey: 'direct_cost', itemName: '吊平顶涂料临时设施费', unit: '平方米', unitPrice: 230 / 92, quantityMode: 'area_driven' },
  { id: 'dc-05', moduleKey: 'direct_cost', itemName: '材料搬运费', unit: '平方米', unitPrice: 552 / 92, quantityMode: 'area_driven' },
  { id: 'dc-06', moduleKey: 'direct_cost', itemName: '鞋柜', unit: '项', unitPrice: 636, quantityMode: 'manual' },
]
