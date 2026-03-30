import { useState } from 'react'
import { Link } from 'react-router-dom'

import { MobileModal } from '../../../components/MobileModal'
import { recordUxSignal } from '../../../services/performanceTelemetry'
import { useSessionTimeoutFlow } from '../../../services/sessionTimeoutFlow'
import type { ChatbotServiceStatus } from '../../../types/domain'

function useVoiceAffordance() {
  const [isVoiceReady] = useState(
    typeof window !== 'undefined' && 'speechSynthesis' in window,
  )
  const [isListening, setIsListening] = useState(false)

  function toggleListening() {
    setIsListening((previous) => !previous)
    recordUxSignal('chatbot_voice_toggled', { nextState: !isListening })
  }

  return { isVoiceReady, isListening, toggleListening }
}

type ChatbotMobilePanelProps = {
  chatbot: ChatbotServiceStatus
}

export function ChatbotMobilePanel({ chatbot }: ChatbotMobilePanelProps) {
  const [open, setOpen] = useState(false)
  const { isVoiceReady, isListening, toggleListening } = useVoiceAffordance()
  const { warningState } = useSessionTimeoutFlow()
  const isOutage = chatbot.status === 'degraded' || chatbot.status === 'unavailable'
  const isDisabled = warningState.isProtectedActionBlocked || isOutage

  return (
    <section className="chatbot-mobile-panel" data-testid="chatbot-mobile-panel">
      <button
        type="button"
        className="mobile-chatbot-trigger"
        onClick={() => setOpen(true)}
        disabled={isDisabled}
        aria-label={isOutage ? 'Chat assistant unavailable' : 'Open Chat Assistant'}
      >
        {isOutage ? 'Chat Assistant Unavailable' : 'Open Chat Assistant'}
      </button>

      {isOutage ? (
        <p data-testid="chatbot-outage-message">
          {chatbot.outageMessage ?? '聊天機器人暫時無法使用，請前往客服中心。'}
          {' '}
          <Link to={chatbot.fallbackSupportRoute}>客服中心</Link>
        </p>
      ) : null}

      <MobileModal open={open} onClose={() => setOpen(false)} title="Mobile Chat Assistant">
        <div className="chatbot-mobile-shell" data-testid="chatbot-mobile-shell">
          <p>Neutral support guidance with fast FAQ shortcuts for renovation workflows.</p>
          <div className="chatbot-faq-actions">
            <button type="button">Progress delay help</button>
            <button type="button">Budget variance FAQ</button>
            <button type="button">Evidence export help</button>
          </div>
          <button
            type="button"
            className="voice-affordance-button"
            data-testid="voice-affordance-button"
            onClick={toggleListening}
            disabled={!isVoiceReady || warningState.isProtectedActionBlocked}
          >
            {isListening ? 'Stop Cantonese Voice' : 'Start Cantonese Voice'}
          </button>
        </div>
      </MobileModal>
    </section>
  )
}