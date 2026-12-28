import { Link } from 'react-router-dom'

const PAGES = {
  shipping: {
    eyebrow: 'Help',
    title: 'Shipping and returns',
    intro: 'Orders are packed fresh and dispatched within two working days.',
    blocks: [
      {
        heading: 'Where we ship',
        body: 'We currently ship across the United States, the United Kingdom and Nigeria. Orders over $30 ship free automatically.',
      },
      {
        heading: 'Returns & damaged jars',
        body: 'Because spices are food items, opened jars cannot be returned. If a glass jar arrives cracked or broken, email us a photo within 7 days and we will send a replacement immediately.',
      },
    ],
  },
  connect: {
    eyebrow: 'Wholesale',
    title: 'Connect your store',
    intro: 'Stock Yaji at your grocery, butcher counter or specialty food shop.',
    blocks: [
      {
        heading: 'Retail-ready packaging',
        body: 'Our 80 g glass jars with bamboo lids and clear allergen labels arrive in cases of 12, ground the same week they ship.',
      },
      {
        heading: 'Get wholesale pricing',
        body: 'Reach out via our contact page with your store name, city and estimated monthly volume.',
      },
    ],
  },
  style: {
    eyebrow: 'Design System',
    title: 'Style guide',
    intro: 'Visual identity tokens powering the Yaji React recreation.',
    blocks: [
      {
        heading: 'Typography',
        body: 'Bricolage Grotesque Variable (wdth 75, wght 600–700) for condensed editorial display headings and tabular stats, paired with regular weights for body copy.',
      },
      {
        heading: 'Color palette',
        body: 'Ink (#1F1A16), Cream (#F7F2EA), Blush (#F4D8CC), Film (#F1E0D2), Charcoal (#1B1512), Pepper (#C8361C), and Ember (#F08A6E).',
      },
    ],
  },
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy policy',
    intro: 'This standalone React storefront stores cart state only in your browser localStorage.',
    blocks: [
      {
        heading: 'Local data only',
        body: 'No payment details, tracking cookies or third-party advertising pixels are processed in this demo build.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal',
    title: 'Terms of use',
    intro: 'Demo storefront terms for the Yaji React application.',
    blocks: [
      {
        heading: 'Allergen reminder',
        body: 'Traditional suya spice is made from roasted groundnuts (peanuts) and is not suitable for anyone with nut allergies.',
      },
    ],
  },
}

export default function InfoPage({ page }) {
  const data = PAGES[page] || PAGES.shipping

  return (
    <div className="pt-[72px]">
      <section className="bg-[#F7F2EA] py-16 md:py-24">
        <div className="mx-auto max-w-[900px] px-5 md:px-10">
          <p className="type-eyebrow mb-3">{data.eyebrow}</p>
          <h1 className="type-h2 text-[#1F1A16]">{data.title}</h1>
          <p className="mt-5 text-[19px] leading-[1.5] text-[#5E554C]">
            {data.intro}
          </p>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-[900px] space-y-10 px-5 md:px-10">
          {data.blocks.map((block) => (
            <div key={block.heading} className="border-b border-[#1F1A16]/12 pb-8">
              <h2 className="type-h3 text-[#1F1A16]">{block.heading}</h2>
              <p className="mt-3 text-[18px] leading-[1.6] text-[#5E554C]">
                {block.body}
              </p>
            </div>
          ))}
          <Link
            to="/shop"
            className="inline-flex rounded-full bg-[#C8361C] px-7 py-3.5 text-[16px] font-semibold text-white hover:bg-[#9E2711]"
          >
            Back to shop
          </Link>
        </div>
      </section>
    </div>
  )
}
