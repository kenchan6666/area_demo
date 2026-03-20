import { useState } from 'react'

import { MobileModal } from '../../../components/MobileModal'
import { recordUxSignal } from '../../../services/performanceTelemetry'
import { useSessionTimeoutFlow } from '../../../services/sessionTimeoutFlow'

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

export function ChatbotMobilePanel() {
  const [open, setOpen] = useState(false)
  const { isVoiceReady, isListening, toggleListening } = useVoiceAffordance()
  const { warningState } = useSessionTimeoutFlow()

  return (
    <section className="chatbot-mobile-panel" data-testid="chatbot-mobile-panel">
      <button
        type="button"
        className="mobile-chatbot-trigger"
        onClick={() => setOpen(true)}
        disabled={warningState.isProtectedActionBlocked}
      >
        Open Chat Assistant
      </button>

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