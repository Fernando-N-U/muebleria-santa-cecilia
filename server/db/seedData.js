const PRODUCTS = [
  {
    sku: 'MSC-SAL-001',
    name: 'Sofá Lima 3 cuerpos',
    category: 'Salas',
    description:
      'Sofá de tres cuerpos con estructura de madera tornillo y tapizado en tela lino. Cojines de espuma de alta densidad y patas de madera natural. Ideal para salas familiares de 20 m² a 30 m².',
    priceCents: 189000,
    material: 'Madera tornillo y tela lino',
    color: 'Arena',
    widthCm: 210,
    heightCm: 85,
    depthCm: 90,
    stock: 6,
    imagePath: '/img/products/sofa-lima.png'
  },
  {
    sku: 'MSC-SAL-002',
    name: 'Sofá cama Ica',
    category: 'Salas',
    description:
      'Sofá cama con sistema de apertura tipo clic-clac, tapizado antimanchas y estructura reforzada de pino. Incluye dos cojines decorativos. Perfecto para visitas o ambientes pequeños.',
    priceCents: 149000,
    material: 'Pino y tela antimanchas',
    color: 'Gris grafito',
    widthCm: 190,
    heightCm: 95,
    depthCm: 90,
    stock: 3,
    imagePath: '/img/products/sofa-cama-ica.png'
  },
  {
    sku: 'MSC-SAL-003',
    name: 'Sillón Huacachina',
    category: 'Salas',
    description:
      'Sillón individual con brazos de madera y tapizado en cuero sintético de tacto suave. Una pieza de acento que combina con salas modernas y clásicas.',
    priceCents: 89000,
    material: 'Madera y cuero sintético',
    color: 'Camel',
    widthCm: 85,
    heightCm: 80,
    depthCm: 90,
    stock: 4,
    imagePath: '/img/products/sillon-huacachina.png'
  },
  {
    sku: 'MSC-COM-001',
    name: 'Comedor Paracas 6 sillas',
    category: 'Comedores',
    description:
      'Juego de comedor en madera de cedro con acabado protector. Mesa de 1.80 m con seis sillas tapizadas. Capacidad para seis personas.',
    priceCents: 259000,
    material: 'Madera de cedro',
    color: 'Natural',
    widthCm: 180,
    heightCm: 76,
    depthCm: 90,
    stock: 2,
    imagePath: '/img/products/comedor-paracas.png'
  },
  {
    sku: 'MSC-SAL-004',
    name: 'Mesa de centro Nazca',
    category: 'Salas',
    description:
      'Mesa de centro baja con tablero de MDF enchapado en roble y base de madera. Superficie amplia para libros, bandejas y decoración.',
    priceCents: 45000,
    material: 'MDF enchapado en roble',
    color: 'Nogal',
    widthCm: 110,
    heightCm: 42,
    depthCm: 60,
    stock: 8,
    imagePath: '/img/products/mesa-centro-nazca.png'
  },
  {
    sku: 'MSC-DOR-001',
    name: 'Cama Pisco 2 plazas',
    category: 'Dormitorios',
    description:
      'Cama de dos plazas con cabecera tapizada y base de madera tornillo. Incluye tablero central y refuerzos laterales. Colchón no incluido.',
    priceCents: 175000,
    material: 'Madera tornillo y tapiz',
    color: 'Wengue',
    widthCm: 160,
    heightCm: 110,
    depthCm: 200,
    stock: 3,
    imagePath: '/img/products/cama-pisco.png'
  },
  {
    sku: 'MSC-DOR-002',
    name: 'Ropero Chincha 6 puertas',
    category: 'Dormitorios',
    description:
      'Ropero de melamina 18 mm con seis puertas, barra de colgar y entrepaños regulables. Herrajes metálicos de cierre suave. Armado incluido en Ica.',
    priceCents: 215000,
    material: 'Melamina 18 mm',
    color: 'Blanco mate',
    widthCm: 240,
    heightCm: 220,
    depthCm: 60,
    stock: 2,
    imagePath: '/img/products/ropero-chincha.png'
  },
  {
    sku: 'MSC-DOR-003',
    name: 'Velador Paracas',
    category: 'Dormitorios',
    description:
      'Velador de dos cajones con jaladores de madera. Compacto y funcional, ideal para acompañar la cama Pisco en dormitorios juveniles y de huéspedes.',
    priceCents: 32000,
    material: 'Madera tornillo',
    color: 'Natural',
    widthCm: 45,
    heightCm: 55,
    depthCm: 40,
    stock: 10,
    imagePath: '/img/products/velador-paracas.png'
  },
  {
    sku: 'MSC-OFI-001',
    name: 'Escritorio Ica con cajonera',
    category: 'Oficina',
    description:
      'Escritorio de 1.40 m con estructura de acero y tablero de MDF. Cajonera lateral de tres niveles con guías metálicas. Ideal para trabajo remoto.',
    priceCents: 98000,
    material: 'MDF y acero',
    color: 'Blanco y nogal',
    widthCm: 140,
    heightCm: 76,
    depthCm: 60,
    stock: 5,
    imagePath: '/img/products/escritorio-ica.png'
  },
  {
    sku: 'MSC-OFI-002',
    name: 'Silla ergonómica Chincha',
    category: 'Oficina',
    description:
      'Silla de oficina con respaldo de malla transpirable, altura regulable y base giratoria de cinco puntos. Soporte lumbar ajustable.',
    priceCents: 42000,
    material: 'Malla y acero',
    color: 'Negro',
    widthCm: 60,
    heightCm: 95,
    depthCm: 60,
    stock: 12,
    imagePath: '/img/products/silla-chincha.png'
  },
  {
    sku: 'MSC-ALM-001',
    name: 'Biblioteca Nazca 5 niveles',
    category: 'Almacenamiento',
    description:
      'Biblioteca abierta de cinco niveles con estructura de melamina reforzada. Capacidad aproximada de 120 libros. Anclaje a pared incluido.',
    priceCents: 68000,
    material: 'Melamina',
    color: 'Nogal',
    widthCm: 90,
    heightCm: 180,
    depthCm: 30,
    stock: 4,
    imagePath: '/img/products/biblioteca-nazca.png'
  },
  {
    sku: 'MSC-ALM-002',
    name: 'Vitrina Huacachina',
    category: 'Almacenamiento',
    description:
      'Vitrina con puertas de vidrio templado y estructura de madera. Dos entrepaños interiores para vajilla y objetos decorativos.',
    priceCents: 76000,
    material: 'Madera y vidrio templado',
    color: 'Natural',
    widthCm: 100,
    heightCm: 170,
    depthCm: 40,
    stock: 2,
    imagePath: '/img/products/vitrina-huacachina.png'
  }
];

const EMPLOYEES = [
  {
    name: 'Administración Santa Cecilia',
    email: 'admin@santacecilia.pe',
    password: 'admin123',
    role: 'admin'
  },
  {
    name: 'Ventas Santa Cecilia',
    email: 'vendedor@santacecilia.pe',
    password: 'vendedor123',
    role: 'vendedor'
  },
  {
    name: 'Logística Santa Cecilia',
    email: 'entregas@santacecilia.pe',
    password: 'entregas123',
    role: 'logistica'
  }
];

module.exports = { PRODUCTS, EMPLOYEES };
