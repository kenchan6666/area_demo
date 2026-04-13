import type { AnalyzeResponse, RenovationSection, RoomRenovationModule, WorkRoomType } from '../../types/domain'

// 1 坪 = 3.30579 平方米
const PING_TO_SQM = 3.30579

export function detectWorkRoomType(roomName: string): WorkRoomType {
  const name = (roomName || '').toLowerCase().replace(/[\s_-]/g, '')
  if (
    name.includes('masterbed') ||
    name.includes('master') ||
    name.includes('主卧') ||
    name.includes('主臥')
  ) {
    return 'master_bedroom'
  }
  if (
    name.includes('bed') ||
    name.includes('bedroom') ||
    name.includes('sleep') ||
    name.includes('睡房') ||
    name.includes('床房') ||
    name.includes('臥室') ||
    name.includes('卧室') ||
    name.includes('次卧') ||
    name.includes('次臥')
  ) {
    return 'bedroom'
  }
  if (
    name.includes('living') ||
    name.includes('dining') ||
    name.includes('客厅') ||
    name.includes('客廳') ||
    name.includes('餐厅') ||
    name.includes('餐廳') ||
    name.includes('客飯廳') ||
    name.includes('客飯厅')
  ) {
    return 'living_dining'
  }
  if (name.includes('kitchen') || name.includes('廚房') || name.includes('厨房') || name.includes('kit')) {
    return 'kitchen'
  }
  if (
    name.includes('bathroom') ||
    name.includes('bath') ||
    name.includes('toilet') ||
    name.includes('washroom') ||
    name.includes('卫生间') ||
    name.includes('衛生間') ||
    name.includes('廁所') ||
    name.includes('厕所')
  ) {
    return 'bathroom'
  }
  if (name.includes('balcony') || name.includes('阳台') || name.includes('陽台') || name.includes('露台')) {
    return 'balcony'
  }
  return 'unknown'
}

export const RENOVATION_SECTIONS: RenovationSection[] = [
  // ─── 全屋固定模块 ─────────────────────────────────────────────────────────────
  {
    id: 'plumbing_water',
    name: '水电工程（水部分）',
    isFixedModule: true,
    roomTypes: ['all'],
    items: [
      { id: 'plumbing_kitchen_pipe', name: '厨房水管铺设', unit: '间', clientUnitPrice: 474.5, basis: 'fixed', remark: '金牛PPR冷热水管，开槽定位' },
      { id: 'plumbing_bathroom_pipe', name: '卫生间水管铺设', unit: '间', clientUnitPrice: 606, basis: 'fixed', remark: '金牛PPR冷热水管，开槽定位' },
      { id: 'plumbing_gas_pipe', name: '厨房煤气管及配件', unit: '间', clientUnitPrice: 151.5, basis: 'fixed', remark: '日丰管，不含气嘴' },
    ],
  },
  {
    id: 'electrical',
    name: '水电工程（强/弱电部分）',
    isFixedModule: true,
    roomTypes: ['all'],
    items: [
      { id: 'elec_weak', name: '弱电部分', unit: '项', clientUnitPrice: 655.5, basis: 'fixed', remark: '秋叶原弱电线材，穿PVC管' },
      { id: 'elec_strong', name: '强电部分', unit: '元/平方米', clientUnitPrice: 60, basis: 'per_sqm', remark: '鸽牌/泰山电线，空调4mm' },
      { id: 'elec_labor', name: '电路人工费', unit: '元/平方米', clientUnitPrice: 18, basis: 'per_sqm', remark: '含开关面板及灯具安装人工' },
      { id: 'elec_doorway', name: '修补门洞', unit: '项', clientUnitPrice: 200.5, basis: 'fixed', remark: '按实际发生量计算' },
      { id: 'elec_slot', name: '石工开槽费', unit: '元/平方米', clientUnitPrice: 12.5, basis: 'per_sqm', remark: '包含所有管线槽' },
      { id: 'elec_repair_slot', name: '补线管槽', unit: '元/延米', clientUnitPrice: 30, basis: 'fixed', remark: '水泥砂浆修补' },
      { id: 'elec_pvc', name: '得亿PVC线管', unit: '元/平方米', clientUnitPrice: 4.85, basis: 'per_sqm', remark: '含三通、弯头、线盒底盒' },
    ],
  },
  {
    id: 'misc',
    name: '其他工程',
    isFixedModule: true,
    roomTypes: ['all'],
    items: [
      { id: 'misc_protection', name: '成品保护费', unit: '元/平方米', clientUnitPrice: 4.2, basis: 'per_sqm', remark: '专用地面成品保护膜' },
      { id: 'misc_demolish', name: '拆墙', unit: '元/平方米', clientUnitPrice: 35.5, basis: 'per_sqm', remark: '人工' },
      { id: 'misc_brick', name: '砌墙', unit: '元/平方米', clientUnitPrice: 135.5, basis: 'per_sqm', remark: '人工' },
      { id: 'misc_transport', name: '材料搬运费', unit: '元/平方米', clientUnitPrice: 6, basis: 'per_sqm', remark: '仅限材料采购及电梯搬运' },
      { id: 'misc_shoe_cabinet', name: '鞋柜', unit: '元/延米', clientUnitPrice: 530, basis: 'fixed', remark: '18mm木工板，不含柜门五金' },
    ],
  },
  {
    id: 'main_materials',
    name: '主材预算',
    isFixedModule: true,
    roomTypes: ['all'],
    items: [
      { id: 'mat_door', name: '套装门', unit: '套', clientUnitPrice: 850, basis: 'fixed', remark: '美心套装门' },
      { id: 'mat_kitchen_cabinet', name: '厨柜', unit: '元/延米', clientUnitPrice: 1200, basis: 'fixed', remark: '欧克厨柜' },
      { id: 'mat_toilet', name: '马桶', unit: '个', clientUnitPrice: 899, basis: 'fixed', remark: '金牌' },
      { id: 'mat_lights', name: '灯具', unit: '项', clientUnitPrice: 2300, basis: 'fixed' },
      { id: 'mat_switch', name: '开关面板', unit: '项', clientUnitPrice: 800, basis: 'fixed', remark: '西门子' },
      { id: 'mat_wallpaper', name: '墙纸', unit: '项', clientUnitPrice: 1200, basis: 'fixed', remark: '华美墙纸' },
      { id: 'mat_wine_cabinet', name: '酒水柜', unit: '个', clientUnitPrice: 1200, basis: 'fixed' },
      { id: 'mat_dining_table', name: '餐桌', unit: '套', clientUnitPrice: 1500, basis: 'fixed' },
      { id: 'mat_sofa', name: '沙发', unit: '套', clientUnitPrice: 2800, basis: 'fixed' },
      { id: 'mat_curtain', name: '窗帘', unit: '项', clientUnitPrice: 3200, basis: 'fixed' },
      { id: 'mat_entrance_cabinet', name: '玄关柜', unit: '个', clientUnitPrice: 1000, basis: 'fixed' },
      { id: 'mat_wood_floor', name: '木地板', unit: '元/平方米', clientUnitPrice: 85, basis: 'per_sqm', remark: '莱茵虎/升达等' },
      { id: 'mat_wardrobe', name: '卧房衣柜', unit: '元/平方米', clientUnitPrice: 450, basis: 'per_sqm' },
      { id: 'mat_bed', name: '床', unit: '张', clientUnitPrice: 1500, basis: 'fixed', remark: '带床头柜' },
      { id: 'mat_kitchen_set', name: '厨房三件套', unit: '套', clientUnitPrice: 3000, basis: 'fixed', remark: '热水器+烟机+灶+淘菜盆' },
      { id: 'mat_hardware', name: '小五金', unit: '项', clientUnitPrice: 500, basis: 'fixed', remark: '地漏、晾衣杆、厨卫挂件' },
      { id: 'mat_painting', name: '挂画', unit: '幅', clientUnitPrice: 120, basis: 'fixed' },
      { id: 'mat_decoration', name: '软装', unit: '项', clientUnitPrice: 1500, basis: 'fixed', remark: '小摆件' },
    ],
  },
  // ─── 按房间工程模块 ────────────────────────────────────────────────────────────
  {
    id: 'living_room',
    name: '客厅/餐厅工程',
    isFixedModule: false,
    roomTypes: ['living_dining'],
    items: [
      { id: 'living_ceiling_gypsum', name: '石膏板吊顶', unit: '元/平方米', clientUnitPrice: 126.4, basis: 'per_sqm', remark: '泰山石膏板，木龙骨，9.5mm' },
      { id: 'living_top_putty', name: '顶面腻子', unit: '元/平方米', clientUnitPrice: 18.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'living_top_paint', name: '顶面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'living_wall_putty', name: '墙面腻子', unit: '元/平方米', clientUnitPrice: 17.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'living_wall_paint', name: '墙面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'living_threshold', name: '门坎石安装', unit: '块', clientUnitPrice: 20.8, basis: 'fixed', remark: '国标水泥砂浆' },
      { id: 'living_tv_wall', name: '电视墙造型', unit: '项', clientUnitPrice: 4500.8, basis: 'fixed', remark: '见图纸' },
      { id: 'living_floor_level', name: '强化木地板地面找平', unit: '元/平方米', clientUnitPrice: 30, basis: 'per_sqm', remark: '综合价，厚度3cm内' },
    ],
  },
  {
    id: 'master_bedroom',
    name: '主卧室工程',
    isFixedModule: false,
    roomTypes: ['master_bedroom'],
    items: [
      { id: 'mbed_top_putty', name: '顶面腻子', unit: '元/平方米', clientUnitPrice: 18.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'mbed_top_paint', name: '顶面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'mbed_wall_putty', name: '墙面腻子', unit: '元/平方米', clientUnitPrice: 17.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'mbed_wall_paint', name: '墙面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'mbed_floor_level', name: '强化木地板地面找平', unit: '元/平方米', clientUnitPrice: 30, basis: 'per_sqm', remark: '综合价，厚度3cm内' },
    ],
  },
  {
    id: 'bedroom',
    name: '次卧工程',
    isFixedModule: false,
    roomTypes: ['bedroom'],
    items: [
      { id: 'bed_top_putty', name: '顶面腻子', unit: '元/平方米', clientUnitPrice: 18.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'bed_top_paint', name: '顶面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'bed_wall_putty', name: '墙面腻子', unit: '元/平方米', clientUnitPrice: 17.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'bed_wall_paint', name: '墙面乳胶漆', unit: '元/平方米', clientUnitPrice: 12.2, basis: 'per_sqm', remark: '多乐士家丽安净味，一底两遍' },
      { id: 'bed_floor_level', name: '强化木地板地面找平', unit: '元/平方米', clientUnitPrice: 30, basis: 'per_sqm', remark: '综合价，厚度3cm内' },
    ],
  },
  {
    id: 'bathroom',
    name: '卫生间工程',
    isFixedModule: false,
    roomTypes: ['bathroom'],
    items: [
      { id: 'bath_floor_waterproof', name: '地面防漏处理', unit: '元/平方米', clientUnitPrice: 40, basis: 'per_sqm', remark: '劳亚尔沙浆防水涂料，刷三遍' },
      { id: 'bath_backfill', name: '卫生间回填', unit: '元/平方米', clientUnitPrice: 26.5, basis: 'per_sqm', remark: '轻质砖渣回填，含找平' },
      { id: 'bath_floor_tile', name: '地面铺地砖300×300', unit: '元/平方米', clientUnitPrice: 55.8, basis: 'per_sqm', remark: '国标水泥砂浆，干贴工艺' },
      { id: 'bath_pipe_wrap', name: '包上下水管道', unit: '根', clientUnitPrice: 148, basis: 'fixed', remark: '水泥砂浆或木工板包管' },
      { id: 'bath_wall_waterproof', name: '墙面防水处理', unit: '元/平方米', clientUnitPrice: 61.5, basis: 'per_sqm', remark: '防水涂料，卫生间满刷' },
      { id: 'bath_wall_tile', name: '墙面铺墙砖250×330', unit: '元/平方米', clientUnitPrice: 56, basis: 'per_sqm', remark: '国标水泥砂浆，干贴工艺' },
    ],
  },
  {
    id: 'kitchen',
    name: '厨房工程',
    isFixedModule: false,
    roomTypes: ['kitchen'],
    items: [
      { id: 'kit_floor_waterproof', name: '地面防漏处理', unit: '元/平方米', clientUnitPrice: 45, basis: 'per_sqm', remark: '劳亚尔沙浆防水涂料，刷三遍' },
      { id: 'kit_floor_tile', name: '地面铺地砖300×300', unit: '元/平方米', clientUnitPrice: 55.8, basis: 'per_sqm', remark: '国标水泥砂浆，干贴工艺' },
      { id: 'kit_pipe_wrap', name: '包上下水管道', unit: '根', clientUnitPrice: 148, basis: 'fixed', remark: '水泥砂浆或木工板包管' },
      { id: 'kit_wall_waterproof', name: '墙面防水处理', unit: '元/平方米', clientUnitPrice: 63, basis: 'per_sqm', remark: '防水涂料，高度1200mm' },
      { id: 'kit_wall_tile', name: '墙面铺墙砖250×330', unit: '元/平方米', clientUnitPrice: 56, basis: 'per_sqm', remark: '国标水泥砂浆，干贴工艺' },
    ],
  },
  {
    id: 'balcony',
    name: '阳台工程',
    isFixedModule: false,
    roomTypes: ['balcony'],
    items: [
      { id: 'bal_top_putty', name: '顶面腻子', unit: '元/平方米', clientUnitPrice: 18.5, basis: 'per_sqm', remark: '施乐福腻子，打磨三遍' },
      { id: 'bal_top_paint', name: '顶面乳胶漆', unit: '元/平方米', clientUnitPrice: 9.2, basis: 'per_sqm', remark: '多乐士家丽安净味' },
      { id: 'bal_floor_waterproof', name: '地面防漏处理', unit: '元/平方米', clientUnitPrice: 63, basis: 'per_sqm', remark: '劳亚尔沙浆防水涂料，刷三遍' },
      { id: 'bal_floor_tile', name: '地面铺地砖', unit: '元/平方米', clientUnitPrice: 55, basis: 'per_sqm', remark: '综合价，厚度3cm内' },
    ],
  },
]

const FIXED_SECTIONS = RENOVATION_SECTIONS.filter((s) => s.isFixedModule)
const ROOM_SECTIONS = RENOVATION_SECTIONS.filter((s) => !s.isFixedModule)

export function buildRoomModules(analysis: AnalyzeResponse): RoomRenovationModule[] {
  const totalAreaSqm = (analysis.total_area_ping ?? 0) * PING_TO_SQM
  const modules: RoomRenovationModule[] = []

  // Global fixed modules — use total area for per_sqm calculations
  for (const section of FIXED_SECTIONS) {
    modules.push({
      moduleKey: `${section.id}_fixed`,
      sectionId: section.id,
      sectionName: section.name,
      roomIndex: -1,
      roomName: '',
      roomAreaSqm: totalAreaSqm,
      items: section.items,
    })
  }

  // Per-room modules
  for (const [idx, room] of analysis.rooms.entries()) {
    const roomType = detectWorkRoomType(room.name)
    const roomAreaSqm = (room.area_ping ?? 0) * PING_TO_SQM
    for (const section of ROOM_SECTIONS) {
      if (section.roomTypes.includes(roomType)) {
        modules.push({
          moduleKey: `${section.id}_${idx}`,
          sectionId: section.id,
          sectionName: section.name,
          roomIndex: idx,
          roomName: room.name,
          roomAreaSqm,
          items: section.items,
        })
      }
    }
  }

  return modules
}
