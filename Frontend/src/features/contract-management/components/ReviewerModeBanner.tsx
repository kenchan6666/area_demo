import type { ReviewerRole } from '../services/permissionPolicy'

type ReviewerModeBannerProps = {
  roleType: ReviewerRole
}

export function ReviewerModeBanner({ roleType }: ReviewerModeBannerProps) {
  const roleLabels: Record<ReviewerRole, string> = {
    legal: '法律顧問',
    consultant: '諮詢顧問',
  }

  return (
    <div className="cm-card" role="status" data-testid="reviewer-mode-banner">
      <strong>只讀模式</strong> — 您正以 {roleLabels[roleType]} 身分查閱此合約，無法進行編輯或簽署。
    </div>
  )
}
