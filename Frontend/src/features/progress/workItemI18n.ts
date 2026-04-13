import type { SupportedLocale } from '../../types/domain'

type WorkItemTranslation = {
  'zh-HK': string
  en: string
  'zh-CN': string
}

const workItemNameMap: Record<string, WorkItemTranslation> = {
  setting_out:         { 'zh-HK': '放樣工程',  en: 'Setting Out',          'zh-CN': '放样工程'  },
  demolition:          { 'zh-HK': '清拆工程',  en: 'Demolition',           'zh-CN': '清拆工程'  },
  masonry:             { 'zh-HK': '泥水工程',  en: 'Masonry',              'zh-CN': '泥水工程'  },
  plumbing_electrical: { 'zh-HK': '水電工程',  en: 'Plumbing & Electrical','zh-CN': '水电工程'  },
  waterproofing:       { 'zh-HK': '防水工程',  en: 'Waterproofing',        'zh-CN': '防水工程'  },
  tiling:              { 'zh-HK': '鋪磚工程',  en: 'Tiling',               'zh-CN': '铺砖工程'  },
  ceiling:             { 'zh-HK': '天花工程',  en: 'Ceiling Works',        'zh-CN': '天花工程'  },
  carpentry:           { 'zh-HK': '木作工程',  en: 'Carpentry',            'zh-CN': '木作工程'  },
  painting:            { 'zh-HK': '油漆工程',  en: 'Painting',             'zh-CN': '油漆工程'  },
  flooring:            { 'zh-HK': '地板工程',  en: 'Flooring',             'zh-CN': '地板工程'  },
  doors_windows:       { 'zh-HK': '門窗工程',  en: 'Doors & Windows',      'zh-CN': '门窗工程'  },
  kitchen_install:     { 'zh-HK': '廚櫃安裝',  en: 'Kitchen Cabinet Installation', 'zh-CN': '厨柜安装' },
  sanitary_install:    { 'zh-HK': '潔具安裝',  en: 'Sanitary Fixture Installation','zh-CN': '洁具安装' },
  final_cleaning:      { 'zh-HK': '完工清潔',  en: 'Final Cleaning',       'zh-CN': '完工清洁'  },
  handover:            { 'zh-HK': '交付驗收',  en: 'Handover & Acceptance','zh-CN': '交付验收'  },
}

export function resolveWorkItemName(itemCode: string, locale: SupportedLocale): string {
  const entry = workItemNameMap[itemCode]
  if (!entry) return itemCode
  return entry[locale] ?? entry['zh-HK']
}

export function resolveChartTitle(locale: SupportedLocale): string {
  switch (locale) {
    case 'en':
      return 'Hong Kong Home Renovation Progress Chart – Standard Edition'
    case 'zh-CN':
      return '香港家居装修工程进度表 – 平台标准版'
    default:
      return '香港家居裝修工程進度表 – 平台標準版'
  }
}
