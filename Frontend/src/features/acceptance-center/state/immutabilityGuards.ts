import type { AcceptanceCaseRecord } from '../types/acceptanceCenter.types'

export function assertMutable(acceptanceCase: AcceptanceCaseRecord) {
  if (acceptanceCase.immutableAfterSignOff || acceptanceCase.finalSignOffAt) {
    const err = new Error('Acceptance history is immutable after final sign-off.')
    ;(err as Error & { code?: string }).code = 'immutable_history_violation'
    throw err
  }
}

export function canMutate(acceptanceCase: AcceptanceCaseRecord) {
  return !(acceptanceCase.immutableAfterSignOff || acceptanceCase.finalSignOffAt)
}
