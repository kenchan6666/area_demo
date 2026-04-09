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