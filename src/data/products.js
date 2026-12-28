import mangoAlphonso from '../assets/mango-alphonso.png'
import mangoPairi from '../assets/mango-pairi.png'
import mangoDevgad from '../assets/mango-devgad.png'

export const HERO_MANGO_IMAGE = mangoAlphonso

export const MANGO_SIZES = ['Small', 'Medium', 'Large']

/**
 * RatnaSagar Mangoes catalogue.
 * Alphonso pricing directly reflects ratnasagarmangoes.in (Pune & Bangalore hubs).
 * Pairi & Devgad are included per your updated three-variety requirement.
 */
export const PRODUCTS = [
  {
    id: 'alphonso',
    slug: 'alphonso',
    number: 'No. 01',
    name: 'Alphonso',
    origin: 'Ratnagiri GI-Tagged Hapus',
    badge: 'GI-Tagged',
    shortNote: 'Signature saffron sweetness, refined aroma and silky fibreless pulp.',
    weight: '1 Dozen Box',
    heat: 'GI-Tagged',
    cardBg: '#F6F3EC',
    image: mangoAlphonso,
    goodOn: 'Fresh dining, traditional Aamras, desserts and gifting',
    allergen: '100% organic, chemical-free and carbide-free.',
    description:
      'Authentic GI-tagged Ratnagiri Alphonso mangoes cultivated using traditional methods in the mineral-rich soils of Konkan. Handpicked at peak maturity and ripened naturally with zero artificial agents.',
    sizes: {
      Small: { label: 'Small', weight: '150–180 g / fruit', price: 650, bangalorePrice: 1000, packNote: '1 Dozen · Small grade' },
      Medium: { label: 'Medium', weight: '180–210 g / fruit', price: 750, bangalorePrice: 1100, packNote: '1 Dozen · Best Seller' },
      Large: { label: 'Large', weight: '210–230 g / fruit', price: 850, bangalorePrice: 1300, packNote: '1 Dozen · King Size' },
    },
    whatsInside: [
      '12 hand-graded GI-tagged Ratnagiri Alphonso mangoes',
      '100% chemical-free and carbide-free cultivation',
      'Packed fresh on the day of harvest without cold storage',
      'Protective ventilated crate designed for safe transit',
    ],
    howToUse: [
      'Unbox upon arrival and arrange mangoes gently in a cool, ventilated dry space.',
      'Allow natural ripening under ambient room warmth until fragrant near the stem.',
      'Refrigerate briefly before serving for balanced chilled sweetness.',
      'Ideal for slicing fresh, traditional Aamras, and celebratory family gifting.',
    ],
  },
  {
    id: 'pairi',
    slug: 'pairi',
    number: 'No. 02',
    name: 'Pairi',
    origin: 'Konkan Orchard Pairi',
    badge: 'Traditional Aamras',
    shortNote: 'Vibrant blush skin with rich, fragrant sweet-tart juice.',
    weight: '1 Dozen Box',
    heat: 'Carbide-Free',
    cardBg: '#F2ECE1',
    image: mangoPairi,
    goodOn: 'Classic Aamras, festive meals, kulfi and fresh slices',
    allergen: '100% organic, chemical-free and carbide-free.',
    description:
      'A classic Konkan favourite prized across Maharashtra households for its lively aroma and generous golden juice — traditionally paired with Alphonso for rich, full-bodied Aamras.',
    sizes: {
      Small: { label: 'Small', weight: '150–180 g / fruit', price: 600, bangalorePrice: 920, packNote: '1 Dozen · Small grade' },
      Medium: { label: 'Medium', weight: '180–210 g / fruit', price: 700, bangalorePrice: 1020, packNote: '1 Dozen · Medium grade' },
      Large: { label: 'Large', weight: '210–230 g / fruit', price: 800, bangalorePrice: 1200, packNote: '1 Dozen · King Size' },
    },
    whatsInside: [
      '12 hand-selected Ratnagiri orchard Pairi mangoes',
      'Naturally ripened with zero carbide or wax coatings',
      'Same-day farm packing without cold-storage holding',
      'Breathable cushioned harvest box',
    ],
    howToUse: [
      'Rest in a dry ventilated room until the natural blush aroma develops.',
      'Roll gently between palms to release lush traditional juice for Aamras.',
      'Blend harmoniously with Ratnagiri Alphonso for authentic festive flavour.',
      'Consume chilled within a few days of reaching full ripeness.',
    ],
  },
  {
    id: 'devgad',
    slug: 'devgad',
    number: 'No. 03',
    name: 'Devgad',
    origin: 'Devgad Coastal Hapus',
    badge: 'In Stock',
    shortNote: 'Delicate thin skin, concentrated sweetness and coastal fragrance.',
    weight: '1 Dozen Box',
    heat: 'GI-Tagged',
    cardBg: '#F6F3EC',
    image: mangoDevgad,
    goodOn: 'Executive gifting, fine dining and fresh tasting',
    allergen: '100% organic, chemical-free and carbide-free.',
    description:
      'Grown along the sunlit coastal orchards of Devgad in Maharashtra. Celebrated for thin golden skin, a slender stone and intensely aromatic saffron flesh.',
    sizes: {
      Small: { label: 'Small', weight: '150–180 g / fruit', price: 720, bangalorePrice: 1080, packNote: '1 Dozen · Small grade' },
      Medium: { label: 'Medium', weight: '180–210 g / fruit', price: 820, bangalorePrice: 1200, packNote: '1 Dozen · Medium grade' },
      Large: { label: 'Large', weight: '210–230 g / fruit', price: 940, bangalorePrice: 1400, packNote: '1 Dozen · King Size' },
    },
    whatsInside: [
      '12 carefully graded Devgad coastal Hapus mangoes',
      'Authentic orchard provenance and natural ripening',
      'Zero artificial polish, ripening gas or harmful pesticides',
      'Export-grade protective box ideal for gifting',
    ],
    howToUse: [
      'Keep in the box with lid slightly open at ambient temperature.',
      'Allow natural golden colour and sweet fragrance to emerge.',
      'Slice close to the slender seed to enjoy generous velvety cheeks.',
      'Recommended for premium family tables and corporate gifting.',
    ],
  },
]

export const TRIO_IMAGES = [
  { src: mangoPairi, alt: 'Pairi mango' },
  { src: mangoAlphonso, alt: 'Ratnagiri Alphonso mango' },
  { src: mangoDevgad, alt: 'Devgad mango' },
]

export function getUnitPrice(product, size = 'Medium', district = 'Pune') {
  const s = product.sizes?.[size] || product.sizes?.Medium
  if (!s) return 0
  return district === 'Bangalore' && s.bangalorePrice ? s.bangalorePrice : s.price
}

export function getPricingBundles(district = 'Pune') {
  const isBlr = district === 'Bangalore'
  return [
    {
      id: 'one-dozen',
      title: '1 Dozen Box',
      price: isBlr ? 1100 : 750,
      subtitle: 'Alphonso · Medium (180–210 g)',
      badge: 'Best Seller',
      featured: false,
      cta: 'Order 1 dozen',
      image: mangoAlphonso,
      imageBg: '#EBE7DC',
      features: [
        'GI-tagged Ratnagiri Alphonso',
        'Delivery charges included for Pune & Bangalore',
      ],
      cartProduct: {
        id: `alphonso-Medium-${district}`,
        productId: 'alphonso',
        name: 'Alphonso',
        size: 'Medium',
        subtitle: `Medium (180–210 g) · 1 Dozen`,
        weight: '1 Dozen Box',
        price: isBlr ? 1100 : 750,
        image: mangoAlphonso,
        slug: 'alphonso',
      },
    },
    {
      id: 'value-crate',
      title: '6 Dozen Value Crate',
      price: isBlr ? 4500 : 3500,
      subtitle: 'Alphonso · Medium (Save up to ₹2,100)',
      badge: 'Most Popular',
      featured: true,
      cta: 'Order value crate',
      image: mangoAlphonso,
      isTrio: true,
      imageBg: '#3D2719',
      features: [
        '72 hand-graded Ratnagiri mangoes',
        'Ideal for families, celebrations & sharing',
        'Substantial seasonal savings included',
      ],
      cartProduct: {
        id: `value-crate-Medium-${district}`,
        productId: 'value-crate',
        name: '6 Dozen Value Crate',
        size: 'Medium',
        subtitle: `Medium (180–210 g) · 6 Dozen`,
        weight: '6 Dozen Crate',
        price: isBlr ? 4500 : 3500,
        image: mangoAlphonso,
        slug: 'alphonso',
      },
    },
    {
      id: 'two-dozen',
      title: '2 Dozen Box',
      price: isBlr ? 2100 : 1450,
      subtitle: 'Alphonso · Medium (24 fruits)',
      badge: 'Save ₹50–₹100',
      featured: false,
      cta: 'Order 2 dozen',
      image: mangoDevgad,
      imageBg: '#EBE7DC',
      features: [
        'Packed fresh on the day of harvest',
        'Balanced value for medium households',
      ],
      cartProduct: {
        id: `two-dozen-Medium-${district}`,
        productId: 'two-dozen',
        name: '2 Dozen Alphonso Box',
        size: 'Medium',
        subtitle: `Medium (180–210 g) · 2 Dozen`,
        weight: '2 Dozen Box',
        price: isBlr ? 2100 : 1450,
        image: mangoDevgad,
        slug: 'alphonso',
      },
    },
  ]
}

export const ALL_SHOP_ITEMS = PRODUCTS

export function getProductBySlug(slug) {
  return PRODUCTS.find((p) => p.slug === slug) || PRODUCTS[0]
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}
