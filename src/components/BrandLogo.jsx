import { SITE_CONFIG } from '../config/siteConfig'

/**
 * RatnaSagar Mangoes Navbar logo (transparent RGBA emblem with integrated wordmark).
 */
export default function BrandLogo({ compact = false }) {
  if (SITE_CONFIG.logoUrl) {
    return (
      <img
        src={SITE_CONFIG.logoUrl}
        alt={SITE_CONFIG.brandName}
        className={
          compact
            ? 'h-12 w-auto object-contain'
            : 'h-[54px] w-auto object-contain md:h-[66px]'
        }
      />
    )
  }

  return (
    <span className="font-editorial text-[26px] tracking-[-0.025em] text-[#2C1A10]">
      RatnaSagar<span className="text-[#C97A16]">.</span>
    </span>
  )
}
