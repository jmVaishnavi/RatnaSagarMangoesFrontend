export const MARQUEE_ITEMS = [
  'GI-Tagged Ratnagiri Alphonso',
  '100% Organic & Chemical-Free',
  'Naturally Ripened',
  'No Carbide · No Pesticides',
  'Direct From Family Orchards',
  'Est. 2019 · Konkan, Maharashtra',
  'Pune & Bangalore Online Orders',
]

export const STATS = [
  { value: 7, suffix: '+', label: 'years of orchard heritage since 2019' },
  { value: 5000, suffix: '+', label: 'satisfied families served' },
  { value: 97, suffix: '+', label: 'cities reached across India' },
]

export const RIPENESS_LEVELS = [
  {
    id: 'semi-ripe',
    name: 'Naturally Mature',
    tagline: 'Ideal for gradual home ripening',
    daysToEat: '4–5',
    segments: 1,
    cardBg: '#3A2316',
    description:
      'Harvested at full natural maturity without forced ripening. Well-suited for families preferring mangoes that gradually turn golden over the week.',
    unitLabel: 'days for natural ripening at room temperature',
  },
  {
    id: 'ready',
    name: 'Balanced Ready',
    tagline: 'Fragrant & gently yielding',
    daysToEat: '1–2',
    segments: 2,
    cardBg: '#462A19',
    description:
      'Curated for peak sweetness and subtle natural aroma. Keep at ambient temperature briefly, chill before slicing, and enjoy authentic Konkan richness.',
    unitLabel: 'days — ideal slicing window',
  },
  {
    id: 'aamras',
    name: 'Peak Aamras',
    tagline: 'Full aroma & velvety pulp',
    daysToEat: 'Now',
    segments: 3,
    cardBg: '#5A3117',
    description:
      'Fully matured with rich saffron flesh and sweet fragrance — ideal for preparing traditional Aamras, desserts and festive family meals.',
    unitLabel: 'ready to prepare fresh Aamras',
  },
]

export const ORCHARD_TRAITS = {
  left: [
    {
      title: 'Mineral-rich soil',
      note: 'Traditional Konkan orchards',
      icon: 'soil',
    },
    {
      title: 'Coastal climate',
      note: 'Sun-ripened along Ratnagiri',
      icon: 'wind',
    },
    {
      title: 'Natural patience',
      note: 'Ripened without artificial heat',
      icon: 'hay',
    },
  ],
  right: [
    {
      title: 'Handpicked',
      note: 'Harvested at peak maturity',
      icon: 'hand',
    },
    {
      title: 'Zero carbide',
      note: 'No harmful chemicals or pesticides',
      icon: 'shield',
    },
    {
      title: 'Farmer first',
      note: 'Fair pricing, sustainable practices',
      icon: 'truck',
    },
  ],
}

export const ORCHARD_STEPS = [
  {
    number: '01',
    title: 'Cultivate',
    description: 'Grown sustainably in the mineral-rich soils of Jakadevi, Ratnagiri.',
  },
  {
    number: '02',
    title: 'Handpick',
    description: 'Each mango is selectively harvested at peak maturity — never early.',
  },
  {
    number: '03',
    title: 'Grade & Pack',
    description: 'Weighed carefully into Small, Medium and Large dozens without cold storage.',
  },
  {
    number: '04',
    title: 'Dispatch',
    description: 'Dispatched directly from our family orchards to your doorstep.',
  },
]

export const COMPARISON_ROWS = [
  {
    feature: 'Certified GI-Tagged Origin',
    ours: { status: 'yes', text: 'Direct from Ratnagiri & Devgad orchards' },
    mandi: { status: 'partial', text: 'Mixed lots from multiple regions' },
    supermarket: { status: 'no', text: 'Rarely traceable to a single farm' },
  },
  {
    feature: 'Natural Ripening Process',
    ours: { status: 'yes', text: '100% carbide-free & chemical-free' },
    mandi: { status: 'no', text: 'Frequently artificially ripened' },
    supermarket: { status: 'partial', text: 'Cold-storage ripening chambers' },
  },
  {
    feature: 'No Cold Storage',
    ours: { status: 'yes', text: 'Packed fresh the same day as harvest' },
    mandi: { status: 'partial', text: 'Passes through multiple intermediaries' },
    supermarket: { status: 'no', text: 'Extended chilled shelf storage' },
  },
  {
    feature: 'Transparent Weight Grading',
    ours: { status: 'yes', text: 'Small (150–180 g), Medium (180–210 g), King (210–230 g)' },
    mandi: { status: 'partial', text: 'Inconsistent mixed crates' },
    supermarket: { status: 'partial', text: 'Sold individually at varying weights' },
  },
  {
    feature: 'Sustainable Farming Heritage',
    ours: { status: 'yes', text: 'Cultivated responsibly since 2019' },
    mandi: { status: 'no', text: 'Unknown cultivation practices' },
    supermarket: { status: 'no', text: 'Large-scale aggregator supply' },
  },
  {
    feature: 'Corporate & Wedding Gifting',
    ours: { status: 'yes', text: 'Custom hampers & bulk pricing via WhatsApp' },
    mandi: { status: 'no', text: 'No bespoke gift packaging' },
    supermarket: { status: 'no', text: 'Standard retail pricing only' },
  },
]

export const TRUST_ITEMS = [
  {
    title: 'Est. 2019',
    description: 'Family-run orchards rooted in Jakadevi, Ratnagiri, Maharashtra.',
  },
  {
    title: 'GI-Tagged',
    description: 'Genuine certified Ratnagiri Alphonso provenance in every box.',
  },
  {
    title: 'Chemical-Free',
    description: 'Zero calcium carbide, zero harmful pesticides, zero artificial polish.',
  },
  {
    title: 'Direct Supply',
    description: 'Online orders for Pune & Bangalore; bulk & pan-India enquiries on WhatsApp.',
  },
]

export const TESTIMONIALS = [
  {
    name: 'Mayur More',
    role: 'Actor, Kota Factory',
    quote:
      'These Alphonso mangoes are simply the best! Sweet, juicy, and full of authentic Ratnagiri flavor. Highly recommended!',
  },
  {
    name: 'Priya S.',
    role: 'Mumbai',
    quote:
      'Amazing quality! Delivered fresh and on time. Best mangoes I have ever had!',
  },
  {
    name: 'Rahul K.',
    role: 'Pune',
    quote:
      'We ordered 10 kg for our family and everyone loved it. Will order again next season!',
  },
  {
    name: 'Sneha M.',
    role: 'Bangalore',
    quote:
      'Perfect for gifting! Beautiful packaging and heavenly taste.',
  },
]

export const FAQS = [
  {
    question: 'Which cities are available for direct online ordering?',
    answer:
      'Direct website ordering is currently available for Pune and Bangalore, with delivery charges included in our listed box prices. For all other cities across India, please select "Other city" in the location picker to enquire directly with us on WhatsApp.',
  },
  {
    question: 'How are the mango size grades classified?',
    answer:
      'Every box contains 12 hand-graded mangoes. Small measures 150–180 g per fruit, Medium (our best seller) measures 180–210 g per fruit, and Large / King Size measures 210–230 g per fruit.',
  },
  {
    question: 'What varieties are offered?',
    answer:
      'We offer three classic Konkan harvests: GI-tagged Ratnagiri Alphonso (Hapus), traditional Konkan Pairi, and coastal Devgad Hapus — each available in Small, Medium and Large dozen boxes.',
  },
  {
    question: 'Are your mangoes completely free from carbide and chemicals?',
    answer:
      'Yes. Our family orchards cultivate mangoes sustainably with zero calcium carbide, no harmful pesticides and no artificial ripening agents. Every fruit matures naturally under the Konkan sun.',
  },
  {
    question: 'How can we place corporate, wedding or bulk orders?',
    answer:
      'Minimum bulk orders begin at 5 dozen with custom gift packaging and competitive bulk pricing. Please reach out directly via WhatsApp from the Corporate Orders section on our Shop page.',
  },
]
