import { type dataTagSymbol, type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import type { CommissionDetail, Showcase } from '../../shared/types'
import { showToast } from '../ui/toast'
import { queries } from './queries'

interface SaveOptions<Input, Answer> {
  /** The call to the server. */
  save: (input: Input) => Promise<Answer>
  /** The query this call answers with a fresh copy of. The compiler checks that the two match. */
  stores?: { queryKey: QueryKey & { [dataTagSymbol]: NoInfer<Answer> } }
  /** Queries that are out of date after this, and are loaded again. */
  refreshes?: { queryKey: QueryKey }[]
  /** A short note once it worked. */
  done?: string | ((answer: Answer, input: Input) => string)
  onSaved?: (answer: Answer, input: Input) => void
  onFailed?: (error: Error, input: Input) => void
  /** For forms that show a problem themselves, from `error`; otherwise it appears as a toast. */
  showsOwnError?: boolean
}

/**
 * Everything that changes something on the server goes through this. It is the only way to save:
 *
 *   const remove = useSave({ save: api.deleteType, stores: queries.types(), done: 'Type deleted' })
 *   <Button loading={remove.isPending} onClick={() => remove.mutate(type.id)}>
 */
export function useSave<Answer, Input = void>(options: SaveOptions<Input, Answer>) {
  const cache = useQueryClient()
  const { save, stores, refreshes = [], done, onSaved, onFailed, showsOwnError } = options

  return useMutation({
    mutationFn: (input: Input) => save(input),
    onSuccess: async (answer, input) => {
      if (stores) {
        // A load that started before the change would bring the old state back.
        await cache.cancelQueries({ queryKey: stores.queryKey })
        cache.setQueryData<unknown>(stores.queryKey, answer)
      }

      for (const { queryKey } of refreshes) void cache.invalidateQueries({ queryKey })
      if (done) showToast(typeof done === 'string' ? done : done(answer, input))
      onSaved?.(answer, input)
    },
    onError: (error, input) => {
      if (!showsOwnError) showToast(error.message, 'error')
      onFailed?.(error, input)
    },
  })
}

/** A save that the server answers with the whole, fresh commission. */
export const useSaveCommission = <Input = void>(
  id: number,
  options: Omit<SaveOptions<Input, CommissionDetail>, 'stores'>,
) => useSave({ ...options, stores: queries.commission(id) })

/** A save that the server answers with the whole, fresh portfolio and reviews. The public pages show them too. */
export const useSaveShowcase = <Input = void>(options: Omit<SaveOptions<Input, Showcase>, 'stores' | 'refreshes'>) =>
  useSave({ ...options, stores: queries.showcase(), refreshes: [queries.site(), queries.gallery()] })
