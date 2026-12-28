/**
 * Authentic RatnaSagar Mangoes configuration (sourced from ratnasagarmangoes.in).
 * Replace logoUrl with your uploaded logo file path whenever ready.
 */
export const SITE_CONFIG = {
  brandName: 'RatnaSagar Mangoes',
  shortBrand: 'RatnaSagar',
  tagline: 'Taste the Sweetness of Konkan',
  established: '2019',
  origin: 'Jakadevi, Ratnagiri, Konkan, Maharashtra 415620',
  // Uses Vite BASE_URL so the logo works on both localhost and GitHub Pages subpath
  logoUrl: `${import.meta.env.BASE_URL}logo-nav.png`,
  // Real contact numbers from ratnasagarmangoes.in
  phones: {
    puneAndOthers: '+91 7620864696',
    bangalore: '+91 8806509523',
  },
  whatsappNumbers: {
    default: '917620864696',
    bangalore: '918806509523',
  },
  supportEmail: 'ratnasagarmangoes@gmail.com',
  instagramUrl: 'https://instagram.com/ratnasagarmangoes',
  facebookUrl: 'https://www.facebook.com/share/1Aq9BP831x/?mibextid=wwXIfr',
  serviceableDistricts: ['Pune', 'Bangalore'],
}

export function buildWhatsAppUrl(message, district = 'Pune') {
  const raw =
    district === 'Bangalore'
      ? SITE_CONFIG.whatsappNumbers.bangalore
      : SITE_CONFIG.whatsappNumbers.default
  const cleanNumber = raw.replace(/\D/g, '')
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`
}

export function buildOtherCityWhatsAppUrl(customCity = '') {
  const cityLabel = customCity.trim()
    ? ` for delivery to ${customCity.trim()}`
    : ' for a location outside Pune and Bangalore'
  return buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.brandName}, I would like to enquire about ordering GI-tagged Alphonso, Pairi or Devgad mangoes${cityLabel}.`
  )
}

export function buildCorporateWhatsAppUrl(companyNote = '') {
  const extra = companyNote.trim() ? ` Requirement: ${companyNote.trim()}` : ''
  return buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.brandName}, I would like to enquire about Corporate, Wedding or Bulk Mango Orders (minimum 5 dozen) with custom packaging and bulk pricing.${extra}`
  )
}
