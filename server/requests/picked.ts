// What a request asks for: the type picked on the form, its extras and shipping, and the price they come to.
import type { ChosenAddon, CommissionType } from '../../shared/types'
import { fail } from '../core/errors'
import { priceAddons } from './slots'

interface Picked {
  typeName: string
  typeId: number | null
  /** The estimate; null for "something else" without extras, and for a type whose price is agreed later. */
  price: number | null
  shipping: { address: string; fee: number } | undefined
  addons: ChosenAddon[]
}

/**
 * Reads the type, extras and address a request picked, against what is on offer right now, and prices
 * them here: an amount sent by the form is never trusted. Refuses a type that is gone or full.
 */
export function pickedType(types: CommissionType[], data: { typeId: string; addons: string; address: string }): Picked {
  const type = data.typeId ? types.find((t) => t.id === Number(data.typeId)) : null
  if (data.typeId && !type) return fail(400, 'That commission type is not available.')

  if (type?.slotsLeft === 0)
    return fail(403, `All slots for "${type.name}" are taken right now. Please pick something else or check back soon.`)

  // A price agreed after the request has no starting price, so shares of it come to nothing yet.
  const onRequest = type?.onRequest ?? false
  let price = type && !onRequest ? type.price : null

  const addons = priceAddons(data.addons, price ?? 0, type?.id ?? null)
  const extras = addons.reduce((sum, addon) => sum + addon.amount, 0)
  if (extras > 0 || price !== null) price = (price ?? 0) + extras

  // A type that ships a physical item needs an address, and its shipping is part of the price.
  const fee = type?.shipping ?? null
  if (fee !== null) {
    if (!data.address) return fail(400, 'Please add the address to send it to.')
    price = (price ?? 0) + fee
  }

  return {
    typeName: type?.name ?? '',
    typeId: type?.id ?? null,
    // The extras and shipping chosen are kept, and the artist sets the whole price once it is agreed.
    price: onRequest ? null : price,
    shipping: fee === null ? undefined : { address: data.address, fee },
    addons,
  }
}
