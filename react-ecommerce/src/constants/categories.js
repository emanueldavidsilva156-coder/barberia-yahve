/** Categorias disponibles para navegar el catalogo. El id coincide con el campo `category` en Firestore. */
export const categories = [
  { id: 'cabello', name: 'Cabello' },
  { id: 'barba', name: 'Barba' },
  { id: 'afeitado', name: 'Afeitado' },
  { id: 'accesorios', name: 'Accesorios' }
]

/** Devuelve el nombre visible de una categoria a partir de su id. */
export const getCategoryName = (categoryId) =>
  categories.find((category) => category.id === categoryId)?.name ?? categoryId
