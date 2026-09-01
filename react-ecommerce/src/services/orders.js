import {
  addDoc,
  collection,
  doc,
  increment,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore'
import { db } from './firebase'

const ORDERS_COLLECTION = 'orders'
const PRODUCTS_COLLECTION = 'products'

/**
 * Genera el documento de la orden en Firestore y descuenta el stock vendido.
 *
 * @param {object} params
 * @param {{ name: string, email: string, phone: string }} params.buyer Datos del comprador.
 * @param {Array<{ id: string, name: string, price: number, quantity: number }>} params.items Productos adquiridos.
 * @param {number} params.total Precio total de la compra.
 * @returns {Promise<string>} Id del documento de la orden generada.
 */
export const createOrder = async ({ buyer, items, total }) => {
  const order = {
    buyer,
    items: items.map(({ id, name, price, quantity }) => ({
      id,
      name,
      price,
      quantity,
      subtotal: price * quantity
    })),
    total,
    createdAt: serverTimestamp()
  }

  const orderRef = await addDoc(collection(db, ORDERS_COLLECTION), order)

  // El stock se actualiza despues de crear la orden: si esta escritura falla,
  // la compra del usuario ya quedo registrada y el ajuste se puede rehacer.
  const batch = writeBatch(db)
  items.forEach(({ id, quantity }) => {
    batch.update(doc(db, PRODUCTS_COLLECTION, id), {
      stock: increment(-quantity)
    })
  })
  await batch.commit()

  return orderRef.id
}
