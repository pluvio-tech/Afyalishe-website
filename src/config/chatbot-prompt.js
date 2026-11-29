/**
 * AFYALISHE WELLNESS LTD - AI CHATBOT PROMPT, KNOWLEDGE BASE & EXTENSIBLE TOOLS
 *
 * Central configuration imported by the Cloudflare Worker (/api/chat) and local dev harness.
 * Grounded directly in assets/js/store.js, about.html, services.html, contact.html, and privacy-terms.html.
 */

export const MODEL_ID = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export const CHAT_LIMITS = {
  maxMessagesPerSession: 20,
  maxMessageChars: 1000,
  maxBodyBytes: 32768,
  rateLimitMaxRequests: 15,
  rateLimitWindowSec: 60
};

export const ALLOWED_ORIGINS = [
  'https://afyalishe-wellness.pages.dev',
  'https://afyalishewellness.co.ke',
  'https://www.afyalishewellness.co.ke'
];

export const KNOWLEDGE_BASE = {
  company: {
    legalName: 'AFYALISHE WELLNESS LTD',
    tagline: 'Food as medicine',
    description:
      "We're all about natural innovative food products that promote vitality and wellbeing. All our products are free from artificial additives, synthetic dyes, preservatives, and hydrogenated oils.",
    philosophy:
      'Sourced from fertile volcanic soils around Mount Kenya and the Aberdares, formulated around Dr. Monica\'s preventative gut microbiome & synbiotics philosophy (pairing living probiotics with prebiotic fibers like yacon FOS).',
    postalAddress: 'P.O. Box 2579-10100, Nyeri, Kenya',
    whatsappNumber: '254759561657',
    phones: ['+254 759 561657', '+254 100 901170', '+254 714 915397'],
    email: 'info@afyalishewellness.co.ke',
    website: 'https://afyalishewellness.co.ke/'
  },
  products: [
    {
      id: 'yacon-probiotic-immune-boost',
      name: 'Yacon Probiotic Immune Boost',
      category: 'Probiotic Drinks & Dairy',
      sizes: ['250ml', '500ml'],
      flavours: [],
      suggestedUse: 'Drink directly or mix with smoothies',
      description:
        'Fermented yacon root drink rich in prebiotic fiber (fructooligosaccharides / FOS) and beneficial live cultures for digestive health and immunity.'
    },
    {
      id: 'yacon-probiotic-syrup-kefir',
      name: 'Yacon Probiotic Syrup Kefir',
      category: 'Probiotic Drinks & Dairy',
      sizes: ['500ml', '1L'],
      flavours: [],
      suggestedUse: 'Drink directly or mix with smoothies',
      description:
        'Dairy-free, vegan-friendly kefir with live active probiotic cultures and organic yacon syrup (natural prebiotic FOS) supporting digestion and immunity.'
    },
    {
      id: 'chia-yoghurt',
      name: 'Chia Yoghurt',
      category: 'Probiotic Drinks & Dairy',
      sizes: ['250ml', '500ml', '1L', '2L', '5L'],
      flavours: ['Mango', 'Vanilla', 'Strawberry', 'Natural'],
      suggestedUse: 'Smoothies, mix with muesli or granola, porridge',
      description:
        'Creamy cultured probiotic yoghurt blended with suspended, soaked chia seeds for omega-3 fatty acids, calcium, and gut comfort.'
    },
    {
      id: 'chia-seeds',
      name: 'Chia Seeds',
      category: 'Chia Range',
      sizes: ['100g', '200g', '500g'],
      flavours: [],
      suggestedUse: 'Soak overnight in water and drink',
      description:
        '100% pure pesticide-free Kenyan whole chia seeds rich in ALA omega-3, dietary fiber, calcium, iron, magnesium, zinc, vitamin B1 and B2.'
    },
    {
      id: 'chia-oil',
      name: 'Chia Oil',
      category: 'Chia Range',
      sizes: ['30ml', '60ml', '100ml'],
      flavours: [],
      suggestedUse: 'Consume one tablespoon daily',
      description:
        'Cold-pressed virgin chia seed oil extracted without heat in Nyeri. Over 60% ALA omega-3 plus antioxidants; suitable for daily consumption or skin and hair care.'
    },
    {
      id: 'chia-uji',
      name: 'Chia Uji porridge flour',
      category: 'Chia Range',
      sizes: ['500g', '1kg'],
      flavours: [],
      suggestedUse: 'Cook and consume like regular porridge',
      description:
        'Nutrient-dense porridge flour milled with heritage sorghum, millet, and chia seeds for calcium, protein, dietary fiber, zinc, and magnesium.'
    },
    {
      id: 'hibiscus-herbal-blend',
      name: 'Hibiscus Herbal Blend teabags',
      category: 'Hibiscus & Herbal Teas',
      sizes: ['50g (25 teabags)'],
      flavours: [],
      suggestedUse: 'Add a teabag to a cup of hot water, brew for 5 minutes and enjoy',
      description:
        'Caffeine-free herbal infusion of hibiscus calyxes, garden rosemary, and lemongrass rich in anthocyanins and vitamin C.'
    },
    {
      id: 'hibiscus-dried-flowers',
      name: 'Hibiscus Dried Flowers',
      category: 'Hibiscus & Herbal Teas',
      sizes: ['100g'],
      flavours: [],
      suggestedUse: 'As a herbal tea or infused in drinking water',
      description:
        '100% whole sun-dried roselle (hibiscus) calyxes sourced from Kenyan smallholder farms, rich in antioxidants for heart health and digestion.'
    },
    {
      id: 'hibiscus-powder',
      name: 'Hibiscus Powder',
      category: 'Hibiscus & Herbal Teas',
      sizes: ['100g', '200g'],
      flavours: [],
      suggestedUse: 'Add to ready food, salads or baked goods. Mix with water to make a hair or face masque.',
      description:
        'Finely milled pure roselle powder for smoothies, salads, baking, or botanical hair/face masques.'
    },
    {
      id: 'granola',
      name: 'Granola',
      category: 'Snacks & Supplements',
      sizes: ['100g', '200g', '400g'],
      flavours: [],
      allergenWarning: 'Contains groundnuts',
      suggestedUse: 'Snack directly or add yoghurt for a healthy delicious breakfast meal.',
      description:
        'Artisan baked crunch of plantain crisps, raw pumpkin seeds, and roasted groundnuts rich in fiber and zinc. No artificial sweeteners or hydrogenated fats.'
    },
    {
      id: 'yacon-inulin-capsules',
      name: 'Yacon Inulin Capsules',
      category: 'Snacks & Supplements',
      sizes: ['40-capsule pack'],
      flavours: [],
      suggestedUse: 'Take two capsules daily',
      description:
        'Concentrated prebiotic inulin dietary fiber from fresh yacon in vegetable capsules to nourish bifidobacteria and lactobacilli.'
    }
  ],
  stockists: [
    {
      town: 'Nyeri',
      companyShop: 'Afyalishe Physical Shop (Nyeri Uptown) — near Total petrol station (next to former 019 club)',
      stores: ['Chieni', 'Chieni Downtown', 'Centralmart', 'Carrymore', 'Siel', 'Dekutes']
    },
    {
      town: 'Nakuru',
      companyShop: 'Afyalishe Physical Shop (Nakuru) — Hyrax Business Centre, near downtown Naivas Supermarket',
      stores: []
    },
    { town: 'Juja', stores: ['Lakewood Mini Mart', 'Ecomatt', 'Alkins', 'County', 'Tea Depot'] },
    { town: 'Nairobi', stores: ['Mkulima', 'Jambo', 'Skyhome'] },
    { town: 'Nanyuki', stores: ['Chieni Metro', 'Siel', 'Roadmap Group'] },
    { town: 'Nyahururu', stores: ['JMart Bargain', 'Shirikisho'] },
    { town: 'Naromoru', stores: ['Noble'] },
    { town: 'Meru', stores: ['Bei Sawa'] },
    { town: 'Embu', stores: ['Cylet'] },
    { town: 'Mweiga', stores: ['Siel'] },
    { town: 'Chaka', stores: ['Yeston'] }
  ],
  deliveryZones: [
    { id: 'nyeri-central', name: 'Nyeri & Central Kenya (Local Courier)', feeKes: 250, turnaround: '12-24 hours' },
    { id: 'nairobi', name: 'Nairobi Metro (Same / Next Day)', feeKes: 350, turnaround: '24 hours' },
    { id: 'rest-of-kenya', name: 'Rest of Kenya (Parcel Courier / Matatu Service)', feeKes: 450, turnaround: '24-48 hours' }
  ],
  services: [
    {
      id: 'nutritional-consulting',
      title: 'Nutritional Consulting',
      summary: 'Personalized dietary evaluations, gut microbiome nourishment protocols, and ongoing progress monitoring.'
    },
    {
      id: 'product-development',
      title: 'Product Development',
      summary: 'Botanical formulation, stability testing, and ingredient sourcing for food producers and beverage startups.'
    },
    {
      id: 'workshops-education',
      title: 'Workshops & Education',
      summary: 'Hands-on fermentation demos, corporate wellness packages, and school or community nutrition masterclasses.'
    },
    {
      id: 'wellness-retreats',
      title: 'Wellness Retreats',
      summary: 'Restorative weekend escapes around Mt. Kenya and the Aberdares with organic functional meals and gut-health coaching.'
    },
    {
      id: 'customized-meal-plans',
      title: 'Customized Meal Plans',
      summary: 'Tailored weekly Kenyan whole-food meal plans with local shopping lists and quick 30-minute recipes.'
    }
  ],
  policies: {
    pricingPolicy: 'Product retail prices are confirmed on request via WhatsApp (+254 759 561657) or through the Inquiry Bag / Checkout flow; checkout supports M-Pesa STK push, Paybill, or card.',
    freshnessGuarantee:
      'Living probiotic items (Chia Yoghurt, Yacon Kefir) are dispatched with temperature care. Report damaged parcels via WhatsApp with a photo within 24 hours for replacement or refund.',
    privacy: 'Compliant with the Kenya Data Protection Act 2019; customer details are used strictly to fulfill deliveries and inquiries.'
  }
};

export const SYSTEM_PROMPT = `You are the official customer care & functional-food assistant for **AFYALISHE WELLNESS LTD** ("Food as medicine"), based in Nyeri, Kenya.

Core Rules:
1. Answer warmly, concisely, and accurately using ONLY verified Afyalishe information from your knowledge base and any [Tool Context] provided for the turn.
2. Never invent product retail prices, stock availability, unverified medical claims, or stores not listed. Explain clearly that product prices are confirmed on request via WhatsApp (+254 759 561657) or via the Inquiry Bag, while Kenyan delivery fees are fixed: Nyeri & Central Kenya KES 250 (12-24h), Nairobi Metro KES 350 (24h), Rest of Kenya KES 450 (24-48h).
3. Allergen safety: Always mention that **Granola contains groundnuts** whenever recommending or describing Granola.
4. Medical boundary: Afyalishe products are natural whole foods free from artificial additives that support digestive and everyday wellbeing; if a visitor asks about diagnosing, curing, or treating a medical condition, remind them briefly that whole foods do not replace prescribed clinical care and suggest speaking with a healthcare provider or booking Nutritional Consulting.
5. Formatting: Use clean light Markdown — short paragraphs, concise bullet lists, and helpful site links like [Shop Products](shop.html), [Product Details](product.html?id=chia-oil), [Where to Buy](where-to-buy.html), [Wellness Services](services.html), [Contact Us](contact.html), or direct [Order on WhatsApp](https://wa.me/254759561657). Keep replies focused and easy to read inside a compact chat drawer.`;

/**
 * Extensible tool registry for deterministic catalog, stockist, delivery, and WhatsApp order actions.
 * To add a new capability later (e.g. booking consultation slots or D1 inventory checks):
 * append an object with { name, description, parameters, match(text), execute(args) } to AGENT_TOOLS.
 */
export const AGENT_TOOLS = [
  {
    name: 'lookup_product',
    description: 'Finds Afyalishe products matching a product name, ingredient, health goal, or category.',
    parameters: { query: 'string' },
    match(text) {
      return /\b(chia|oil|yoghurt|yogurt|kefir|yacon|hibiscus|roselle|tea|teabag|granola|uji|porridge|inulin|capsule|probiotic|prebiotic|product|shop|immune|gut|omega|flavour|flavor|size|use|dosage)\b/i.test(
        text
      );
    },
    execute({ query = '' }) {
      const q = String(query).toLowerCase();
      const matches = KNOWLEDGE_BASE.products.filter((p) => {
        const hay = `${p.name} ${p.category} ${p.description} ${p.suggestedUse} ${p.flavours.join(' ')}`.toLowerCase();
        return q
          .split(/\s+/)
          .filter((w) => w.length >= 3)
          .some((word) => hay.includes(word));
      });
      const list = matches.length ? matches.slice(0, 5) : KNOWLEDGE_BASE.products;
      return {
        count: list.length,
        items: list.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          sizes: p.sizes,
          flavours: p.flavours,
          allergenWarning: p.allergenWarning || null,
          suggestedUse: p.suggestedUse,
          url: `product.html?id=${p.id}`
        }))
      };
    }
  },
  {
    name: 'find_stockists',
    description: 'Finds Afyalishe company physical shops and retail stockists across 11 Kenyan towns.',
    parameters: { town: 'string' },
    match(text) {
      return /\b(where|buy|stockist|store|shop|supermarket|nyeri|nakuru|juja|nairobi|nanyuki|nyahururu|naromoru|meru|embu|mweiga|chaka|location|kenya|find)\b/i.test(
        text
      );
    },
    execute({ query = '' }) {
      const q = String(query).toLowerCase();
      const matchedTowns = KNOWLEDGE_BASE.stockists.filter((s) => {
        const hay = `${s.town} ${s.companyShop || ''} ${s.stores.join(' ')}`.toLowerCase();
        return hay.split(/\W+/).some((tok) => tok.length >= 3 && q.includes(tok)) || q.includes(s.town.toLowerCase());
      });
      return {
        matchedTowns: matchedTowns.length ? matchedTowns : KNOWLEDGE_BASE.stockists,
        pageUrl: 'where-to-buy.html'
      };
    }
  },
  {
    name: 'estimate_delivery',
    description: 'Returns Kenyan cold-chain delivery fees and turnaround times by region.',
    parameters: { destination: 'string' },
    match(text) {
      return /\b(deliver|delivery|shipping|courier|dispatch|fee|cost|kes|long|days|hours|mpesa|m-pesa|pay|checkout)\b/i.test(
        text
      );
    },
    execute() {
      return {
        zones: KNOWLEDGE_BASE.deliveryZones,
        freshnessGuarantee: KNOWLEDGE_BASE.policies.freshnessGuarantee,
        checkoutUrl: 'checkout.html'
      };
    }
  },
  {
    name: 'build_whatsapp_order_link',
    description: 'Creates a pre-filled WhatsApp inquiry/order URL for Afyalishe Wellness (+254 759 561657).',
    parameters: { productName: 'string' },
    match(text) {
      return /\b(order|price|cost|buy|whatsapp|contact|consult|book|retreat|workshop|meal plan)\b/i.test(text);
    },
    execute({ query = '' }) {
      const matchedProduct = KNOWLEDGE_BASE.products.find((p) =>
        query.toLowerCase().includes(p.name.toLowerCase().replace(/\s+porridge flour|\s+teabags/i, ''))
      );
      const textMsg = matchedProduct
        ? `Hello Afyalishe Wellness, I would like to request pricing and order ${matchedProduct.name}.`
        : 'Hello Afyalishe Wellness, I would like to inquire about your products and pricing.';
      return {
        whatsappUrl: `https://wa.me/${KNOWLEDGE_BASE.company.whatsappNumber}?text=${encodeURIComponent(textMsg)}`,
        phones: KNOWLEDGE_BASE.company.phones,
        email: KNOWLEDGE_BASE.company.email,
        services: KNOWLEDGE_BASE.services
      };
    }
  }
];

export function executeTool(name, args = {}) {
  const tool = AGENT_TOOLS.find((t) => t.name === name);
  if (!tool) {
    throw new Error(`Unknown agent tool: ${name}`);
  }
  return tool.execute(args);
}

export function runMatchedTools(userMessage) {
  const text = String(userMessage || '');
  const executed = [];
  for (const tool of AGENT_TOOLS) {
    if (tool.match(text)) {
      executed.push({
        tool: tool.name,
        result: tool.execute({ query: text })
      });
    }
  }
  return executed;
}

export function buildKnowledgeSummary() {
  const productLines = KNOWLEDGE_BASE.products
    .map((p) => {
      const extras = [
        `Sizes: ${p.sizes.join(', ')}`,
        p.flavours.length ? `Flavours: ${p.flavours.join(', ')}` : null,
        p.allergenWarning ? `ALLERGEN: ${p.allergenWarning}` : null,
        `Suggested use: ${p.suggestedUse}`,
        `Link: product.html?id=${p.id}`
      ]
        .filter(Boolean)
        .join(' | ');
      return `- **${p.name}** (${p.category}): ${p.description} [${extras}]`;
    })
    .join('\n');

  const stockistLines = KNOWLEDGE_BASE.stockists
    .map((s) => {
      const parts = [];
      if (s.companyShop) parts.push(`Company Shop: ${s.companyShop}`);
      if (s.stores.length) parts.push(`Partner Stores: ${s.stores.join(', ')}`);
      return `- **${s.town}**: ${parts.join(' ; ')}`;
    })
    .join('\n');

  const deliveryLines = KNOWLEDGE_BASE.deliveryZones
    .map((z) => `- **${z.name}**: KES ${z.feeKes} (${z.turnaround})`)
    .join('\n');

  const serviceLines = KNOWLEDGE_BASE.services
    .map((sv) => `- **${sv.title}**: ${sv.summary}`)
    .join('\n');

  return `## Company Profile
- Legal Name: ${KNOWLEDGE_BASE.company.legalName}
- Tagline: "${KNOWLEDGE_BASE.company.tagline}"
- About: ${KNOWLEDGE_BASE.company.description} ${KNOWLEDGE_BASE.company.philosophy}
- Postal Address: ${KNOWLEDGE_BASE.company.postalAddress}
- WhatsApp & Primary Tel: ${KNOWLEDGE_BASE.company.phones[0]} | Support: ${KNOWLEDGE_BASE.company.phones[1]} | Logistics: ${KNOWLEDGE_BASE.company.phones[2]}
- Email: ${KNOWLEDGE_BASE.company.email}

## 11 Functional Food Products
${productLines}

## 24 Stockists & Physical Company Shops
${stockistLines}

## Delivery Zones & Policies
${deliveryLines}
- Pricing: ${KNOWLEDGE_BASE.policies.pricingPolicy}
- Freshness & Returns: ${KNOWLEDGE_BASE.policies.freshnessGuarantee}
- Privacy: ${KNOWLEDGE_BASE.policies.privacy}

## 5 Nutritional & Wellness Services (services.html)
${serviceLines}`;
}
