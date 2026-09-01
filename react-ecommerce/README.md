# Barberia Ema | E-commerce con React + Firestore

Single Page Application de e-commerce de productos de barberia (pomadas, ceras, aceites
para barba, herramientas de afeitado y accesorios), construida con React, React Router y
Firebase Firestore como base de datos.

Proyecto final del curso de React de Coderhouse.

---

## Stack

| Herramienta | Uso |
| --- | --- |
| React 18 | Componentes, hooks y Virtual DOM |
| Vite | Bundler y servidor de desarrollo |
| React Router 6 | Navegacion sin recarga (SPA) |
| React Context | Estado global del carrito |
| Firebase / Firestore | Base de datos de productos y ordenes |
| Bootstrap 5 + SASS | Estilado y sistema de grilla |

---

## Puesta en marcha

### 1. Instalar dependencias

```bash
cd react-ecommerce
npm install
```

### 2. Configurar Firebase

1. Crear un proyecto en [console.firebase.google.com](https://console.firebase.google.com).
2. Crear una base de datos **Firestore** (modo produccion o prueba).
3. En *Configuracion del proyecto > Tus apps > Web*, copiar las credenciales del SDK.
4. Copiar el archivo de ejemplo y completar los valores:

```bash
cp .env.example .env          # Linux / macOS / Git Bash
copy .env.example .env        # Windows CMD / PowerShell
```

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

> El archivo `.env` esta en `.gitignore`, por lo que las credenciales no se suben al
> repositorio. Se envian al profesor por el medio indicado en la consigna.

### 3. Cargar el catalogo en Firestore

```bash
npm run seed
```

Crea la coleccion `products` con los 16 productos definidos en
[src/data/products.js](src/data/products.js). El script no duplica datos: si la coleccion
ya tiene documentos avisa y no hace nada. Para volver a cargarla:

```bash
npm run seed -- --force
```

### 4. Levantar la aplicacion

```bash
npm run dev
```

Disponible en `http://localhost:5173`.

Para generar el build de produccion:

```bash
npm run build
npm run preview
```

---

## Reglas de seguridad de Firestore

Para el entorno de cursada alcanza con lectura publica de productos y escritura de ordenes:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} {
      allow read: if true;
      allow write: if false;   // el catalogo se carga con el script de seed
    }
    match /orders/{orderId} {
      allow create: if true;
      allow read, update, delete: if false;
    }
  }
}
```

> Nota: el script `npm run seed` y el descuento de stock del checkout necesitan permiso de
> escritura sobre `products`. Para correr el seed, poner temporalmente
> `allow write: if true` en `/products`, o usar el modo de prueba de Firestore.

---

## Estructura del proyecto

```
react-ecommerce/
├── scripts/
│   └── seed.js                     # Carga del catalogo en Firestore
├── src/
│   ├── components/
│   │   ├── NavBar/                 # Navegacion + acceso a categorias
│   │   ├── CartWidget/             # Icono de carrito con total de unidades
│   │   ├── ItemListContainer/      # Contenedor: consulta Firestore
│   │   ├── ItemList/               # Presentacion: grilla de productos
│   │   ├── Item/                   # Tarjeta individual
│   │   ├── ItemDetailContainer/    # Contenedor: producto por id
│   │   ├── ItemDetail/             # Presentacion del detalle
│   │   ├── ItemCount/              # Selector de unidades con validaciones
│   │   ├── Cart/                   # Vista del carrito
│   │   ├── CartItem/               # Fila de producto en el carrito
│   │   ├── CheckoutForm/           # Formulario y generacion de la orden
│   │   ├── Loader/                 # Spinner reutilizable
│   │   ├── Footer/
│   │   └── NotFound/               # Ruta 404
│   ├── constants/categories.js
│   ├── context/
│   │   ├── CartContext.jsx         # Estado global del carrito
│   │   └── NotificationContext.jsx # Avisos flotantes (toasts)
│   ├── data/products.js            # Catalogo base para el seed
│   ├── services/
│   │   ├── firebase.js             # Inicializacion del SDK
│   │   ├── products.js             # getProducts / getProductById
│   │   └── orders.js               # createOrder
│   ├── styles/
│   ├── utils/formatPrice.js
│   ├── App.jsx                     # Layout y rutas
│   └── main.jsx                    # Providers y montaje
├── .env.example
└── vite.config.js
```

---

## Rutas

| Ruta | Componente | Descripcion |
| --- | --- | --- |
| `/` | `ItemListContainer` | Catalogo completo |
| `/category/:categoryId` | `ItemListContainer` | Catalogo filtrado por categoria |
| `/item/:itemId` | `ItemDetailContainer` | Detalle del producto |
| `/cart` | `Cart` | Carrito con subtotales y total |
| `/checkout` | `CheckoutForm` | Datos del comprador y confirmacion |
| `*` | `NotFound` | 404 |

Categorias disponibles: `cabello`, `barba`, `afeitado`, `accesorios`.

---

## Modelo de datos

### Coleccion `products`

```js
{
  name: 'Pomada Clasica Efecto Mate',
  description: 'Pomada de fijacion fuerte y acabado mate...',
  price: 8900,
  stock: 15,
  category: 'cabello',       // cabello | barba | afeitado | accesorios
  brand: 'Ema Grooming',
  image: 'https://...'
}
```

### Coleccion `orders`

Se genera un documento al confirmar la compra:

```js
{
  buyer: { name: 'Emanuel Silva', email: 'ema@mail.com', phone: '1122334455' },
  items: [
    { id: 'abc123', name: 'Pomada Clasica', price: 8900, quantity: 2, subtotal: 17800 }
  ],
  total: 17800,
  createdAt: Timestamp        // serverTimestamp() de Firestore
}
```

Al confirmar, la app tambien descuenta el stock vendido con un `writeBatch`, y le muestra
al usuario el **id de la orden** generado por Firestore.

---

## Decisiones de implementacion

- **Contenedor / presentacion.** `ItemListContainer` y `ItemDetailContainer` resuelven el
  pedido de datos y los estados de carga y error; `ItemList`, `Item` e `ItemDetail` solo
  reciben props y renderizan.
- **Cancelacion de efectos.** Los `useEffect` que consultan Firestore usan un flag
  `isActive` en su funcion de limpieza para no actualizar el estado de un componente
  desmontado (evita el warning al cambiar de categoria rapido).
- **Stock real disponible.** `ItemDetail` calcula `stock - cantidad ya en el carrito`, para
  no ofrecer unidades que el usuario ya reservo.
- **ItemCount.** Valida minimo 1, tope por stock, campo vacio y valores no enteros. Se
  oculta cuando el producto se agrega al carrito y se reemplaza por los accesos "Ir al
  carrito" y "Seguir comprando".
- **Persistencia del carrito.** El carrito se guarda en `localStorage`, asi no se pierde al
  refrescar la pagina.
- **Renderizado condicional.** Loaders durante las consultas, "producto sin stock",
  "carrito vacio", errores de red y 404.
