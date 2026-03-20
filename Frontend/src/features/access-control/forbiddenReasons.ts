import { resolveMessage } from '../../i18n/messages'

export type ForbiddenReasonCode =
  | 'access_denied'
  | 'role_scope_denied'
  | 'session_expired'
  | 'verification_pending'
  | 'risk_restricted'

export type ForbiddenReason = {
  code: ForbiddenReasonCode
  title: string
  detail: string
}

const forbiddenReasons: Record<ForbiddenReasonCode, ForbiddenReason> = {
  access_denied: {
    code: 'access_denied',
    title: resolveMessage('accessDeniedTitle', 'zh-HK', 'legal'),
    detail: 'This route is not available under the current role or project scope.',
  },
  role_scope_denied: {
    code: 'role_scope_denied',
    title: resolveMessage('accessDeniedTitle', 'zh-HK', 'legal'),
    detail: 'This surface is hidden in owner personal scope and direct access is forbidden.',
  },
  session_expired: {
    code: 'session_expired',
    title: resolveMessage('sessionExpiredTitle', 'zh-HK', 'legal'),
    detail: 'The 30-minute idle timeout has elapsed. Re-authenticate before protected actions continue.',
  },
  verification_pending: {
    code: 'verification_pending',
    title: resolveMessage('accessDeniedTitle', 'zh-HK', 'legal'),
    detail: 'Verification is pending, so this protected workflow remains blocked.',
  },
  risk_restricted: {
    code: 'risk_restricted',
    title: resolveMessage('accessDeniedTitle', 'zh-HK', 'legal'),
    detail: 'Current red-risk controls restrict this route until the warning is resolved.',
  },
}

export function resolveForbiddenReason(code?: string | null) {
  if (!code) {
    return forbiddenReasons.access_denied
  }

  return forbiddenReasons[code as ForbiddenReasonCode] ?? forbiddenReasons.access_denied
}