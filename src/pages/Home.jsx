import Hero from '../components/Hero'
import TravellingJar from '../components/TravellingJar'
import BrandStory from '../components/BrandStory'
import HeatSelector from '../components/HeatSelector'
import Ingredients from '../components/Ingredients'
import CookingStory from '../components/CookingStory'
import ProductGrid from '../components/ProductGrid'
import CrowdCalculator from '../components/CrowdCalculator'
import Comparison from '../components/Comparison'
import Pricing from '../components/Pricing'
import FAQ from '../components/FAQ'
import Newsletter from '../components/Newsletter'
import CorporateOrders from '../components/CorporateOrders'
import Footer from '../components/Footer'
import { GlidePanel, GlideStack } from '../components/GlidePanel'

export default function Home() {
  return (
    <>
      <TravellingJar />
      <Hero />
      <BrandStory />
      <HeatSelector />

      <Ingredients />

      {/* Main mango animation above stays 100% intact and unwrapped.
          Glide panels begin at ProductGrid -> CorporateOrders -> CrowdCalculator. */}
      <GlideStack>
        <GlidePanel
          id="glide-product-grid"
          zIndex={10}
          bgClass="bg-[#EBE7DC]"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-corporate-orders"
        >
          <ProductGrid />
        </GlidePanel>

        <GlidePanel
          id="glide-corporate-orders"
          zIndex={20}
          isSheet
          bgClass="bg-[#2C1A10]"
          sheetBorderClass="border-t border-[#E8AB37]/30"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-crowd-calculator"
        >
          <CorporateOrders />
        </GlidePanel>

        <GlidePanel
          id="glide-crowd-calculator"
          zIndex={25}
          isSheet
          bgClass="bg-[#EBE7DC]"
          sheetBorderClass="border-t border-[#D6CEBF]"
        >
          <CrowdCalculator />
        </GlidePanel>
      </GlideStack>

      <div className="relative z-[26] bg-[#EBE7DC]">
        <CookingStory />
        <Comparison />
        <Pricing />
      </div>

      {/* Bottom GlidePanel stack: Newsletter -> FAQ -> Footer */}
      <GlideStack>
        <GlidePanel
          id="glide-newsletter"
          zIndex={28}
          bgClass="bg-[#EBE7DC]"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-faq"
        >
          <Newsletter />
        </GlidePanel>

        <GlidePanel
          id="glide-faq"
          zIndex={32}
          isSheet
          bgClass="bg-[#EBE7DC]"
          sheetBorderClass="border-t border-[#D6CEBF]"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-footer"
        >
          <FAQ />
        </GlidePanel>

        <GlidePanel
          id="glide-footer"
          zIndex={40}
          bgClass="bg-[#2C1A10] border-t border-[#E8AB37]/30 shadow-[0_-18px_46px_rgba(20,10,5,0.28)]"
        >
          <Footer />
        </GlidePanel>
      </GlideStack>
    </>
  )
}
