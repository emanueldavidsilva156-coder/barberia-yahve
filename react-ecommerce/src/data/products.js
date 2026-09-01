// Catalogo base del e-commerce.
// Este archivo es la fuente de datos que usa el script `npm run seed`
// para cargar la coleccion "products" en Firestore.
// La aplicacion NO lee de aca: siempre consulta Firestore.
// El campo `category` debe coincidir con los ids de src/constants/categories.js.

export const products = [
  {
    name: 'Pomada Clasica Efecto Mate',
    description:
      'Pomada de fijacion fuerte y acabado mate. Base de agua, facil de retirar y sin residuo graso. Ideal para peinados con volumen y texturas definidas.',
    price: 8900,
    stock: 15,
    category: 'cabello',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1626784215021-2e39ccf971cd?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Cera Moldeadora Brillo Natural',
    description:
      'Cera de fijacion media con brillo natural. Permite reformar el peinado durante el dia sin endurecer el cabello.',
    price: 7600,
    stock: 20,
    category: 'cabello',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1631730359585-38a4935cbec4?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Shampoo Fortificante Menta',
    description:
      'Shampoo de uso diario con extracto de menta y biotina. Limpia en profundidad, refresca el cuero cabelludo y aporta cuerpo al cabello fino.',
    price: 9800,
    stock: 12,
    category: 'cabello',
    brand: 'Nordic Barber',
    image:
      'https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Tonico Anticaida Intensivo',
    description:
      'Tonico sin enjuague con cafeina y niacinamida. Estimula el foliculo y reduce la caida estacional. Aplicar 5 pulsaciones por noche.',
    price: 14500,
    stock: 6,
    category: 'cabello',
    brand: 'Nordic Barber',
    image:
      'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Aceite para Barba Sandalo',
    description:
      'Mezcla de jojoba, argan y sandalo. Hidrata la piel debajo de la barba, elimina la picazon y deja un acabado suave y disciplinado.',
    price: 11200,
    stock: 18,
    category: 'barba',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1621607512022-6aecc4fed814?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Balsamo Modelador de Barba',
    description:
      'Balsamo con manteca de karite y cera de abeja. Controla el vello rebelde y define la forma de barbas medias y largas.',
    price: 10400,
    stock: 10,
    category: 'barba',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Shampoo Especifico para Barba',
    description:
      'Limpieza suave con pH balanceado para el vello facial. No reseca la piel y prepara la barba para el aceite o el balsamo.',
    price: 8700,
    stock: 14,
    category: 'barba',
    brand: 'Nordic Barber',
    image:
      'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Cera de Bigote Fijacion Extra',
    description:
      'Cera solida de fijacion extra fuerte para bigote estilo clasico. Formato lata de 15 g con aplicacion en frio.',
    price: 6300,
    stock: 0,
    category: 'barba',
    brand: 'Old Line',
    image:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Navaja de Barbero Acero Japones',
    description:
      'Navaja recta con mango de madera de nogal y hoja intercambiable de acero japones. Incluye 10 hojas de repuesto.',
    price: 32000,
    stock: 5,
    category: 'afeitado',
    brand: 'Old Line',
    image:
      'https://images.unsplash.com/photo-1596728325488-58c87691e9af?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Brocha de Afeitar Pelo Sintetico',
    description:
      'Brocha de fibra sintetica de alta densidad con mango equilibrado. Genera espuma cremosa y abundante en segundos.',
    price: 15800,
    stock: 9,
    category: 'afeitado',
    brand: 'Old Line',
    image:
      'https://images.unsplash.com/photo-1621607505153-1f4a10bef0ff?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Crema de Afeitar Sandalo y Avena',
    description:
      'Crema concentrada de alto rendimiento. Protege la piel del roce de la hoja y evita la irritacion post afeitado.',
    price: 9400,
    stock: 16,
    category: 'afeitado',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1571875257727-256c39da42af?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'After Shave Calmante sin Alcohol',
    description:
      'Locion post afeitado con aloe vera y alantoina. Calma el enrojecimiento al instante y no genera ardor.',
    price: 10900,
    stock: 11,
    category: 'afeitado',
    brand: 'Nordic Barber',
    image:
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Peine de Carbono Antiestatico',
    description:
      'Peine de fibra de carbono resistente al calor. Dientes pulidos a mano que no tironean ni generan electricidad estatica.',
    price: 4800,
    stock: 25,
    category: 'accesorios',
    brand: 'Old Line',
    image:
      'https://images.unsplash.com/photo-1590159983013-d640d1a5fbb3?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Tijera Profesional 6.5"',
    description:
      'Tijera de corte en acero inoxidable con tornillo de tension regulable y apoyadedos desmontable. Incluye estuche rigido.',
    price: 38500,
    stock: 4,
    category: 'accesorios',
    brand: 'Old Line',
    image:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Capa de Corte Impermeable',
    description:
      'Capa profesional de poliester impermeable con cierre a presion y cuello ajustable. Repele el pelo cortado.',
    price: 12700,
    stock: 8,
    category: 'accesorios',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1521490683712-35a1cb733eb5?auto=format&fit=crop&w=800&q=80'
  },
  {
    name: 'Kit Regalo Barba Completo',
    description:
      'Estuche de madera con aceite, balsamo, shampoo de barba, peine y tijera de precision. La opcion mas elegida para regalar.',
    price: 42900,
    stock: 7,
    category: 'accesorios',
    brand: 'Ema Grooming',
    image:
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80'
  }
]
