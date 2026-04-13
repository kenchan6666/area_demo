import type { SupportedLocale } from '../types/domain'
import { getComplianceInventoryVersion, resolveComplianceCopy } from './complianceInventory'
import { recordLocalizationFallback } from './defects'
import { DEFAULT_LOCALE, getSupportedLocales, resolveDisplayLocale } from './policy'

export type MessageContext = 'legal' | 'ui'
export type MessageLocale = SupportedLocale

type MessageEntry = Record<MessageLocale, string>

const messages = {
  legal: {
    sessionExpiredTitle: {
      'zh-HK': '閒置逾時，請重新驗證以繼續受保護操作。',
      en: 'Session expired. Re-authenticate to continue protected actions.',
      'zh-CN': '工作阶段已超时，请重新验证后再继续受保护操作。',
    },
    accessDeniedTitle: {
      'zh-HK': '存取被拒，請按照角色及資料範圍權限操作。',
      en: 'Access denied under current role and scope policy.',
      'zh-CN': '访问已被拒绝，请根据当前角色及数据范围策略操作。',
    },
    contractManagementDisclaimer: {
      'zh-HK': '本平台只提供一般法律資訊與提醒，不構成個別法律意見。',
      en: 'This platform provides general legal information only and not legal advice.',
      'zh-CN': '本平台只提供一般法律信息与提醒，不构成个别法律意见。',
    },
  },
  ui: {
    mobileJourneyLabel: {
      'zh-HK': '流動工作流程',
      en: 'Mobile workflow',
      'zh-CN': '移动工作流程',
    },
    reviewPrototypeLabel: {
      'zh-HK': '原型審視版本',
      en: 'Prototype review build',
      'zh-CN': '原型审视版本',
    },
    topNavHome: {
      'zh-HK': '首頁',
      en: 'Home',
      'zh-CN': '首页',
    },
    topNavProjects: {
      'zh-HK': '我的項目',
      en: 'My Projects',
      'zh-CN': '我的项目',
    },
    topNavTools: {
      'zh-HK': '裝修工具',
      en: 'Renovation Tools',
      'zh-CN': '装修工具',
    },
    topNavContracts: {
      'zh-HK': '合同支付',
      en: 'Contracts & Payments',
      'zh-CN': '合同支付',
    },
    topNavSupport: {
      'zh-HK': '客服中心',
      en: 'Support Center',
      'zh-CN': '客服中心',
    },
    sideNavAreaCalc: {
      'zh-HK': '面積計算',
      en: 'Area Calculation',
      'zh-CN': '面积计算',
    },
    sideNavBudget: {
      'zh-HK': '預算報價',
      en: 'Budget & Quotation',
      'zh-CN': '预算报价',
    },
    sideNavRenovationSelect: {
      'zh-HK': '選擇裝修',
      en: 'Select Renovation',
      'zh-CN': '选择装修',
    },
    sideNavProgress: {
      'zh-HK': '進度跟蹤',
      en: 'Progress Tracking',
      'zh-CN': '进度跟踪',
    },
    sideNavContracts: {
      'zh-HK': '合同管理',
      en: 'Contract Management',
      'zh-CN': '合同管理',
    },
    contractManagementTitle: {
      'zh-HK': '合同管理',
      en: 'Contract Management',
      'zh-CN': '合同管理',
    },
    contractManagementIntro: {
      'zh-HK': '管理裝修合約草稿、風險檢查、簽署與爭議證據。',
      en: 'Manage contract drafts, risk checks, signatures, and dispute evidence.',
      'zh-CN': '管理合同草稿、风险检查、签署与争议证据。',
    },
    contractManagementDraftStatus: {
      'zh-HK': '草稿',
      en: 'Draft',
      'zh-CN': '草稿',
    },
    contractManagementRiskPending: {
      'zh-HK': '待完成風險檢查',
      en: 'Risk scan pending',
      'zh-CN': '待完成风险检查',
    },
    sideNavAcceptance: {
      'zh-HK': '驗收中心',
      en: 'Acceptance Center',
      'zh-CN': '验收中心',
    },
    sideNavPayments: {
      'zh-HK': '支付管理',
      en: 'Payments',
      'zh-CN': '支付管理',
    },
    sideNavEvidence: {
      'zh-HK': '證據包',
      en: 'Evidence Pack',
      'zh-CN': '证据包',
    },
    sideNavProfile: {
      'zh-HK': '個人中心',
      en: 'Profile',
      'zh-CN': '个人中心',
    },
    topNavPrototypeBuild: {
      'zh-HK': '原型審視版本',
      en: 'Prototype Review Build',
      'zh-CN': '原型审视版本',
    },
    topNavJourneyLabel: {
      'zh-HK': '當前旅程',
      en: 'Journey',
      'zh-CN': '当前旅程',
    },
    topNavOwnerProfile: {
      'zh-HK': '業主檔案',
      en: 'Owner Profile',
      'zh-CN': '业主档案',
    },
    languageSelectorLabel: {
      'zh-HK': '介面語言',
      en: 'Language',
      'zh-CN': '界面语言',
    },
    languageSelectorHint: {
      'zh-HK': '切換後會即時更新業主介面。',
      en: 'Changes apply immediately across the owner portal.',
      'zh-CN': '切换后会立即更新业主界面。',
    },
    languageSelectorTopNavHint: {
      'zh-HK': '請使用頂部導覽列的語言切換器更新業主介面。',
      en: 'Use the top navigation language switcher to update the owner portal.',
      'zh-CN': '请使用顶部导航栏的语言切换器更新业主界面。',
    },
    profileWorkspaceLoading: {
      'zh-HK': '正在載入個人中心…',
      en: 'Loading profile center…',
      'zh-CN': '正在加载个人中心…',
    },
    profileWorkspaceUnavailablePrefix: {
      'zh-HK': '個人中心暫時不可用：',
      en: 'Profile workspace unavailable:',
      'zh-CN': '个人中心暂时不可用：',
    },
    routePlaceholderDescription: {
      'zh-HK': '此路由目前已建立為角色感知入口，完整內容將於後續階段補上。',
      en: 'Route placeholder scaffolded for role-aware portal implementation.',
      'zh-CN': '此路由目前已建立为角色感知入口，完整内容将在后续阶段补上。',
    },
    areaCalcTitle: {
      'zh-HK': '平面圖面積計算',
      en: 'Floor Plan Area Calculation',
      'zh-CN': '平面图面积计算',
    },
    areaCalcIntro: {
      'zh-HK': '上傳圖紙並輸入總面積後，系統會顯示原圖、分割結果及房間面積列表。',
      en: 'Upload the plan and input the total area to review the original drawing, segmented overlay, and room-area list.',
      'zh-CN': '上传图纸并输入总面积后，系统会显示原图、分割结果及房间面积列表。',
    },
    areaCalcTotalAreaLabel: {
      'zh-HK': '總面積（呎）',
      en: 'Total Area (sq ft)',
      'zh-CN': '总面积（尺）',
    },
    areaCalcPlaceholder: {
      'zh-HK': '例如 1500',
      en: 'For example 1500',
      'zh-CN': '例如 1500',
    },
    areaCalcFileLabel: {
      'zh-HK': '平面圖檔案',
      en: 'Floor Plan File',
      'zh-CN': '平面图文件',
    },
    areaCalcCloseDoorLabel: {
      'zh-HK': '關門策略',
      en: 'Door Closure Strategy',
      'zh-CN': '关门策略',
    },
    areaCalcCloseDoorEnabled: {
      'zh-HK': '已啟用（建議）',
      en: 'Enabled (recommended)',
      'zh-CN': '已启用（推荐）',
    },
    areaCalcCloseDoorDisabled: {
      'zh-HK': '已關閉',
      en: 'Disabled',
      'zh-CN': '已关闭',
    },
    areaCalcStartAnalysis: {
      'zh-HK': '開始分析',
      en: 'Start Analysis',
      'zh-CN': '开始分析',
    },
    areaCalcAnalyzing: {
      'zh-HK': '分析中…',
      en: 'Analyzing…',
      'zh-CN': '分析中…',
    },
    areaCalcGenerateQuote: {
      'zh-HK': '選擇裝修',
      en: 'Select Renovation',
      'zh-CN': '选择装修',
    },
    areaCalcOriginalImageTitle: {
      'zh-HK': '原圖',
      en: 'Original Image',
      'zh-CN': '原图',
    },
    areaCalcNoOriginalImage: {
      'zh-HK': '未保留原圖檔案，請重新上傳以查看原圖。',
      en: 'The original file was not retained. Re-upload to preview it again.',
      'zh-CN': '未保留原图文件，请重新上传以查看原图。',
    },
    areaCalcUploadPrompt: {
      'zh-HK': '請先上傳檔案',
      en: 'Upload a file to begin.',
      'zh-CN': '请先上传文件',
    },
    areaCalcProcessedImageTitle: {
      'zh-HK': '處理後圖片',
      en: 'Processed Image',
      'zh-CN': '处理后图片',
    },
    areaCalcSegmentationMode: {
      'zh-HK': '分割區域',
      en: 'Segmentation',
      'zh-CN': '分割区域',
    },
    areaCalcBoundaryMode: {
      'zh-HK': '房間邊界',
      en: 'Room Boundaries',
      'zh-CN': '房间边界',
    },
    areaCalcResultHint: {
      'zh-HK': '上傳並分析後可查看處理結果。',
      en: 'Upload and analyze a plan to view the processed result.',
      'zh-CN': '上传并分析后可查看处理结果。',
    },
    budgetMissingAnalysis: {
      'zh-HK': '未找到分析結果，請先到面積計算頁完成分析。',
      en: 'No analysis result was found. Complete the area calculation step first.',
      'zh-CN': '未找到分析结果，请先到面积计算页完成分析。',
    },
    budgetBackToAreaCalc: {
      'zh-HK': '返回面積計算',
      en: 'Back to Area Calculation',
      'zh-CN': '返回面积计算',
    },
    budgetRangeTitle: {
      'zh-HK': '預算報價（區間）',
      en: 'Budget Quote Range',
      'zh-CN': '预算报价（区间）',
    },
    budgetRangeIntro: {
      'zh-HK': '根據房間面積與字典單價，輸出每房與總價區間（HKD）。',
      en: 'Generate room-by-room and total estimate ranges (HKD) from the detected room areas and pricing dictionary.',
      'zh-CN': '根据房间面积与字典单价，输出每房与总价区间（HKD）。',
    },
    budgetTierLow: {
      'zh-HK': '低等級',
      en: 'Low Tier',
      'zh-CN': '低等级',
    },
    budgetTierMedium: {
      'zh-HK': '中等級',
      en: 'Mid Tier',
      'zh-CN': '中等级',
    },
    budgetTierHigh: {
      'zh-HK': '高等級',
      en: 'High Tier',
      'zh-CN': '高等级',
    },
    budgetTotalArea: {
      'zh-HK': '總面積',
      en: 'Total Area',
      'zh-CN': '总面积',
    },
    budgetTotalPrice: {
      'zh-HK': '總價',
      en: 'Total Price',
      'zh-CN': '总价',
    },
    budgetTableRoom: {
      'zh-HK': '房間',
      en: 'Room',
      'zh-CN': '房间',
    },
    budgetTableType: {
      'zh-HK': '類型',
      en: 'Type',
      'zh-CN': '类型',
    },
    budgetTableArea: {
      'zh-HK': '面積 (sq ft)',
      en: 'Area (sq ft)',
      'zh-CN': '面积 (sq ft)',
    },
    budgetUnitPriceRange: {
      'zh-HK': '單價區間',
      en: 'Unit Price Range',
      'zh-CN': '单价区间',
    },
    budgetRoomPriceRange: {
      'zh-HK': '房間總價區間',
      en: 'Room Total Range',
      'zh-CN': '房间总价区间',
    },
    budgetUnmatchedType: {
      'zh-HK': '未匹配',
      en: 'Unmatched',
      'zh-CN': '未匹配',
    },
    progressPageTitle: {
      'zh-HK': '香港家居裝修工程進度表',
      en: 'Hong Kong Home Renovation Progress Schedule',
      'zh-CN': '香港家居装修工程进度表',
    },
    progressPageIntro: {
      'zh-HK': '45 天、15 工序固定模板，支援每日打卡、里程碑驗收、混合付款與雙軌停滯預警。',
      en: '45-day, 15-task fixed template with daily check-ins, milestone acceptance, hybrid payments, and dual-track delay alerts.',
      'zh-CN': '45 天、15 工序固定模板，支持每日打卡、里程碑验收、混合付款与双轨停滞预警。',
    },
    progressValidationErrorsTitle: {
      'zh-HK': '打卡驗證錯誤',
      en: 'Check-in Validation Errors',
      'zh-CN': '打卡验证错误',
    },
    progressLoadingState: {
      'zh-HK': '載入中…',
      en: 'Loading…',
      'zh-CN': '加载中…',
    },
    progressGeneratedState: {
      'zh-HK': '生成完成',
      en: 'Generated',
      'zh-CN': '生成完成',
    },
    progressDelayStatusTitle: {
      'zh-HK': '延誤報備狀態',
      en: 'Delay Report Status',
      'zh-CN': '延误报备状态',
    },
    progressNoDelayReports: {
      'zh-HK': '目前未有延誤報備',
      en: 'No delay reports have been submitted yet.',
      'zh-CN': '目前未有延误报备',
    },
    paymentsLoadingWorkspace: {
      'zh-HK': '正在載入支付工作區…',
      en: 'Loading payments workspace…',
      'zh-CN': '正在加载支付工作区…',
    },
    paymentsUnavailablePrefix: {
      'zh-HK': '支付工作區暫時不可用：',
      en: 'Payments workspace unavailable:',
      'zh-CN': '支付工作区暂时不可用：',
    },
    paymentsPageTitle: {
      'zh-HK': '里程碑支付',
      en: 'Milestone Payments',
      'zh-CN': '里程碑支付',
    },
    paymentsRiskLevel: {
      'zh-HK': '風險等級',
      en: 'Risk level',
      'zh-CN': '风险等级',
    },
    paymentsRiskReasons: {
      'zh-HK': '風險原因',
      en: 'Risk reasons',
      'zh-CN': '风险原因',
    },
    paymentsNone: {
      'zh-HK': '無',
      en: 'none',
      'zh-CN': '无',
    },
    paymentsTotals: {
      'zh-HK': '已付 HKD {paid} / 剩餘 HKD {remaining}',
      en: 'Paid HKD {paid} / Remaining HKD {remaining}',
      'zh-CN': '已付 HKD {paid} / 剩余 HKD {remaining}',
    },
    paymentsExecuteSample: {
      'zh-HK': '執行示例付款',
      en: 'Execute Sample Payment',
      'zh-CN': '执行示例付款',
    },
    paymentsLastExecution: {
      'zh-HK': '最近執行',
      en: 'Last execution',
      'zh-CN': '最近执行',
    },
    paymentsExportReference: {
      'zh-HK': '導出參考編號',
      en: 'Export reference',
      'zh-CN': '导出参考编号',
    },
    paymentsMethodsTitle: {
      'zh-HK': '支付方式',
      en: 'Payment Methods',
      'zh-CN': '支付方式',
    },
    paymentsEvidenceExportTitle: {
      'zh-HK': '證據導出',
      en: 'Evidence Export',
      'zh-CN': '证据导出',
    },
    paymentsExportCsv: {
      'zh-HK': '導出 CSV',
      en: 'Export CSV',
      'zh-CN': '导出 CSV',
    },
    paymentsExportPdf: {
      'zh-HK': '導出 PDF',
      en: 'Export PDF',
      'zh-CN': '导出 PDF',
    },
    paymentsExportArchive: {
      'zh-HK': '導出封存包',
      en: 'Export Archive',
      'zh-CN': '导出归档包',
    },
    paymentsReleaseApprovalTitle: {
      'zh-HK': '放款批准',
      en: 'Release Approval',
      'zh-CN': '放款批准',
    },
    paymentsCanProceedLabel: {
      'zh-HK': '可否繼續',
      en: 'Can proceed',
      'zh-CN': '可否继续',
    },
    paymentsCanProceedYes: {
      'zh-HK': '可以',
      en: 'yes',
      'zh-CN': '可以',
    },
    paymentsCanProceedNo: {
      'zh-HK': '不可以',
      en: 'no',
      'zh-CN': '不可以',
    },
    paymentsStageHeader: {
      'zh-HK': '階段',
      en: 'Stage',
      'zh-CN': '阶段',
    },
    paymentsAmountHeader: {
      'zh-HK': '金額',
      en: 'Amount',
      'zh-CN': '金额',
    },
    paymentsStatusHeader: {
      'zh-HK': '狀態',
      en: 'Status',
      'zh-CN': '状态',
    },
    paymentsTimelineTypeHeader: {
      'zh-HK': '類型',
      en: 'Type',
      'zh-CN': '类型',
    },
    paymentsTimelineActorHeader: {
      'zh-HK': '角色',
      en: 'Actor',
      'zh-CN': '角色',
    },
    paymentsTimelineCreatedHeader: {
      'zh-HK': '建立時間',
      en: 'Created',
      'zh-CN': '创建时间',
    },
    paymentsTimelineRetentionHeader: {
      'zh-HK': '保留至',
      en: 'Retention Until',
      'zh-CN': '保留至',
    },
    paymentsUnknownError: {
      'zh-HK': '未知錯誤',
      en: 'unknown error',
      'zh-CN': '未知错误',
    },
    paymentsHistoryTitle: {
      'zh-HK': '支付紀錄',
      en: 'Payment History',
      'zh-CN': '支付记录',
    },
    paymentsStatusFilterLabel: {
      'zh-HK': '狀態篩選',
      en: 'Status filter',
      'zh-CN': '状态筛选',
    },
    paymentsFilterAll: {
      'zh-HK': '全部',
      en: 'all',
      'zh-CN': '全部',
    },
    paymentsMilestonePlanTitle: {
      'zh-HK': '里程碑計劃',
      en: 'Milestone Plan',
      'zh-CN': '里程碑计划',
    },
    paymentsMilestonePlanIntro: {
      'zh-HK': '里程碑計劃配置工作區原型。',
      en: 'Milestone plan configuration workspace scaffold.',
      'zh-CN': '里程碑计划配置工作区原型。',
    },
    paymentsDisputesTitle: {
      'zh-HK': '支付爭議',
      en: 'Payment Disputes',
      'zh-CN': '支付争议',
    },
    paymentsDisputesIntro: {
      'zh-HK': '爭議與退款處理工作區原型。',
      en: 'Dispute and refund lifecycle workspace scaffold.',
      'zh-CN': '争议与退款处理工作区原型。',
    },
    paymentMethodCard: {
      'zh-HK': '信用卡',
      en: 'Card',
      'zh-CN': '信用卡',
    },
    paymentMethodFpsQr: {
      'zh-HK': 'FPS 二維碼',
      en: 'FPS QR',
      'zh-CN': 'FPS 二维码',
    },
    paymentMethodEwallet: {
      'zh-HK': '電子錢包',
      en: 'E-wallet',
      'zh-CN': '电子钱包',
    },
    paymentMethodBankTransfer: {
      'zh-HK': '銀行轉帳',
      en: 'Bank Transfer',
      'zh-CN': '银行转账',
    },
    paymentsStageDemolition: {
      'zh-HK': '拆卸工程',
      en: 'Demolition',
      'zh-CN': '拆除工程',
    },
    paymentsStagePlumbing: {
      'zh-HK': '水電工程',
      en: 'Plumbing',
      'zh-CN': '水电工程',
    },
    paymentsReleaseScheduled: {
      'zh-HK': '已安排',
      en: 'Scheduled',
      'zh-CN': '已安排',
    },
    paymentsReleasePending: {
      'zh-HK': '待處理',
      en: 'Pending',
      'zh-CN': '待处理',
    },
    paymentsReleasePaid: {
      'zh-HK': '已支付',
      en: 'Paid',
      'zh-CN': '已支付',
    },
    paymentsReleaseFailed: {
      'zh-HK': '失敗',
      en: 'Failed',
      'zh-CN': '失败',
    },
    paymentsReleaseCancelled: {
      'zh-HK': '已取消',
      en: 'Cancelled',
      'zh-CN': '已取消',
    },
    paymentsReleaseRefunded: {
      'zh-HK': '已退款',
      en: 'Refunded',
      'zh-CN': '已退款',
    },
    paymentsReleaseDisputed: {
      'zh-HK': '爭議中',
      en: 'Disputed',
      'zh-CN': '争议中',
    },
    paymentsStatusPartial: {
      'zh-HK': '部分支付',
      en: 'Partial',
      'zh-CN': '部分支付',
    },
    paymentsRiskLow: {
      'zh-HK': '低',
      en: 'Low',
      'zh-CN': '低',
    },
    paymentsRiskMedium: {
      'zh-HK': '中',
      en: 'Medium',
      'zh-CN': '中',
    },
    paymentsRiskHigh: {
      'zh-HK': '高',
      en: 'High',
      'zh-CN': '高',
    },
    paymentsReasonHighPrecompletionPaidRatio: {
      'zh-HK': '完工前支付比例偏高',
      en: 'High pre-completion paid ratio',
      'zh-CN': '完工前支付比例偏高',
    },
    paymentsActorHomeowner: {
      'zh-HK': '業主',
      en: 'Homeowner',
      'zh-CN': '业主',
    },
    paymentsActorContractor: {
      'zh-HK': '承辦商',
      en: 'Contractor',
      'zh-CN': '承包商',
    },
    paymentsActorAdmin: {
      'zh-HK': '管理員',
      en: 'Admin',
      'zh-CN': '管理员',
    },
    paymentsEvidenceTransferReceipt: {
      'zh-HK': '轉帳收據',
      en: 'Transfer Receipt',
      'zh-CN': '转账收据',
    },
    paymentsEvidenceScreenshot: {
      'zh-HK': '截圖',
      en: 'Screenshot',
      'zh-CN': '截图',
    },
    paymentsEvidenceNote: {
      'zh-HK': '備註',
      en: 'Note',
      'zh-CN': '备注',
    },
    paymentsEvidenceSystemAudit: {
      'zh-HK': '系統稽核',
      en: 'System Audit',
      'zh-CN': '系统审计',
    },
    acceptanceDashboardTitle: {
      'zh-HK': '驗收總覽',
      en: 'Acceptance Dashboard',
      'zh-CN': '验收总览',
    },
    acceptanceSummaryTitle: {
      'zh-HK': '驗收摘要',
      en: 'Acceptance Summary',
      'zh-CN': '验收摘要',
    },
    acceptanceInspectionTitle: {
      'zh-HK': '現場驗收',
      en: 'Inspection',
      'zh-CN': '现场验收',
    },
    acceptanceDefectDetailTitle: {
      'zh-HK': '缺陷詳情',
      en: 'Defect Detail',
      'zh-CN': '缺陷详情',
    },
    acceptanceDecisionAccept: {
      'zh-HK': '接受',
      en: 'Accept',
      'zh-CN': '接受',
    },
    acceptanceDecisionAcceptWithDefects: {
      'zh-HK': '有缺陷但接受',
      en: 'Accept with defects',
      'zh-CN': '有缺陷但接受',
    },
    acceptanceDecisionReject: {
      'zh-HK': '拒絕',
      en: 'Reject',
      'zh-CN': '拒绝',
    },
    acceptanceReadinessTitle: {
      'zh-HK': '驗收準備度',
      en: 'Acceptance Readiness',
      'zh-CN': '验收准备度',
    },
    acceptanceChecklistCompletion: {
      'zh-HK': '清單完成度',
      en: 'Checklist completion',
      'zh-CN': '清单完成度',
    },
    acceptanceOpenDefects: {
      'zh-HK': '未關閉缺陷',
      en: 'Open defects',
      'zh-CN': '未关闭缺陷',
    },
    acceptanceUnresolvedMajorDefects: {
      'zh-HK': '未處理重大缺陷',
      en: 'Unresolved major defects',
      'zh-CN': '未处理重大缺陷',
    },
    acceptanceReadyForDecision: {
      'zh-HK': '可作決定',
      en: 'Ready for decision',
      'zh-CN': '可作决定',
    },
    acceptanceNotReady: {
      'zh-HK': '尚未就緒',
      en: 'Not ready',
      'zh-CN': '尚未就绪',
    },
    acceptanceLegalRemindersTitle: {
      'zh-HK': '法律提醒',
      en: 'Legal Reminders',
      'zh-CN': '法律提醒',
    },
    acceptanceLegalReminder1: {
      'zh-HK': '重大缺陷未處理前，不應簽署最終驗收。',
      en: 'Do not sign final acceptance until major defects are resolved.',
      'zh-CN': '重大缺陷未处理前，不应签署最终验收。',
    },
    acceptanceLegalReminder2: {
      'zh-HK': '請保留相片、影片及已簽署清單，以便保養及爭議處理。',
      en: 'Keep photos, videos, and signed checklist for warranty and dispute purposes.',
      'zh-CN': '请保留照片、视频及已签署清单，以便保修及争议处理。',
    },
    acceptanceLegalReminder3: {
      'zh-HK': '如合約設有保留金，應待缺陷整改後才釋放尾款。',
      en: 'Retain final payment if the contract includes retention until defect rectification.',
      'zh-CN': '如合同设有保留金，应待缺陷整改后才释放尾款。',
    },
    acceptanceLegalReminder4: {
      'zh-HK': '若涉及電力工程，請保留相關合規文件及證書。',
      en: 'If electrical work is involved, keep relevant compliance documents and certificates.',
      'zh-CN': '若涉及电力工程，请保留相关合规文件及证书。',
    },
    acceptanceRetentionTitle: {
      'zh-HK': '保留金與尾款',
      en: 'Retention and Final Payment',
      'zh-CN': '保留金与尾款',
    },
    acceptanceFinalPaymentBlocked: {
      'zh-HK': '尾款封鎖',
      en: 'Final payment blocked',
      'zh-CN': '尾款封锁',
    },
    acceptanceReleaseState: {
      'zh-HK': '放款狀態',
      en: 'Release state',
      'zh-CN': '放款状态',
    },
    acceptanceEvaluateRelease: {
      'zh-HK': '評估放款',
      en: 'Evaluate release',
      'zh-CN': '评估放款',
    },
    acceptanceSignatureTimelineTitle: {
      'zh-HK': '簽署時間線',
      en: 'Signature Timeline',
      'zh-CN': '签署时间线',
    },
    acceptanceAddOwnerSignoff: {
      'zh-HK': '新增業主簽署',
      en: 'Add Owner Sign-off',
      'zh-CN': '新增业主签署',
    },
    acceptanceAddAdminApproval: {
      'zh-HK': '新增財務管理員批准',
      en: 'Add Admin Finance Approval',
      'zh-CN': '新增财务管理员批准',
    },
    acceptanceMajorDefectCount: {
      'zh-HK': '重大缺陷總數：{count}',
      en: 'Total major defects: {count}',
      'zh-CN': '重大缺陷总数：{count}',
    },
    evidencePageTitle: {
      'zh-HK': '證據與合規',
      en: 'Evidence & Compliance',
      'zh-CN': '证据与合规',
    },
    evidencePageIntro: {
      'zh-HK': '具備保留期、遮罩與可採納控制的防篡改記錄。',
      en: 'Tamper-proof records with retention, masking, and admissibility controls.',
      'zh-CN': '具备保留期、遮罩与可采纳控制的防篡改记录。',
    },
    evidenceContractSection: {
      'zh-HK': '合同證據',
      en: 'Contract Evidence',
      'zh-CN': '合同证据',
    },
    evidenceChatIntegritySection: {
      'zh-HK': '聊天記錄完整性',
      en: 'Chat Record Integrity',
      'zh-CN': '聊天记录完整性',
    },
    evidenceNoChatRecords: {
      'zh-HK': '此項目目前未有聊天記錄。',
      en: 'No chat records found for this project.',
      'zh-CN': '此项目目前未有聊天记录。',
    },
    evidenceExportSection: {
      'zh-HK': '導出與保留',
      en: 'Export & Retention',
      'zh-CN': '导出与保留',
    },
    evidenceOwnerLabel: {
      'zh-HK': '業主',
      en: 'Owner',
      'zh-CN': '业主',
    },
    evidenceProtectedChatPreview: {
      'zh-HK': '[受保護聊天記錄 — 完整性已驗證]',
      en: '[Protected chat record — integrity verified]',
      'zh-CN': '[受保护聊天记录 — 完整性已验证]',
    },
    verificationPageTitle: {
      'zh-HK': '驗證中心',
      en: 'Verification Center',
      'zh-CN': '验证中心',
    },
    verificationNoProfileConfig: {
      'zh-HK': '未設定個人中心用戶 ID。請設定 `VITE_PROFILE_CENTER_USER_ID`。',
      en: 'No profile user id configured. Set VITE_PROFILE_CENTER_USER_ID to load database data.',
      'zh-CN': '未设置个人中心用户 ID。请设置 `VITE_PROFILE_CENTER_USER_ID`。',
    },
    verificationOpenCases: {
      'zh-HK': '開放案件',
      en: 'Open cases',
      'zh-CN': '开放案件',
    },
    verificationTrustReviewRequired: {
      'zh-HK': '需要信任審核',
      en: 'Trust Review Required',
      'zh-CN': '需要信任审核',
    },
    verificationTrustHiddenMessage: {
      'zh-HK': '信任標記會於審核完成前暫時隱藏。',
      en: 'Trust visibility is temporarily hidden until review closes.',
      'zh-CN': '信任标记会于审核完成前暂时隐藏。',
    },
    verificationResubmissionRequired: {
      'zh-HK': '需要重新提交',
      en: 'Resubmission Required',
      'zh-CN': '需要重新提交',
    },
    verificationResubmissionMessage: {
      'zh-HK': '需要補交最新地址證明或更新的佐證文件。',
      en: 'Remediation required: renewed address proof or updated evidence.',
      'zh-CN': '需要补交最新地址证明或更新的佐证文件。',
    },
    verificationNoCases: {
      'zh-HK': '目前沒有開放中的驗證案件。',
      en: 'No verification cases are currently open.',
      'zh-CN': '目前没有开放中的验证案件。',
    },
    verificationSubmitBusiness: {
      'zh-HK': '提交商業驗證',
      en: 'Submit Business Verification',
      'zh-CN': '提交商业验证',
    },
    verificationRunEscalation: {
      'zh-HK': '執行升級檢查',
      en: 'Run Escalation Sweep',
      'zh-CN': '执行升级检查',
    },
    verificationMarkResubmission: {
      'zh-HK': '標記需要重新提交',
      en: 'Mark Resubmission Required',
      'zh-CN': '标记需要重新提交',
    },
    quickToolsHeading: {
      'zh-HK': '核心工具快捷入口',
      en: 'Core Workflow Shortcuts',
      'zh-CN': '核心工具快捷入口',
    },
    quickToolCurrentProject: {
      'zh-HK': '目前項目: {projectId}',
      en: 'Current project: {projectId}',
      'zh-CN': '当前项目: {projectId}',
    },
    quickToolBudgetLockedState: {
      'zh-HK': '預算目前已鎖定。你可以啟動解鎖確認流程。',
      en: 'The budget is currently locked. You can start the unlock confirmation flow.',
      'zh-CN': '预算目前已锁定。你可以启动解锁确认流程。',
    },
    quickToolBudgetEditableState: {
      'zh-HK': '預算目前可編輯。你可以啟動鎖定流程。',
      en: 'The budget is currently editable. You can start the lock flow.',
      'zh-CN': '预算目前可编辑。你可以启动锁定流程。',
    },
    quickToolGenericInfo: {
      'zh-HK': '此快捷操作會在不離開入口頁版面下啟動相應流程。',
      en: 'This quick action starts the relevant workflow without leaving the current entry page.',
      'zh-CN': '此快捷操作会在不离开入口页版面的情况下启动相应流程。',
    },
    quickToolContractBlocked: {
      'zh-HK': '預算鎖定時無法簽署合同。',
      en: 'Contract signing is blocked while the budget remains locked.',
      'zh-CN': '预算锁定时无法签署合同。',
    },
    quickToolConfirmContinue: {
      'zh-HK': '確認並繼續',
      en: 'Confirm and Continue',
      'zh-CN': '确认并继续',
    },
    quickToolSignContract: {
      'zh-HK': '簽署合同',
      en: 'Sign Contract',
      'zh-CN': '签署合同',
    },
    quickToolGoToAction: {
      'zh-HK': '前往操作',
      en: 'Go to Action',
      'zh-CN': '前往操作',
    },
    quickToolCancelAction: {
      'zh-HK': '取消',
      en: 'Cancel',
      'zh-CN': '取消',
    },
    mobileModalClose: {
      'zh-HK': '關閉',
      en: 'Close',
      'zh-CN': '关闭',
    },
    constructionLogTitle: {
      'zh-HK': '施工日誌填寫指引',
      en: 'Construction Log Instructions',
      'zh-CN': '施工日志填写指引',
    },
    constructionLogStep1: {
      'zh-HK': '每日 18:00 前提交至少一筆打卡。',
      en: 'Submit at least one check-in before 18:00 each day.',
      'zh-CN': '每日 18:00 前提交至少一笔打卡。',
    },
    constructionLogStep2: {
      'zh-HK': '每筆打卡需包含完成百分比、照片/影片、更新時間。',
      en: 'Each check-in must include completion percentage, photos/videos, and an updated timestamp.',
      'zh-CN': '每笔打卡需包含完成百分比、照片/视频与更新时间。',
    },
    constructionLogStep3: {
      'zh-HK': '若工序延誤，需於同日提交延誤報備並補充說明。',
      en: 'If a task is delayed, submit the delay report on the same day with supporting notes.',
      'zh-CN': '若工序延误，需于同日提交延误报备并补充说明。',
    },
    projectSwitcherLabel: {
      'zh-HK': '當前項目',
      en: 'Active Project',
      'zh-CN': '当前项目',
    },
    chatbotOutageLabel: {
      'zh-HK': '聊天機器人暫時無法使用，請前往客服中心。',
      en: 'Chat assistant is temporarily unavailable. Use Support Center.',
      'zh-CN': '聊天机器人暂时无法使用，请前往客服中心。',
    },
    hiddenNavLabel: {
      'zh-HK': '承包商信用管理',
      en: 'Contractor Credit Management',
      'zh-CN': '承包商信用管理',
    },
    footerPrivacy: {
      'zh-HK': '私隱政策 PDPO',
      en: 'Privacy Policy PDPO',
      'zh-CN': '隐私政策 PDPO',
    },
    footerPayments: {
      'zh-HK': 'FPS / Octopus',
      en: 'FPS / Octopus',
      'zh-CN': 'FPS / Octopus',
    },
    footerCopyright: {
      'zh-HK': '© Hong Kong Reno Platform',
      en: '© Hong Kong Reno Platform',
      'zh-CN': '© Hong Kong Reno Platform',
    },
    // ── Area calculation – additional untranslated strings ───────────────
    areaCalcVectorBoundary: {
      'zh-HK': '矢量邊界',
      en: 'Vector Boundary',
      'zh-CN': '矢量边界',
    },
    areaCalcVectorTag: {
      'zh-HK': '矢量',
      en: 'Vector',
      'zh-CN': '矢量',
    },
    areaCalcAddRoom: {
      'zh-HK': '＋ 新增房間',
      en: '＋ Add Room',
      'zh-CN': '＋ 新增房间',
    },
    areaCalcCancelDraw: {
      'zh-HK': '✕ 取消繪製',
      en: '✕ Cancel Draw',
      'zh-CN': '✕ 取消绘制',
    },
    areaCalcInvalidShape: {
      'zh-HK': '形狀無效（自相交）',
      en: 'Invalid shape (self-intersecting)',
      'zh-CN': '形状无效（自相交）',
    },
    areaCalcConfirmSave: {
      'zh-HK': '確認並保存',
      en: 'Confirm & Save',
      'zh-CN': '确认并保存',
    },
    areaCalcDiscard: {
      'zh-HK': '放棄',
      en: 'Discard',
      'zh-CN': '放弃',
    },
    areaCalcDragHint: {
      'zh-HK': '拖動控制點調整邊界，鬆開後自動吸附',
      en: 'Drag control points to adjust boundary; auto-snaps on release',
      'zh-CN': '拖动控制点调整边界，松开后自动吸附',
    },
    areaCalcDeleteRoomTitle: {
      'zh-HK': '刪除此房間',
      en: 'Delete this room',
      'zh-CN': '删除此房间',
    },
    areaCalcDeleteRoom: {
      'zh-HK': '刪除房間',
      en: 'Delete Room',
      'zh-CN': '删除房间',
    },
    areaCalcAnalysisResults: {
      'zh-HK': '分析結果',
      en: 'Analysis Results',
      'zh-CN': '分析结果',
    },
    areaCalcLoginPrompt: {
      'zh-HK': '後可自動保存分析記錄',
      en: ' to auto-save analysis records',
      'zh-CN': '后可自动保存分析记录',
    },
    areaCalcLoginLink: {
      'zh-HK': '登錄',
      en: 'Sign in',
      'zh-CN': '登录',
    },
    areaCalcAreaRatioLabel: {
      'zh-HK': '比例分配：',
      en: 'Area ratio: ',
      'zh-CN': '比例分配：',
    },
    areaCalcTotalAreaInput: {
      'zh-HK': '總面積（輸入）',
      en: 'Total Area (input)',
      'zh-CN': '总面积（输入）',
    },
    areaCalcComputedTotal: {
      'zh-HK': '計算總面積',
      en: 'Computed Total Area',
      'zh-CN': '计算总面积',
    },
    areaCalcOcrLabels: {
      'zh-HK': 'OCR 標籤',
      en: 'OCR Labels',
      'zh-CN': 'OCR 标签',
    },
    areaCalcDoorStrategyResult: {
      'zh-HK': '關門策略：',
      en: 'Door strategy: ',
      'zh-CN': '关门策略：',
    },
    areaCalcDoorFixedRooms: {
      'zh-HK': '（修復房間數 {n}）',
      en: '(fixed rooms: {n})',
      'zh-CN': '（修复房间数 {n}）',
    },
    areaCalcDoorClosureEnabled: {
      'zh-HK': '啟用',
      en: 'enabled',
      'zh-CN': '启用',
    },
    areaCalcDoorClosureDisabled: {
      'zh-HK': '關閉',
      en: 'disabled',
      'zh-CN': '关闭',
    },
    areaCalcDoorClosureSwitch: {
      'zh-HK': '關門開關：',
      en: 'Door closure: ',
      'zh-CN': '关门开关：',
    },
    areaCalcDoorBridgedCount: {
      'zh-HK': '，橋接動作數 {n}',
      en: ', bridged actions: {n}',
      'zh-CN': '，桥接动作数 {n}',
    },
    areaCalcDoorYoloCount: {
      'zh-HK': '，YOLO門數 {n}',
      en: ', YOLO doors: {n}',
      'zh-CN': '，YOLO门数 {n}',
    },
    areaCalcDoorEffectiveClosed: {
      'zh-HK': '，有效關門數 {n}',
      en: ', effective closed: {n}',
      'zh-CN': '，有效关门数 {n}',
    },
    areaCalcExporting: {
      'zh-HK': '導出中…',
      en: 'Exporting…',
      'zh-CN': '导出中…',
    },
    areaCalcNoResult: {
      'zh-HK': '暫無結果。上傳圖紙並點擊「開始分析」後會顯示房間列表。',
      en: 'No results yet. Upload a floor plan and click "Start Analysis" to see the room list.',
      'zh-CN': '暂无结果。上传图纸并点击「开始分析」后会显示房间列表。',
    },
    areaCalcStartHint: {
      'zh-HK': '請先上傳圖紙並填寫總面積（呎）後開始分析。',
      en: 'Upload a floor plan and enter the total area (sq ft) to begin.',
      'zh-CN': '请先上传图纸并填写总面积（尺）后开始分析。',
    },
    areaCalcWallDiagram: {
      'zh-HK': '{name} 牆段示意圖',
      en: '{name} Wall Diagram',
      'zh-CN': '{name} 墙段示意图',
    },
    areaCalcSharedWallNote: {
      'zh-HK': '橙色虛線 = 與鄰房共享牆段',
      en: 'Orange dashed = shared wall with adjacent room',
      'zh-CN': '橙色虚线 = 与邻房共享墙段',
    },
    areaCalcAreaReal: {
      'zh-HK': '面積',
      en: 'Area',
      'zh-CN': '面积',
    },
    areaCalcWallSegCount: {
      'zh-HK': '段牆',
      en: 'wall segments',
      'zh-CN': '段墙',
    },
    areaCalcAnalyzing: {
      'zh-HK': '分析中…',
      en: 'Analyzing…',
      'zh-CN': '分析中…',
    },
    areaCalcAnalyzingAria: {
      'zh-HK': '分析處理中',
      en: 'Analyzing',
      'zh-CN': '分析处理中',
    },
    areaCalcOriginalImageAlt: {
      'zh-HK': '原始平面圖',
      en: 'Original floor plan',
      'zh-CN': '原始平面图',
    },
    areaCalcSavedImageAlt: {
      'zh-HK': '已保存原圖',
      en: 'Saved original image',
      'zh-CN': '已保存原图',
    },
    areaCalcOverlayAlt: {
      'zh-HK': '分割覆蓋圖',
      en: 'Segmentation overlay',
      'zh-CN': '分割覆盖图',
    },
    areaCalcBaseImageAlt: {
      'zh-HK': '平面圖底圖',
      en: 'Floor plan base image',
      'zh-CN': '平面图底图',
    },
    areaCalcAnalysisError: {
      'zh-HK': '分析失敗，請稍後再試',
      en: 'Analysis failed. Please try again later.',
      'zh-CN': '分析失败，请稍后再试',
    },
    areaCalcExportFailed: {
      'zh-HK': '導出失敗',
      en: 'Export failed',
      'zh-CN': '导出失败',
    },
    // ── Auth pages ───────────────────────────────────────────────────────
    authAppName: {
      'zh-HK': '工程報價',
      en: 'Construction Quote',
      'zh-CN': '工程报价',
    },
    authLoginHeading: {
      'zh-HK': '歡迎回來',
      en: 'Welcome Back',
      'zh-CN': '欢迎回来',
    },
    authLoginSubheading: {
      'zh-HK': '登錄以查看您的分析記錄與報價歷史',
      en: 'Sign in to access your analysis records and quote history',
      'zh-CN': '登录以访问您的分析记录与报价历史',
    },
    authUsernameLabel: {
      'zh-HK': '用戶名',
      en: 'Username',
      'zh-CN': '用户名',
    },
    authUsernamePlaceholder: {
      'zh-HK': '輸入用戶名',
      en: 'Enter username',
      'zh-CN': '输入用户名',
    },
    authPasswordLabel: {
      'zh-HK': '密碼',
      en: 'Password',
      'zh-CN': '密码',
    },
    authPasswordPlaceholder: {
      'zh-HK': '輸入密碼',
      en: 'Enter password',
      'zh-CN': '输入密码',
    },
    authShowPassword: {
      'zh-HK': '顯示密碼',
      en: 'Show password',
      'zh-CN': '显示密码',
    },
    authHidePassword: {
      'zh-HK': '隱藏密碼',
      en: 'Hide password',
      'zh-CN': '隐藏密码',
    },
    authLoginBtn: {
      'zh-HK': '登錄',
      en: 'Sign In',
      'zh-CN': '登录',
    },
    authNoAccount: {
      'zh-HK': '還沒有賬號？',
      en: "Don't have an account?",
      'zh-CN': '还没有账号？',
    },
    authRegisterLink: {
      'zh-HK': '免費註冊',
      en: 'Register for free',
      'zh-CN': '免费注册',
    },
    authLoginError: {
      'zh-HK': '用戶名或密碼不正確',
      en: 'Incorrect username or password',
      'zh-CN': '用户名或密码不正确',
    },
    authLoginRateLimited: {
      'zh-HK': '登錄失敗次數過多，賬號已暫時鎖定',
      en: 'Too many failed attempts. Account temporarily locked.',
      'zh-CN': '登录失败次数过多，账号已暂时锁定',
    },
    authRegisterHeading: {
      'zh-HK': '創建賬號',
      en: 'Create Account',
      'zh-CN': '创建账号',
    },
    authRegisterSubheading: {
      'zh-HK': '設置用戶名和密碼，即可立即開始使用',
      en: 'Set a username and password to get started immediately',
      'zh-CN': '设置用户名和密码，即可立即开始使用',
    },
    authDisplayNameLabel: {
      'zh-HK': '顯示名稱',
      en: 'Display Name',
      'zh-CN': '显示名称',
    },
    authDisplayNamePlaceholder: {
      'zh-HK': '例如：李明',
      en: 'e.g. John Smith',
      'zh-CN': '例如：李明',
    },
    authUsernameHint: {
      'zh-HK': '（用於登錄，字母/數字/下劃線）',
      en: '(for login, letters/numbers/underscore)',
      'zh-CN': '（用于登录，字母/数字/下划线）',
    },
    authUsernamePlaceholderReg: {
      'zh-HK': '例如：liming_2024',
      en: 'e.g. jsmith_2024',
      'zh-CN': '例如：liming_2024',
    },
    authPasswordPlaceholderReg: {
      'zh-HK': '至少 6 個字符',
      en: 'At least 6 characters',
      'zh-CN': '至少 6 个字符',
    },
    authPwStrengthLabel: {
      'zh-HK': '密碼強度：',
      en: 'Password strength:',
      'zh-CN': '密码强度：',
    },
    authPwWeak: {
      'zh-HK': '弱',
      en: 'Weak',
      'zh-CN': '弱',
    },
    authPwFair: {
      'zh-HK': '一般',
      en: 'Fair',
      'zh-CN': '一般',
    },
    authPwStrong: {
      'zh-HK': '強',
      en: 'Strong',
      'zh-CN': '强',
    },
    authRegisterBtn: {
      'zh-HK': '立即註冊',
      en: 'Register Now',
      'zh-CN': '立即注册',
    },
    authHasAccount: {
      'zh-HK': '已有賬號？',
      en: 'Already have an account?',
      'zh-CN': '已有账号？',
    },
    authLoginLink: {
      'zh-HK': '立即登錄',
      en: 'Sign In',
      'zh-CN': '立即登录',
    },
    authRegisterErrorMinLength: {
      'zh-HK': '密碼不能少於 6 個字符',
      en: 'Password must be at least 6 characters',
      'zh-CN': '密码不能少于 6 个字符',
    },
    authRegisterErrorConflict: {
      'zh-HK': '該用戶名已被注冊，請換一個',
      en: 'Username already taken, please choose another',
      'zh-CN': '该用户名已被注册，请换一个',
    },
    authRegisterErrorFormat: {
      'zh-HK': '用戶名格式不正確，僅支持字母、數字、下劃線或中文',
      en: 'Invalid username format. Only letters, numbers, underscores or Chinese characters allowed.',
      'zh-CN': '用户名格式不正确，仅支持字母、数字、下划线或中文',
    },
    authRegisterErrorGeneric: {
      'zh-HK': '注冊失敗，請稍後再試',
      en: 'Registration failed. Please try again later.',
      'zh-CN': '注册失败，请稍后再试',
    },
    authForgotHeading: {
      'zh-HK': '找回密碼',
      en: 'Forgot Password',
      'zh-CN': '找回密码',
    },
    authForgotSubheading: {
      'zh-HK': '輸入您的注冊郵箱，我們將發送重置密碼鏈接',
      en: 'Enter your registered email and we will send a password reset link',
      'zh-CN': '输入您的注册邮箱，我们将发送重置密码链接',
    },
    authEmailLabel: {
      'zh-HK': '電子郵箱',
      en: 'Email Address',
      'zh-CN': '电子邮箱',
    },
    authSendResetBtn: {
      'zh-HK': '發送重置鏈接',
      en: 'Send Reset Link',
      'zh-CN': '发送重置链接',
    },
    authForgotSuccess: {
      'zh-HK': '重置郵件已發送！請查收郵箱（包括垃圾郵件），鏈接有效期 1 小時。',
      en: 'Reset email sent! Check your inbox (including spam). Link expires in 1 hour.',
      'zh-CN': '重置邮件已发送！请检查邮箱（包括垃圾邮件），链接有效期 1 小时。',
    },
    authForgotError: {
      'zh-HK': '發送失敗，請稍後再試',
      en: 'Failed to send. Please try again later.',
      'zh-CN': '发送失败，请稍后再试',
    },
    authBackToLogin: {
      'zh-HK': '← 返回登錄',
      en: '← Back to Sign In',
      'zh-CN': '← 返回登录',
    },
    authResetHeading: {
      'zh-HK': '設置新密碼',
      en: 'Set New Password',
      'zh-CN': '设置新密码',
    },
    authResetSubheading: {
      'zh-HK': '請輸入您的新密碼，設置成功後將跳轉至登錄頁',
      en: 'Enter your new password. You will be redirected to sign in after.',
      'zh-CN': '请输入您的新密码，设置成功后将跳转至登录页',
    },
    authNewPasswordLabel: {
      'zh-HK': '新密碼',
      en: 'New Password',
      'zh-CN': '新密码',
    },
    authNewPasswordPlaceholder: {
      'zh-HK': '至少 8 個字符',
      en: 'At least 8 characters',
      'zh-CN': '至少 8 个字符',
    },
    authResetMinLength: {
      'zh-HK': '密碼不能少於 8 個字符',
      en: 'Password must be at least 8 characters',
      'zh-CN': '密码不能少于 8 个字符',
    },
    authResetSuccess: {
      'zh-HK': '密碼已重置成功！即將跳轉到登錄頁…',
      en: 'Password reset successfully! Redirecting to sign in…',
      'zh-CN': '密码已重置成功！即将跳转到登录页…',
    },
    authResetError: {
      'zh-HK': '重置失敗，鏈接可能已過期',
      en: 'Reset failed. The link may have expired.',
      'zh-CN': '重置失败，链接可能已过期',
    },
    authSavePasswordBtn: {
      'zh-HK': '保存新密碼',
      en: 'Save New Password',
      'zh-CN': '保存新密码',
    },
    authInvalidLink: {
      'zh-HK': '鏈接無效',
      en: 'Invalid Link',
      'zh-CN': '链接无效',
    },
    authInvalidLinkSub: {
      'zh-HK': '請重新申請密碼重置',
      en: 'Please request a new password reset',
      'zh-CN': '请重新申请密码重置',
    },
    authReapply: {
      'zh-HK': '重新申請',
      en: 'Request Again',
      'zh-CN': '重新申请',
    },
    authVerifyingHeading: {
      'zh-HK': '正在驗證賬號…',
      en: 'Verifying account…',
      'zh-CN': '正在验证账号…',
    },
    authVerifyingSubheading: {
      'zh-HK': '請稍候，正在完成郵箱驗證',
      en: 'Please wait while we verify your email',
      'zh-CN': '请稍候，正在完成邮箱验证',
    },
    authVerifyInvalidLink: {
      'zh-HK': '鏈接無效',
      en: 'Invalid Link',
      'zh-CN': '链接无效',
    },
    authVerifyInvalidLinkSub: {
      'zh-HK': '驗證鏈接缺少必要參數，請重新檢查郵件中的鏈接',
      en: 'The verification link is missing required parameters. Please check the link in your email.',
      'zh-CN': '验证链接缺少必要参数，请重新检查邮件中的链接',
    },
    // ── History page ─────────────────────────────────────────────────────
    historyTitle: {
      'zh-HK': '歷史記錄',
      en: 'History',
      'zh-CN': '历史记录',
    },
    historySubtitle: {
      'zh-HK': '您的面積分析與裝修報價歷史，登錄狀態下自動保存',
      en: 'Your area analysis and renovation quote history, auto-saved when signed in',
      'zh-CN': '您的面积分析与装修报价历史，登录状态下自动保存',
    },
    historyTabArea: {
      'zh-HK': '🏠 面積分析',
      en: '🏠 Area Analysis',
      'zh-CN': '🏠 面积分析',
    },
    historyTabQuote: {
      'zh-HK': '📊 裝修報價',
      en: '📊 Renovation Quote',
      'zh-CN': '📊 装修报价',
    },
    historyExportAll: {
      'zh-HK': '↓ 全部導出 CSV',
      en: '↓ Export All CSV',
      'zh-CN': '↓ 全部导出 CSV',
    },
    historyExportAllTitle: {
      'zh-HK': '導出全部面積記錄匯總',
      en: 'Export all area records summary',
      'zh-CN': '导出全部面积记录汇总',
    },
    historyExportQuoteTitle: {
      'zh-HK': '導出全部報價記錄匯總',
      en: 'Export all quote records summary',
      'zh-CN': '导出全部报价记录汇总',
    },
    historyLoading: {
      'zh-HK': '加載中…',
      en: 'Loading…',
      'zh-CN': '加载中…',
    },
    historyLoadError: {
      'zh-HK': '加載失敗',
      en: 'Failed to load',
      'zh-CN': '加载失败',
    },
    historyRetry: {
      'zh-HK': '重試',
      en: 'Retry',
      'zh-CN': '重试',
    },
    historyEmptyArea: {
      'zh-HK': '暫無面積分析記錄',
      en: 'No area analysis records yet',
      'zh-CN': '暂无面积分析记录',
    },
    historyEmptyAreaSub: {
      'zh-HK': '上傳平面圖並分析後會自動保存到這裡',
      en: 'Records will be saved here after you upload and analyze a floor plan',
      'zh-CN': '上传平面图并分析后会自动保存到这里',
    },
    historyGoAnalyze: {
      'zh-HK': '去分析',
      en: 'Go Analyze',
      'zh-CN': '去分析',
    },
    historyEmptyQuote: {
      'zh-HK': '暫無裝修報價記錄',
      en: 'No renovation quote records yet',
      'zh-CN': '暂无装修报价记录',
    },
    historyEmptyQuoteSub: {
      'zh-HK': '生成報價後會自動保存到這裡',
      en: 'Records will be saved here after you generate a quote',
      'zh-CN': '生成报价后会自动保存到这里',
    },
    historyGoQuote: {
      'zh-HK': '去報價',
      en: 'Go Quote',
      'zh-CN': '去报价',
    },
    historyDefaultFileName: {
      'zh-HK': '平面圖分析',
      en: 'Floor Plan Analysis',
      'zh-CN': '平面图分析',
    },
    historyRoomCount: {
      'zh-HK': '房間',
      en: 'Rooms',
      'zh-CN': '房间',
    },
    historyItemCount: {
      'zh-HK': '項目',
      en: 'Items',
      'zh-CN': '项目',
    },
    historyExpand: {
      'zh-HK': '展開',
      en: 'Expand',
      'zh-CN': '展开',
    },
    historyCollapse: {
      'zh-HK': '收起',
      en: 'Collapse',
      'zh-CN': '收起',
    },
    historyOpenInAreaCalc: {
      'zh-HK': '📐 在面積計算中打開',
      en: '📐 Open in Area Calculation',
      'zh-CN': '📐 在面积计算中打开',
    },
    historyOpenInAreaCalcLoading: {
      'zh-HK': '加載中…',
      en: 'Loading…',
      'zh-CN': '加载中…',
    },
    historyOpenInAreaCalcTitle: {
      'zh-HK': '載入此記錄到面積計算頁面',
      en: 'Load this record into the area calculation page',
      'zh-CN': '载入此记录到面积计算页面',
    },
    historyExportCsv: {
      'zh-HK': '↓ 導出 CSV',
      en: '↓ Export CSV',
      'zh-CN': '↓ 导出 CSV',
    },
    historyExportCsvTitle: {
      'zh-HK': '下載此記錄的 CSV',
      en: 'Download CSV for this record',
      'zh-CN': '下载此记录的 CSV',
    },
    historyExportQuoteCsvTitle: {
      'zh-HK': '下載此報價的 CSV',
      en: 'Download CSV for this quote',
      'zh-CN': '下载此报价的 CSV',
    },
    historyQuoteRecordTitle: {
      'zh-HK': '裝修報價記錄',
      en: 'Renovation Quote Record',
      'zh-CN': '装修报价记录',
    },
    historyTableRoom: {
      'zh-HK': '房間',
      en: 'Room',
      'zh-CN': '房间',
    },
    historyTableType: {
      'zh-HK': '工種',
      en: 'Trade',
      'zh-CN': '工种',
    },
    historyTableQty: {
      'zh-HK': '數量',
      en: 'Qty',
      'zh-CN': '数量',
    },
    historyTableSubLow: {
      'zh-HK': '小計下限',
      en: 'Subtotal Low',
      'zh-CN': '小计下限',
    },
    historyTableSubHigh: {
      'zh-HK': '小計上限',
      en: 'Subtotal High',
      'zh-CN': '小计上限',
    },
    historyAreaTableRoom: {
      'zh-HK': '房間',
      en: 'Room',
      'zh-CN': '房间',
    },
    historyAreaTableRatio: {
      'zh-HK': '佔比',
      en: 'Ratio',
      'zh-CN': '占比',
    },
    // ── Contractor profile page ───────────────────────────────────────────
    contractorProfileTitle: {
      'zh-HK': '承包商檔案',
      en: 'Contractor Profile',
      'zh-CN': '承包商档案',
    },
    contractorCreditLevel: {
      'zh-HK': '信用等級：A',
      en: 'Credit level: A',
      'zh-CN': '信用等级：A',
    },
    contractorBrStatus: {
      'zh-HK': 'BR 驗證：已驗證',
      en: 'BR verification: Verified',
      'zh-CN': 'BR 验证：已验证',
    },
    contractorCompletionMetrics: {
      'zh-HK': '完工指標：92% 準時交付',
      en: 'Completion metrics: 92% on-time delivery',
      'zh-CN': '完工指标：92% 准时交付',
    },
    contractorRiskReview: {
      'zh-HK': '風險審查：延誤里程碑需跟進。',
      en: 'Risk review: Follow-up required for delayed milestone.',
      'zh-CN': '风险审查：延误里程碑需跟进。',
    },
    // ── Progress check-in page ────────────────────────────────────────────
    progressCheckInTitle: {
      'zh-HK': '進度打卡',
      en: 'Progress Check-In',
      'zh-CN': '进度打卡',
    },
    progressCheckInProject: {
      'zh-HK': '項目：',
      en: 'Project: ',
      'zh-CN': '项目：',
    },
    progressCheckInStageUpload: {
      'zh-HK': '階段上傳',
      en: 'Stage Upload',
      'zh-CN': '阶段上传',
    },
    progressCheckInUploadedAssets: {
      'zh-HK': '已上傳資產：',
      en: 'Uploaded assets: ',
      'zh-CN': '已上传资产：',
    },
    progressCheckInDelayIndicator: {
      'zh-HK': '延誤指示：在第 3 天和第 7 天監控閾值。',
      en: 'Delay indicator: monitor thresholds at 3 and 7 days.',
      'zh-CN': '延误指示：在第 3 天和第 7 天监控阈值。',
    },
    progressCheckInAcceptance: {
      'zh-HK': '驗收：',
      en: 'Acceptance: ',
      'zh-CN': '验收：',
    },
    progressCheckInAdmissibility: {
      'zh-HK': '可採納性提示：爭議導出需要證據標記。',
      en: 'Admissibility cue: evidence marker required for dispute exports.',
      'zh-CN': '可采纳性提示：争议导出需要证据标记。',
    },
    // ── Admin profile console page ────────────────────────────────────────
    adminConsoleTitle: {
      'zh-HK': '個人資料審核控制台',
      en: 'Profile Review Console',
      'zh-CN': '个人资料审核控制台',
    },
    adminConsoleSelectedUser: {
      'zh-HK': '已選用戶：',
      en: 'Selected user: ',
      'zh-CN': '已选用户：',
    },
    adminConsoleSearchLabel: {
      'zh-HK': '管理員用戶搜索',
      en: 'Admin User Search',
      'zh-CN': '管理员用户搜索',
    },
    adminConsoleResultCount: {
      'zh-HK': '目錄結果：',
      en: 'Directory results: ',
      'zh-CN': '目录结果：',
    },
    adminConsoleMsgOverrideRequested: {
      'zh-HK': '信任覆蓋已請求。',
      en: 'Trust override requested.',
      'zh-CN': '信任覆盖已请求。',
    },
    adminConsoleMsgOverrideConfirmed: {
      'zh-HK': '信任覆蓋已確認。',
      en: 'Trust override confirmed.',
      'zh-CN': '信任覆盖已确认。',
    },
    adminConsoleMsgNoOverride: {
      'zh-HK': '無可用的覆蓋請求。',
      en: 'No override request available.',
      'zh-CN': '无可用的覆盖请求。',
    },
    adminConsoleMsgSuspended: {
      'zh-HK': '已選用戶已暫停。',
      en: 'Selected user suspended.',
      'zh-CN': '已选用户已暂停。',
    },
    adminConsoleMsgActivated: {
      'zh-HK': '已選用戶已啟用。',
      en: 'Selected user activated.',
      'zh-CN': '已选用户已启用。',
    },
    adminConsoleMsgNoteAdded: {
      'zh-HK': '管理員備注已添加。',
      en: 'Admin note added.',
      'zh-CN': '管理员备注已添加。',
    },

    // ── Header / navigation ──────────────────────────────────────────────────
    topNavSignOut: {
      'zh-HK': '退出',
      en: 'Sign Out',
      'zh-CN': '退出',
    },
    sideNavHistory: {
      'zh-HK': '歷史記錄',
      en: 'History',
      'zh-CN': '历史记录',
    },

    // ── Mobile portal layout ─────────────────────────────────────────────────
    mobileMenuToggle: {
      'zh-HK': '選單',
      en: 'Menu',
      'zh-CN': '菜单',
    },
    sessionWarningSoon: {
      'zh-HK': '工作階段即將因閒置到期，請重新驗證以繼續受保護操作。',
      en: 'Session will expire soon due to inactivity. Re-authenticate to continue protected actions.',
      'zh-CN': '会话即将因闲置超时，请重新验证以继续受保护操作。',
    },
    sessionWarningReauth: {
      'zh-HK': '重新驗證',
      en: 'Re-authenticate',
      'zh-CN': '重新验证',
    },
    sessionExpiredBanner: {
      'zh-HK': '工作階段因閒置 30 分鐘已到期，受保護操作已被阻擋。',
      en: 'Session expired after 30 minutes of inactivity. Protected actions are blocked.',
      'zh-CN': '会话因闲置 30 分钟已到期，受保护操作已被阻止。',
    },
    sessionExpiredSignIn: {
      'zh-HK': '重新登入',
      en: 'Sign in again',
      'zh-CN': '重新登录',
    },
    mobileCloseNav: {
      'zh-HK': '關閉導航抽屜',
      en: 'Close navigation drawer',
      'zh-CN': '关闭导航抽屉',
    },

    // ── Renovation selection – tier / row labels ────────────────────────────
    renSelTierHigh: {
      'zh-HK': '高',
      en: 'High',
      'zh-CN': '高',
    },
    renSelTierMedium: {
      'zh-HK': '中',
      en: 'Mid',
      'zh-CN': '中',
    },
    renSelTierLow: {
      'zh-HK': '低',
      en: 'Low',
      'zh-CN': '低',
    },
    renSelLabelUnitPrice: {
      'zh-HK': '單價',
      en: 'Unit Price',
      'zh-CN': '单价',
    },
    renSelLabelQuantity: {
      'zh-HK': '數量',
      en: 'Qty',
      'zh-CN': '数量',
    },
    renSelLabelSubtotal: {
      'zh-HK': '合計',
      en: 'Subtotal',
      'zh-CN': '合计',
    },
    renSelFillIn: {
      'zh-HK': '請填寫',
      en: 'Enter',
      'zh-CN': '请填写',
    },
    renSelItemCount: {
      'zh-HK': '項',
      en: 'items',
      'zh-CN': '项',
    },

    // ── Renovation selection page ────────────────────────────────────────────
    renSelPageTitle: {
      'zh-HK': '選擇裝修',
      en: 'Select Renovation',
      'zh-CN': '选择装修',
    },
    renSelNoAnalysis: {
      'zh-HK': '未找到面積分析結果，請先回到面積計算頁面。',
      en: 'No area analysis found. Please return to the area calculation page first.',
      'zh-CN': '未找到面积分析结果，请先回到面积计算页面。',
    },
    renSelBackToArea: {
      'zh-HK': '返回面積計算',
      en: 'Back to Area Calculation',
      'zh-CN': '返回面积计算',
    },
    renSelSummaryHint: {
      'zh-HK': '選擇需要裝修的項目，檔位僅記錄偏好，不影響當前價格。',
      en: 'Select items to renovate. Tier preference is recorded but does not affect current pricing.',
      'zh-CN': '选择需要装修的项目，档位仅记录偏好，不影响当前价格。',
    },
    renSelChecked: {
      'zh-HK': '已勾選',
      en: 'Selected',
      'zh-CN': '已勾选',
    },
    renSelPricedItems: {
      'zh-HK': '計價項',
      en: 'Priced Items',
      'zh-CN': '计价项',
    },
    renSelTotal: {
      'zh-HK': '合計',
      en: 'Total',
      'zh-CN': '合计',
    },
    renSelPendingRooms: {
      'zh-HK': '待確認房間：',
      en: 'Unresolved rooms: ',
      'zh-CN': '待确认房间：',
    },
    renSelGoToBudget: {
      'zh-HK': '進入預算報價',
      en: 'Go to Budget Quotation',
      'zh-CN': '进入预算报价',
    },
    renSelBlockReason: {
      'zh-HK': '需至少一項已勾選且數量大於 0 的項目才可進入報價頁。',
      en: 'At least one selected item with a quantity greater than 0 is required to proceed.',
      'zh-CN': '需至少一项已勾选且数量大于 0 的项目才可进入报价页。',
    },
    renSelModuleDirectCost: {
      'zh-HK': '直接費用',
      en: 'Direct Costs',
      'zh-CN': '直接费用',
    },
    renSelModuleWater: {
      'zh-HK': '水工程',
      en: 'Plumbing',
      'zh-CN': '水工程',
    },
    renSelModuleElectric: {
      'zh-HK': '電工程',
      en: 'Electrical',
      'zh-CN': '电工程',
    },
    renSelRoomLivingDining: {
      'zh-HK': '客廳餐廳',
      en: 'Living & Dining',
      'zh-CN': '客厅餐厅',
    },
    renSelRoomMasterBed: {
      'zh-HK': '主臥',
      en: 'Master Bedroom',
      'zh-CN': '主卧',
    },
    renSelRoomSecondaryBed: {
      'zh-HK': '次臥',
      en: 'Secondary Bedroom',
      'zh-CN': '次卧',
    },
    renSelRoomKitchen: {
      'zh-HK': '廚房',
      en: 'Kitchen',
      'zh-CN': '厨房',
    },
    renSelRoomBathroom: {
      'zh-HK': '衛生間',
      en: 'Bathroom',
      'zh-CN': '卫生间',
    },
    renSelRoomBalcony: {
      'zh-HK': '陽台',
      en: 'Balcony',
      'zh-CN': '阳台',
    },
    renSelRoomPending: {
      'zh-HK': '待確認映射',
      en: 'Pending Mapping',
      'zh-CN': '待确认映射',
    },

    // ── Progress tracking page ───────────────────────────────────────────────
    progressCheckInTitle: {
      'zh-HK': '每日打卡',
      en: 'Daily Check-In',
      'zh-CN': '每日打卡',
    },
    progressCheckInItemCode: {
      'zh-HK': '工序代碼',
      en: 'Work Item Code',
      'zh-CN': '工序代码',
    },
    progressCheckInPercent: {
      'zh-HK': '完成百分比',
      en: 'Completion %',
      'zh-CN': '完成百分比',
    },
    progressCheckInMedia: {
      'zh-HK': '影像連結',
      en: 'Media URL',
      'zh-CN': '影像链接',
    },
    progressCheckInUpdatedAt: {
      'zh-HK': '更新時間',
      en: 'Updated At',
      'zh-CN': '更新时间',
    },
    progressCheckInCommentLabel: {
      'zh-HK': '備註',
      en: 'Comment',
      'zh-CN': '备注',
    },
    progressCheckInSubmit: {
      'zh-HK': '提交打卡',
      en: 'Submit Check-In',
      'zh-CN': '提交打卡',
    },
    progressAlertTitle: {
      'zh-HK': '停滯預警',
      en: 'Stall Alerts',
      'zh-CN': '停滞预警',
    },
    progressAlertSeverity: {
      'zh-HK': '嚴重度',
      en: 'Severity',
      'zh-CN': '严重度',
    },
    progressAlertNone: {
      'zh-HK': '目前未觸發預警',
      en: 'No active alerts',
      'zh-CN': '目前未触发预警',
    },
    progressAlertSevHigh: {
      'zh-HK': '高',
      en: 'High',
      'zh-CN': '高',
    },
    progressAlertSevMid: {
      'zh-HK': '中',
      en: 'Medium',
      'zh-CN': '中',
    },
    progressDelayTitle: {
      'zh-HK': '延誤報備',
      en: 'Delay Report',
      'zh-CN': '延误报备',
    },
    progressDelayReason: {
      'zh-HK': '原因',
      en: 'Reason',
      'zh-CN': '原因',
    },
    progressDelaySubmit: {
      'zh-HK': '提交報備',
      en: 'Submit Report',
      'zh-CN': '提交报备',
    },
    progressAcceptanceTitle: {
      'zh-HK': 'AI 驗收流程',
      en: 'AI Acceptance Workflow',
      'zh-CN': 'AI 验收流程',
    },
    progressAcceptanceProject: {
      'zh-HK': '項目：',
      en: 'Project: ',
      'zh-CN': '项目：',
    },
    progressAcceptanceUpload: {
      'zh-HK': '上傳進度照片',
      en: 'Upload progress photos',
      'zh-CN': '上传进度照片',
    },
    progressAcceptanceUploaded: {
      'zh-HK': '已上傳文件：',
      en: 'Uploaded files: ',
      'zh-CN': '已上传文件：',
    },
    progressAcceptanceDefectMarked: {
      'zh-HK': '已標記缺陷',
      en: 'Defect marked',
      'zh-CN': '已标记缺陷',
    },
    progressAcceptanceMarkDefect: {
      'zh-HK': '標記缺陷',
      en: 'Mark defect',
      'zh-CN': '标记缺陷',
    },
    progressAcceptanceConfirm: {
      'zh-HK': '確認驗收',
      en: 'Confirm acceptance',
      'zh-CN': '确认验收',
    },
    progressAcceptanceStatus: {
      'zh-HK': '狀態：',
      en: 'Status: ',
      'zh-CN': '状态：',
    },
    progressPaymentTitle: {
      'zh-HK': '混合付款摘要',
      en: 'Payment Plan Summary',
      'zh-CN': '混合付款摘要',
    },
    progressPaymentDeposit: {
      'zh-HK': '預付款：',
      en: 'Deposit: ',
      'zh-CN': '预付款：',
    },
    progressTimelineGenTitle: {
      'zh-HK': '生成標準工程進度表',
      en: 'Generate Standard Schedule',
      'zh-CN': '生成标准工程进度表',
    },
    progressTimelineGenStart: {
      'zh-HK': '開工日期',
      en: 'Start Date',
      'zh-CN': '开工日期',
    },
    progressTimelineGenMode: {
      'zh-HK': '工期模式',
      en: 'Calendar Mode',
      'zh-CN': '工期模式',
    },
    progressTimelineGenFixed: {
      'zh-HK': '固定 45 天',
      en: 'Fixed 45 Days',
      'zh-CN': '固定 45 天',
    },
    progressTimelineGenExtend: {
      'zh-HK': '假期順延',
      en: 'Holiday Extension',
      'zh-CN': '假期顺延',
    },
    progressTimelineGenBtn: {
      'zh-HK': '生成時間軸',
      en: 'Generate Timeline',
      'zh-CN': '生成时间轴',
    },
    progressCheckInHistoryTitle: {
      'zh-HK': '打卡紀錄',
      en: 'Check-In History',
      'zh-CN': '打卡记录',
    },
    progressCheckInHistoryEmpty: {
      'zh-HK': '暫無打卡紀錄',
      en: 'No check-ins yet',
      'zh-CN': '暂无打卡记录',
    },
    progressGanttWorkItem: {
      'zh-HK': '工序',
      en: 'Work Item',
      'zh-CN': '工序',
    },
    progressCellCompleted: {
      'zh-HK': '已完成',
      en: 'Completed',
      'zh-CN': '已完成',
    },
    progressCellPending: {
      'zh-HK': '未完成',
      en: 'Pending',
      'zh-CN': '未完成',
    },
    progressCellNonWorkDay: {
      'zh-HK': '非施工日',
      en: 'Non-work day',
      'zh-CN': '非施工日',
    },
    progressTimelineMobileTitle: {
      'zh-HK': '進度時間軸',
      en: 'Progress Timeline',
      'zh-CN': '进度时间轴',
    },
    progressAcceptanceMilestoneTitle: {
      'zh-HK': '驗收里程碑',
      en: 'Acceptance Milestones',
      'zh-CN': '验收里程碑',
    },
    progressAcceptanceMilestoneLinked: {
      'zh-HK': '綁定工序：',
      en: 'Linked Items: ',
      'zh-CN': '绑定工序：',
    },
    progressWorkItemNA: {
      'zh-HK': '不適用/N/A',
      en: 'N/A',
      'zh-CN': '不适用/N/A',
    },
    progressWorkItemDays: {
      'zh-HK': '天',
      en: 'days',
      'zh-CN': '天',
    },
    progressTimelinePayloadTitle: {
      'zh-HK': '時間軸匯入 Payload（Mock）',
      en: 'Timeline Import Payload (Mock)',
      'zh-CN': '时间轴导入 Payload（Mock）',
    },
    progressNodeTaskHint: {
      'zh-HK': '任務提示',
      en: 'Task Prompt',
      'zh-CN': '任务提示',
    },
    progressNodeSaving: {
      'zh-HK': '保存中…',
      en: 'Saving…',
      'zh-CN': '保存中…',
    },
    progressNodeSave: {
      'zh-HK': '保存',
      en: 'Save',
      'zh-CN': '保存',
    },
    progressNodeCancel: {
      'zh-HK': '取消',
      en: 'Cancel',
      'zh-CN': '取消',
    },
    progressNodeEditTitle: {
      'zh-HK': '點擊編輯',
      en: 'Click to edit',
      'zh-CN': '点击编辑',
    },
    progressNodeDetailTitle: {
      'zh-HK': '節點詳情',
      en: 'Node Details',
      'zh-CN': '节点详情',
    },
    progressNodeClosePanel: {
      'zh-HK': '關閉詳情面板',
      en: 'Close details panel',
      'zh-CN': '关闭详情面板',
    },
    progressNodeCloseBtn: {
      'zh-HK': '關閉',
      en: 'Close',
      'zh-CN': '关闭',
    },
    progressNodeLoading: {
      'zh-HK': '載入中…',
      en: 'Loading…',
      'zh-CN': '加载中…',
    },
    progressPhotoTitle: {
      'zh-HK': '完成照片',
      en: 'Completion Photos',
      'zh-CN': '完成照片',
    },
    progressPhotoEmpty: {
      'zh-HK': '暫無照片',
      en: 'No photos yet',
      'zh-CN': '暂无照片',
    },
    progressPhotoDelete: {
      'zh-HK': '刪除照片',
      en: 'Delete photo',
      'zh-CN': '删除照片',
    },
    progressPhotoUploading: {
      'zh-HK': '上傳中…',
      en: 'Uploading…',
      'zh-CN': '上传中…',
    },
    progressPhotoUpload: {
      'zh-HK': '+ 上傳照片',
      en: '+ Upload Photo',
      'zh-CN': '+ 上传照片',
    },
    progressPhotoLimitPrefix: {
      'zh-HK': '已達上限（',
      en: 'Limit reached (',
      'zh-CN': '已达上限（',
    },
    progressPhotoLimitSuffix: {
      'zh-HK': ' 張）',
      en: ' photos)',
      'zh-CN': ' 张）',
    },
    progressPhotoPreviewAlt: {
      'zh-HK': '大圖預覽',
      en: 'Full-size preview',
      'zh-CN': '大图预览',
    },
    progressStatusProcessing: {
      'zh-HK': '處理中…',
      en: 'Processing…',
      'zh-CN': '处理中…',
    },
    progressStatusCompleted: {
      'zh-HK': '✓ 已完成',
      en: '✓ Completed',
      'zh-CN': '✓ 已完成',
    },
    progressStatusMarkComplete: {
      'zh-HK': '標記為完成',
      en: 'Mark as Complete',
      'zh-CN': '标记为完成',
    },
    progressStatusCompletedAt: {
      'zh-HK': '完成時間：',
      en: 'Completed at: ',
      'zh-CN': '完成时间：',
    },
    progressStatusNotCompleted: {
      'zh-HK': '尚未完成',
      en: 'Not yet completed',
      'zh-CN': '尚未完成',
    },
    progressErrLoadNode: {
      'zh-HK': '載入節點詳情失敗，請重試',
      en: 'Failed to load node details. Please try again.',
      'zh-CN': '加载节点详情失败，请重试',
    },
    progressErrUpdateStatus: {
      'zh-HK': '更新狀態失敗，請重試',
      en: 'Failed to update status. Please try again.',
      'zh-CN': '更新状态失败，请重试',
    },
    progressErrUploadPhoto: {
      'zh-HK': '上傳照片失敗，請重試',
      en: 'Failed to upload photo. Please try again.',
      'zh-CN': '上传照片失败，请重试',
    },
    progressErrDeletePhoto: {
      'zh-HK': '刪除照片失敗，請重試',
      en: 'Failed to delete photo. Please try again.',
      'zh-CN': '删除照片失败，请重试',
    },

    // ── Budget quote page ────────────────────────────────────────────────────
    budgetNoSelection: {
      'zh-HK': '未找到選擇裝修結果，請先完成「選擇裝修」後再進入報價頁。',
      en: 'No renovation selection found. Please complete "Select Renovation" first.',
      'zh-CN': '未找到选择装修结果，请先完成「选择装修」后再进入报价页。',
    },
    budgetBackToSelection: {
      'zh-HK': '返回選擇裝修',
      en: 'Back to Renovation Selection',
      'zh-CN': '返回选择装修',
    },
    budgetTableHint: {
      'zh-HK': '僅顯示已勾選且數量大於 0 的項目，金額按客戶價計算。',
      en: 'Only shows selected items with quantity > 0. Amount is calculated at client price.',
      'zh-CN': '仅显示已勾选且数量大于 0 的项目，金额按客户价计算。',
    },
    budgetLoginPrompt: {
      'zh-HK': '登入後可自動儲存報價記錄',
      en: 'Sign in to automatically save quotation records',
      'zh-CN': '登录后可自动保存报价记录',
    },
    budgetLoginLink: {
      'zh-HK': '登入',
      en: 'Sign in',
      'zh-CN': '登录',
    },
    budgetAreaUnit: {
      'zh-HK': '尺',
      en: 'sq ft',
      'zh-CN': '尺',
    },
    budgetCurrencyUnit: {
      'zh-HK': 'HKD',
      en: 'HKD',
      'zh-CN': 'HKD',
    },
    budgetColModule: {
      'zh-HK': '模塊',
      en: 'Module',
      'zh-CN': '模块',
    },
    budgetColItem: {
      'zh-HK': '項目',
      en: 'Item',
      'zh-CN': '项目',
    },
    budgetColUnit: {
      'zh-HK': '單位',
      en: 'Unit',
      'zh-CN': '单位',
    },
    budgetColUnitPrice: {
      'zh-HK': '單價',
      en: 'Unit Price',
      'zh-CN': '单价',
    },
    budgetColQuantity: {
      'zh-HK': '數量',
      en: 'Qty',
      'zh-CN': '数量',
    },
    budgetColTier: {
      'zh-HK': '檔位',
      en: 'Tier',
      'zh-CN': '档位',
    },
    budgetColAmount: {
      'zh-HK': '金額',
      en: 'Amount',
      'zh-CN': '金额',
    },
    dashboardSelectProject: {
      'zh-HK': '選擇項目',
      en: 'Select Project',
      'zh-CN': '选择项目',
    },
    dashboardProjectNotStarted: {
      'zh-HK': '項目未開始',
      en: 'Not Started',
      'zh-CN': '项目未开始',
    },
    dashboardCompletedOf: {
      'zh-HK': '已完成 {n} 項 / 共 {m} 項',
      en: '{n} of {m} Completed',
      'zh-CN': '已完成 {n} 项 / 共 {m} 项',
    },
    dashboardNoProgressData: {
      'zh-HK': '暫無進度數據',
      en: 'No Progress Data',
      'zh-CN': '暂无进度数据',
    },
    dashboardStepAreaCalc: {
      'zh-HK': '面積計算',
      en: 'Area Calculation',
      'zh-CN': '面积计算',
    },
    dashboardStepRenovation: {
      'zh-HK': '選擇裝修方案',
      en: 'Renovation Selection',
      'zh-CN': '选择装修方案',
    },
    dashboardStepBudget: {
      'zh-HK': '預算報價',
      en: 'Budget Quote',
      'zh-CN': '预算报价',
    },
    dashboardStepCompleted: {
      'zh-HK': '已完成',
      en: 'Completed',
      'zh-CN': '已完成',
    },
    dashboardStepPending: {
      'zh-HK': '未完成',
      en: 'Pending',
      'zh-CN': '未完成',
    },
    dashboardViewProgress: {
      'zh-HK': '查看進度詳情',
      en: 'View Progress Details',
      'zh-CN': '查看进度详情',
    },
    dashboardNoProject: {
      'zh-HK': '暫無項目，請先上傳並分析平面圖',
      en: 'No projects yet. Start by uploading a floor plan.',
      'zh-CN': '暂无项目，请先上传并分析平面图',
    },
    dashboardGoToAreaCalc: {
      'zh-HK': '前往面積計算',
      en: 'Go to Area Calculation',
      'zh-CN': '前往面积计算',
    },
    dashboardAddNewProject: {
      'zh-HK': '＋ 新增項目',
      en: '＋ New Project',
      'zh-CN': '＋ 新增项目',
    },
    dashboardStepRooms: {
      'zh-HK': '{n} 個房間',
      en: '{n} rooms',
      'zh-CN': '{n} 个房间',
    },
    dashboardStepAreaSqft: {
      'zh-HK': '{n} 平方呎',
      en: '{n} sq ft',
      'zh-CN': '{n} 平方英尺',
    },
    dashboardStepWorkItems: {
      'zh-HK': '{n} 個工作項目',
      en: '{n} work items',
      'zh-CN': '{n} 个工作项目',
    },
    dashboardStepTotalBudget: {
      'zh-HK': '總預算',
      en: 'Total Budget',
      'zh-CN': '总预算',
    },
    dashboardStepNotDoneYet: {
      'zh-HK': '尚未完成',
      en: 'Not done yet',
      'zh-CN': '尚未完成',
    },
  },
} as const

function collectMissingKeys(messageSet: Record<string, MessageEntry>) {
  const requiredLocales = getSupportedLocales()

  return Object.entries(messageSet).flatMap(([key, translations]) =>
    requiredLocales.some((locale) => !translations[locale]) ? [key] : [],
  )
}

export function getMessageCatalogCoverage() {
  return {
    requiredLocales: getSupportedLocales(),
    complianceInventoryVersion: getComplianceInventoryVersion(),
    ui: {
      totalKeys: Object.keys(messages.ui).length,
      missingKeys: collectMissingKeys(messages.ui as Record<string, MessageEntry>),
    },
    legal: {
      totalKeys: Object.keys(messages.legal).length,
      missingKeys: collectMissingKeys(messages.legal as Record<string, MessageEntry>),
    },
  }
}

function resolveLegalMessage(key: keyof (typeof messages)['legal']) {
  try {
    return resolveComplianceCopy(key as string).text
  } catch {
    return messages.legal[key][DEFAULT_LOCALE]
  }
}

function resolveUiMessage(key: keyof (typeof messages)['ui'], locale: SupportedLocale) {
  const translations = messages.ui[key]
  const resolvedMessage = translations[locale] ?? translations[DEFAULT_LOCALE]

  if (!translations[locale] && locale !== DEFAULT_LOCALE) {
    recordLocalizationFallback({
      key: key as string,
      requestedLocale: locale,
      surface: 'ui-catalog',
    })
  }

  return resolvedMessage
}

export function resolveMessage(
  key: keyof (typeof messages)['legal'],
  requestedLocale: MessageLocale,
  context: 'legal',
): string
export function resolveMessage(
  key: keyof (typeof messages)['ui'],
  requestedLocale: MessageLocale,
  context: 'ui',
): string
export function resolveMessage(
  key: keyof (typeof messages)['legal'] | keyof (typeof messages)['ui'],
  requestedLocale: MessageLocale,
  context: MessageContext,
) {
  const locale = resolveDisplayLocale({ requestedLocale, isLegalCopy: context === 'legal' })

  if (context === 'legal') {
    return resolveLegalMessage(key as keyof (typeof messages)['legal'])
  }

  return resolveUiMessage(key as keyof (typeof messages)['ui'], locale)
}

export function resolvePaymentMethodLabel(
  method: 'card' | 'fps_qr' | 'ewallet' | 'bank_transfer',
  locale: SupportedLocale,
) {
  switch (method) {
    case 'card':
      return resolveMessage('paymentMethodCard', locale, 'ui')
    case 'fps_qr':
      return resolveMessage('paymentMethodFpsQr', locale, 'ui')
    case 'ewallet':
      return resolveMessage('paymentMethodEwallet', locale, 'ui')
    case 'bank_transfer':
      return resolveMessage('paymentMethodBankTransfer', locale, 'ui')
    default:
      return method
  }
}

export function resolvePaymentStageLabel(stageCode: string, stageLabel: string, locale: SupportedLocale) {
  switch (stageCode) {
    case 'demolition':
      return resolveMessage('paymentsStageDemolition', locale, 'ui')
    case 'plumbing':
      return resolveMessage('paymentsStagePlumbing', locale, 'ui')
    default:
      return stageLabel
  }
}

export function resolvePaymentStatusLabel(status: string, locale: SupportedLocale) {
  switch (status) {
    case 'scheduled':
      return resolveMessage('paymentsReleaseScheduled', locale, 'ui')
    case 'pending':
      return resolveMessage('paymentsReleasePending', locale, 'ui')
    case 'paid':
      return resolveMessage('paymentsReleasePaid', locale, 'ui')
    case 'failed':
      return resolveMessage('paymentsReleaseFailed', locale, 'ui')
    case 'cancelled':
      return resolveMessage('paymentsReleaseCancelled', locale, 'ui')
    case 'refunded':
      return resolveMessage('paymentsReleaseRefunded', locale, 'ui')
    case 'disputed':
      return resolveMessage('paymentsReleaseDisputed', locale, 'ui')
    case 'partial':
      return resolveMessage('paymentsStatusPartial', locale, 'ui')
    default:
      return status
  }
}

export function resolvePaymentRiskLevelLabel(level: string, locale: SupportedLocale) {
  switch (level) {
    case 'low':
      return resolveMessage('paymentsRiskLow', locale, 'ui')
    case 'medium':
      return resolveMessage('paymentsRiskMedium', locale, 'ui')
    case 'high':
      return resolveMessage('paymentsRiskHigh', locale, 'ui')
    default:
      return level
  }
}

export function resolvePaymentRiskReasonLabel(reasonCode: string, locale: SupportedLocale) {
  switch (reasonCode) {
    case 'high-precompletion-paid-ratio':
      return resolveMessage('paymentsReasonHighPrecompletionPaidRatio', locale, 'ui')
    default:
      return reasonCode
  }
}

export function resolvePaymentActorRoleLabel(role: 'homeowner' | 'contractor' | 'admin', locale: SupportedLocale) {
  switch (role) {
    case 'homeowner':
      return resolveMessage('paymentsActorHomeowner', locale, 'ui')
    case 'contractor':
      return resolveMessage('paymentsActorContractor', locale, 'ui')
    case 'admin':
      return resolveMessage('paymentsActorAdmin', locale, 'ui')
    default:
      return role
  }
}

export function resolvePaymentEvidenceTypeLabel(
  evidenceType: 'transfer_receipt' | 'screenshot' | 'note' | 'system_audit',
  locale: SupportedLocale,
) {
  switch (evidenceType) {
    case 'transfer_receipt':
      return resolveMessage('paymentsEvidenceTransferReceipt', locale, 'ui')
    case 'screenshot':
      return resolveMessage('paymentsEvidenceScreenshot', locale, 'ui')
    case 'note':
      return resolveMessage('paymentsEvidenceNote', locale, 'ui')
    case 'system_audit':
      return resolveMessage('paymentsEvidenceSystemAudit', locale, 'ui')
    default:
      return evidenceType
  }
}

export function resolveAcceptanceReleaseStateLabel(
  releaseState: 'blocked' | 'partial_released' | 'fully_released',
  locale: SupportedLocale,
) {
  switch (releaseState) {
    case 'blocked':
      return resolveMessage('paymentsReleasePending', locale, 'ui')
    case 'partial_released':
      return resolveMessage('paymentsStatusPartial', locale, 'ui')
    case 'fully_released':
      return resolveMessage('paymentsReleasePaid', locale, 'ui')
    default:
      return releaseState
  }
}