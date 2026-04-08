import { useUiStore } from '../../../app/store'
import { resolveMessage, resolvePaymentMethodLabel } from '../../../i18n/messages'
import { SUPPORTED_PAYMENT_METHODS } from '../constants'

export function PaymentMethodDrawer() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section>
      <h4>{resolveMessage('paymentsMethodsTitle', locale, 'ui')}</h4>
      <ul>
        {SUPPORTED_PAYMENT_METHODS.map((method) => (
          <li key={method}>{resolvePaymentMethodLabel(method, locale)}</li>
        ))}
      </ul>
    </section>
  )
}
