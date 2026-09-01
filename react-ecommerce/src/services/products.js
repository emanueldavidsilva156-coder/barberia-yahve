import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase'

const PRODUCTS_COLLECTION = 'products'

/** Normaliza un documento de Firestore al formato que consumen los componentes. */
const mapProduct = (snapshot) => ({ id: snapshot.id, ...snapshot.data() })

const byName = (a, b) => a.name.localeCompare(b.name, 'es')

/**
 * Obtiene el listado de productos ordenado por nombre.
 *
 * El ordenamiento se resuelve en el cliente a proposito: combinar `where` con
 * `orderBy` sobre campos distintos obligaria a crear un indice compuesto en
 * Firestore, y el catalogo es lo bastante chico para no justificarlo.
 *
 * @param {string} [categoryId] Si se indica, filtra por categoria.
 */
export const getProducts = async (categoryId) => {
  const productsRef = collection(db, PRODUCTS_COLLECTION)

  const productsQuery = categoryId
    ? query(productsRef, where('category', '==', categoryId))
    : productsRef

  const snapshot = await getDocs(productsQuery)
  return snapshot.docs.map(mapProduct).sort(byName)
}

/**
 * Obtiene un producto por su id de documento.
 * @returns {Promise<object|null>} null si el documento no existe.
 */
export const getProductById = async (productId) => {
  const productRef = doc(db, PRODUCTS_COLLECTION, productId)
  const snapshot = await getDoc(productRef)

  return snapshot.exists() ? mapProduct(snapshot) : null
}
