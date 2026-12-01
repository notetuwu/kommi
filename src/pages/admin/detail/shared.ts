import type { CommissionDetail } from '../../../../shared/types'

/** Runs an API call that returns the fresh commission, and reports problems as a toast. */
export type Run = (action: () => Promise<CommissionDetail>, done?: string) => Promise<boolean>
