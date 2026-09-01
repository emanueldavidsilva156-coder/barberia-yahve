/**
 * Carga el catalogo inicial en la coleccion "products" de Firestore.
 *
 * Uso:  npm run seed
 * Requiere un archivo .env con las variables VITE_FIREBASE_*.
 *
 * El script es idempotente: si la coleccion ya tiene documentos, no vuelve a
 * cargarlos salvo que se ejecute con --force.
 */
import 'dotenv/config'
import { initializeApp } from 'firebase/app'
import { addDoc, collection, getDocs, getFirestore } from 'firebase/firestore'
import { products } from '../src/data/products.js'

const REQUIRED_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID'
]

const missing = REQUIRED_VARS.filter((name) => !process.env[name])

if (missing.length > 0) {
  console.error('Faltan variables de entorno en el archivo .env:')
  missing.forEach((name) => console.error(`  - ${name}`))
  console.error('\nCopia .env.example como .env y completa las credenciales de Firebase.')
  process.exit(1)
}

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
})

const db = getFirestore(app)
const productsRef = collection(db, 'products')
const force = process.argv.includes('--force')

const seed = async () => {
  const existing = await getDocs(productsRef)

  if (!existing.empty && !force) {
    console.log(
      `La coleccion "products" ya tiene ${existing.size} documentos. No se cargo nada.`
    )
    console.log('Para cargar el catalogo de nuevo: npm run seed -- --force')
    return
  }

  console.log(`Cargando ${products.length} productos en Firestore...`)

  for (const product of products) {
    const created = await addDoc(productsRef, product)
    console.log(`  + ${product.name} (${created.id})`)
  }

  console.log('\nCatalogo cargado correctamente.')
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nError al cargar el catalogo:', error.message)
    process.exit(1)
  })
