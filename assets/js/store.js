/**
 * AFYALISHE WELLNESS - STORE & PRODUCT DATA SYSTEM
 * Complete database of 11 products, categories, variations, stockists, and cart state
 */

window.AFYALISHE_STORE = {
  currency: 'KES',
  whatsappNumber: '254759561657',
  contactPhonePrimary: '+254 759 561657',
  contactPhones: ['+254 759 561657', '+254 100 901170', '+254 714 915397'],
  contactEmail: 'info@afyalishewellness.co.ke',
  postalAddress: 'P.O. Box 2579-10100, Nyeri, Kenya',

  categories: [
    { id: 'all', name: 'All Products' },
    { id: 'probiotic-drinks-dairy', name: 'Probiotic Drinks & Dairy' },
    { id: 'chia-range', name: 'Chia Range' },
    { id: 'hibiscus-herbal-teas', name: 'Hibiscus & Herbal Teas' },
    { id: 'snacks-supplements', name: 'Snacks & Supplements' },
  ],

  // ALL 11 EXACT PRODUCTS WITH VARIATIONS
  products: [
    // 1. Probiotic Drinks & Dairy
    {
      id: 'yacon-probiotic-immune-boost',
      name: 'Yacon Probiotic Immune Boost',
      category: 'probiotic-drinks-dairy',
      categoryName: 'Probiotic Drinks & Dairy',
      sizes: ['250ml', '500ml'],
      flavours: [],
      priceText: 'KES 450',
      priceNumeric: 450,
      isInStock: true,
      image: 'assets/products/ads/yacon-probiotic-immune-boost-ad.webp',
      poster: 'assets/products/ads/posters/campaign-yacon-poster.webp',
      accent: '#B8733E',
      badge: 'Gut & Immunity',
      description: 'This drink is made by fermenting Yacon, a root vegetable that is rich in fiber and prebiotics. Great for digestive health and overall immunity.',
      suggestedUse: 'Drink directly or mix with smoothies',
      highlights: [
        'Rich in fiber and prebiotic FOS',
        'Supports healthy gut microbiome',
        '100% natural slow fermentation',
        'Free from artificial additives & preservatives'
      ],
      details: 'Fermented naturally using traditional artisanal cultures and nutrient-rich Kenyan yacon roots. Rich in fructooligosaccharides (FOS) which nourish beneficial gut bacteria without spiking blood sugar.'
    },
    {
      id: 'yacon-probiotic-syrup-kefir',
      name: 'Yacon Probiotic Syrup Kefir',
      category: 'probiotic-drinks-dairy',
      categoryName: 'Probiotic Drinks & Dairy',
      sizes: ['500ml', '1L'],
      flavours: [],
      priceText: 'KES 650',
      priceNumeric: 650,
      isInStock: true,
      image: 'assets/products/ads/yacon-probiotic-syrup-kefir-ad.webp',
      accent: '#8A5A2B',
      badge: 'Dairy-Free & Vegan',
      description: 'A dairy free vegan friendly alternative to traditional kefir with live cultures and yacon syrup. Yacon syrup is a natural source of FOS, a prebiotic fiber that feeds healthy gut bacteria. Supports digestive wellness and overall immunity.',
      suggestedUse: 'Drink directly or mix with smoothies',
      highlights: [
        'Dairy-free & vegan-friendly',
        'Live active kefir microflora',
        'Natural source of prebiotic FOS',
        'Supports digestive wellness & immunity'
      ],
      details: 'Crafted for those seeking authentic water/syrup kefir benefits without dairy. Delivers billions of living probiotic organisms alongside organic yacon syrup.'
    },
    {
      id: 'chia-yoghurt',
      name: 'Chia Yoghurt',
      category: 'probiotic-drinks-dairy',
      categoryName: 'Probiotic Drinks & Dairy',
      sizes: ['250ml', '500ml', '1L', '2L', '5L'],
      flavours: ['Mango', 'Vanilla', 'Strawberry', 'Natural'],
      priceText: 'KES 380',
      priceNumeric: 380,
      isInStock: true,
      image: 'assets/products/ads/chia-yoghurt-ad.webp',
      poster: 'assets/products/ads/posters/campaign-chia-yoghurt-poster.webp',
      accent: '#C2832E',
      badge: 'Probiotic + Omega-3',
      description: 'Combining the goodness of chia seeds with that of rich, probiotic yoghurt to make a filling, tasty and nutrition packed drink.',
      suggestedUse: 'Smoothies, mix with muesli or granola, porridge',
      highlights: [
        'Available in Mango, Vanilla, Strawberry & Natural',
        'Rich in probiotics and bioavailable calcium',
        'Packed with omega-3 fatty acids from soaked chia',
        'Thick, velvety, nutrition-dense formula'
      ],
      details: 'A signature Afyalishe favourite blending freshly cultured probiotic yoghurt with suspended, soaked chia seeds for sustained energy and gut comfort.'
    },

    // 2. Chia Range
    {
      id: 'chia-seeds',
      name: 'Chia Seeds',
      category: 'chia-range',
      categoryName: 'Chia Range',
      sizes: ['100g', '200g', '500g'],
      flavours: [],
      priceText: 'KES 300',
      priceNumeric: 300,
      isInStock: true,
      image: 'assets/products/ads/chia-seeds-ad.webp',
      accent: '#6E9F4A',
      badge: 'Superfood Seeds',
      description: 'Chia seeds are packed with health benefits; Omega-3, calcium, iron, magnesium, zinc, vitamin B1 and B2. They’re great for maintaining a healthy heart, bones, joints and digestive system.',
      suggestedUse: 'Soak overnight in water and drink',
      highlights: [
        'Highest plant source of omega-3 (ALA)',
        'Rich in dietary fiber, iron & magnesium',
        'Great for joint mobility and heart health',
        '100% pure pesticide-free Kenyan harvest'
      ],
      details: 'Carefully sorted and cleaned raw whole chia seeds. Creates a gentle mucilage gel when soaked, aiding slow digestion, hydration, and prolonged satiety.'
    },
    {
      id: 'chia-oil',
      name: 'Chia Oil',
      category: 'chia-range',
      categoryName: 'Chia Range',
      sizes: ['30ml', '60ml', '100ml'],
      flavours: [],
      priceText: 'KES 850',
      priceNumeric: 850,
      isInStock: true,
      image: 'assets/products/ads/chia-oil-ad.webp',
      poster: 'assets/products/ads/posters/campaign-chia-oil-poster.webp',
      accent: '#5C8D40',
      badge: 'Cold Pressed Virgin',
      description: 'Chia seeds contain the most Omega-3 of any plant source. Chia seed oil offers a range of health and beauty benefits due to its rich content of omega-3 fatty acids (especially heart friendly alpha-linolenic acid or ALA), antioxidants, and essential nutrients.',
      suggestedUse: 'Consume one tablespoon daily',
      highlights: [
        'Over 60% Alpha-Linolenic Acid (ALA Omega-3)',
        'Cold-pressed virgin extraction without heat',
        'Dual benefit: daily consumption or skin/hair serum',
        'Rich in natural antioxidants'
      ],
      details: 'Extracted in small artisan batches in Nyeri using hydraulic cold-press technology to protect delicate heat-sensitive polyunsaturated fatty acids.'
    },
    {
      id: 'chia-uji',
      name: 'Chia Uji porridge flour',
      category: 'chia-range',
      categoryName: 'Chia Range',
      sizes: ['500g', '1kg'],
      flavours: [],
      priceText: 'KES 420',
      priceNumeric: 420,
      isInStock: true,
      image: 'assets/products/ads/chia-uji-ad.webp',
      accent: '#4F7A38',
      badge: 'Whole Grain Porridge',
      description: 'This nutrient dense porridge flour contains all the benefits of chia seeds; calcium, protein, dietary fiber, zinc and magnesium. It is a filling well balanced meal for the whole family.',
      suggestedUse: 'Cook and consume like regular porridge',
      highlights: [
        'Milled with heritage sorghum, millet & chia',
        'Balanced complex carbohydrates & dietary fiber',
        'High in natural zinc, calcium & plant protein',
        'Nourishing breakfast for adults and growing children'
      ],
      details: 'A modern nutrient-dense tribute to traditional Kenyan porridge. Provides sustained low-glycaemic morning fuel without energy crashes.'
    },

    // 3. Hibiscus & Herbal Teas
    {
      id: 'hibiscus-herbal-blend',
      name: 'Hibiscus Herbal Blend teabags',
      category: 'hibiscus-herbal-teas',
      categoryName: 'Hibiscus & Herbal Teas',
      sizes: ['50g (25 teabags)'],
      flavours: [],
      priceText: 'KES 450',
      priceNumeric: 450,
      isInStock: true,
      image: 'assets/products/ads/hibiscus-herbal-blend-ad.webp',
      poster: 'assets/products/ads/posters/campaign-hibiscus-poster.webp',
      accent: '#B83660',
      badge: 'Herbal Infusion',
      description: 'These teabags are a refreshing blend of hibiscus, rosemary and lemongrass. They offer an unrivaled aroma that relaxes the body and mind, while boosting immunity.',
      suggestedUse: 'Add a teabag to a cup of hot water, brew for 5 minutes and enjoy',
      highlights: [
        'Hibiscus, rosemary and fresh lemongrass',
        'Rich in anthocyanins and vitamin C',
        'Naturally caffeine-free calming ritual',
        '25 unbleached pyramid teabags per pack'
      ],
      details: 'An exquisite aromatic infusion combining tart ruby hibiscus calyxes with garden rosemary and uplifting lemongrass for cardiovascular and immune support.'
    },
    {
      id: 'hibiscus-dried-flowers',
      name: 'Hibiscus Dried Flowers',
      category: 'hibiscus-herbal-teas',
      categoryName: 'Hibiscus & Herbal Teas',
      sizes: ['100g'],
      flavours: [],
      priceText: 'KES 350',
      priceNumeric: 350,
      isInStock: true,
      image: 'assets/products/ads/hibiscus-dried-flowers-ad.webp',
      accent: '#9C1F48',
      badge: 'Whole Roselle Calyxes',
      description: 'Hibiscus flowers offer a wide range of health benefits; from being rich in antioxidants, to maintaining a healthy heart and aiding digestion.',
      suggestedUse: 'As a herbal tea or infused in drinking water',
      highlights: [
        '100% whole sun-dried roselle calyxes',
        'Deep ruby-red tart infusion (hot or iced)',
        'Great for blood pressure & heart health support',
        'Rich natural organic acids & polyphenols'
      ],
      details: 'Whole dried calyxes sourced directly from smallholder farms in Kenya. Yields a deeply coloured, tangy herbal beverage packed with bioflavonoids.'
    },
    {
      id: 'hibiscus-powder',
      name: 'Hibiscus Powder',
      category: 'hibiscus-herbal-teas',
      categoryName: 'Hibiscus & Herbal Teas',
      sizes: ['100g', '200g'],
      flavours: [],
      priceText: 'KES 400',
      priceNumeric: 400,
      isInStock: true,
      image: 'assets/products/ads/hibiscus-powder-ad.webp',
      accent: '#B8423E',
      badge: 'Culinary & Botanical',
      description: 'Hibiscus flowers offer a wide range of health benefits; from being rich in antioxidants, to maintaining a healthy heart and aiding digestion.',
      suggestedUse: 'Add to ready food, salads or baked goods. Mix with water to make a hair or face masque.',
      highlights: [
        'Finely ground pure roselle powder',
        'Versatile: drinks, smoothie bowls, dressings, baking',
        'Natural botanical beauty: face masque & hair rinse',
        'Supports heart health and radiant skin'
      ],
      details: 'Micro-milled from whole dried hibiscus to preserve delicate active botanical compounds. Adds brilliant natural ruby color and tangy zest to recipes.'
    },

    // 4. Snacks & Supplements
    {
      id: 'granola',
      name: 'Granola',
      category: 'snacks-supplements',
      categoryName: 'Snacks & Supplements',
      sizes: ['100g', '200g', '400g'],
      flavours: [],
      allergenWarning: 'Contains groundnuts',
      priceText: 'KES 500',
      priceNumeric: 500,
      isInStock: true,
      image: 'assets/products/ads/granola-ad.webp',
      accent: '#9E682B',
      badge: 'Artisan Crunch',
      description: 'A combination of plantain, pumpkin seeds and groundnuts, this healthy snack offers a rich source of fiber and zinc.',
      suggestedUse: 'Snack directly or add yoghurt for a healthy delicious breakfast meal.',
      highlights: [
        'Crunchy plantain crisps & raw pumpkin seeds',
        'Rich source of dietary fiber and natural zinc',
        'Allergen notice: Contains groundnuts',
        'No artificial sweeteners or hydrogenated fats'
      ],
      details: 'Slow-baked with natural spices, crisp plantain, roasted groundnuts, and zinc-rich pumpkin seeds. Irresistible on its own or stirred into Chia Yoghurt.'
    },
    {
      id: 'yacon-inulin-capsules',
      name: 'Yacon Inulin Capsules',
      category: 'snacks-supplements',
      categoryName: 'Snacks & Supplements',
      sizes: ['40-capsule pack'],
      flavours: [],
      priceText: 'KES 1,200',
      priceNumeric: 1200,
      isInStock: true,
      image: 'assets/products/ads/yacon-inulin-capsules-ad.webp',
      accent: '#C4386E',
      badge: 'Daily Prebiotic',
      description: 'Yacon Inulin is packed with dietary fiber to support gut health and overall immunity.',
      suggestedUse: 'Take two capsules daily',
      highlights: [
        'Concentrated prebiotic inulin from fresh yacon',
        'Nourishes healthy bifidobacteria & lactobacilli',
        'Supports gentle digestive regularity',
        'Vegetable capsule shells, 40 capsules per bottle'
      ],
      details: 'Convenient daily prebiotic support for travellers and busy lifestyles. Helps maintain optimal digestive flora and colon health every day.'
    }
  ],

  // SIGNATURE CAMPAIGN POSTERS (Reference-Inspired Editorial Ads)
  campaignPosters: [
    {
      id: 'chia-oil',
      title: 'Cold-Pressed Chia Oil',
      campaign: 'Omega-3 Glow Edition',
      subtitle: '60%+ plant ALA Omega-3 pressed without heat in Nyeri',
      image: 'assets/products/ads/posters/campaign-chia-oil-poster.webp',
      accent: '#5C8D40'
    },
    {
      id: 'chia-yoghurt',
      title: 'Chia Yoghurt Trio',
      campaign: 'Probiotic Goodness',
      subtitle: 'Mango, Vanilla & Strawberry infused with soaked chia',
      image: 'assets/products/ads/posters/campaign-chia-yoghurt-poster.webp',
      accent: '#C2832E'
    },
    {
      id: 'hibiscus-herbal-blend',
      title: 'Hibiscus Herbal Blend',
      campaign: 'Ruby Infusion',
      subtitle: 'Caffeine-free roselle, garden rosemary & lemongrass',
      image: 'assets/products/ads/posters/campaign-hibiscus-poster.webp',
      accent: '#B83660'
    },
    {
      id: 'yacon-probiotic-immune-boost',
      title: 'Yacon Immune Boost',
      campaign: 'Living Ferment',
      subtitle: '100% natural fermented Kenyan yacon prebiotic FOS',
      image: 'assets/products/ads/posters/campaign-yacon-poster.webp',
      accent: '#8A4E22'
    }
  ],

  // STOCKISTS & COMPANY PHYSICAL SHOPS (With Exact Map Pin Queries & Landmarks)
  stockists: [
    {
      town: 'Nyeri',
      stores: [
        {
          id: 'afyalishe-nyeri-uptown',
          name: 'Afyalishe Physical Shop (Nyeri Uptown)',
          type: 'Company Flagship Shop',
          location: 'Nyeri Uptown, near Total petrol station (next to former 019 club)',
          mapQuery: 'TotalEnergies Nyeri Town, Kimathi Way, Nyeri, Kenya',
          zoom: 17,
          isCompanyShop: true
        },
        {
          id: 'chieni-nyeri',
          name: 'Chieni Supermarket',
          location: 'Kimathi Way, Nyeri Town CBD',
          mapQuery: 'Chieni Supermarket, Nyeri, Kenya',
          zoom: 17
        },
        {
          id: 'chieni-downtown-nyeri',
          name: 'Chieni Downtown',
          location: 'Lower Nyeri Town / Downtown Stage Area',
          mapQuery: 'Chieni Supermarket Downtown, Nyeri, Kenya',
          zoom: 17
        },
        {
          id: 'centralmart-nyeri',
          name: 'Centralmart Supermarket',
          location: 'Nyeri Town Centre, Central Kenya',
          mapQuery: 'Centralmart Supermarket, Nyeri, Kenya',
          zoom: 17
        },
        {
          id: 'carrymore-nyeri',
          name: 'Carrymore Supermarket',
          location: 'Nyeri Town Commercial Street',
          mapQuery: 'Carrymore Supermarket, Nyeri, Kenya',
          zoom: 17
        },
        {
          id: 'siel-nyeri',
          name: 'Siel Supermarket (Nyeri)',
          location: 'Nyeri Town Retail Branch',
          mapQuery: 'Siel Supermarket, Nyeri, Kenya',
          zoom: 16
        },
        {
          id: 'dekutes-nyeri',
          name: 'Dekutes Supermarket',
          location: 'Dedan Kimathi University (DeKUT) Road, Nyeri',
          mapQuery: 'Dekutes Supermarket, Nyeri, Kenya',
          zoom: 16
        }
      ]
    },
    {
      town: 'Nakuru',
      stores: [
        {
          id: 'afyalishe-nakuru',
          name: 'Afyalishe Physical Shop (Nakuru)',
          type: 'Company Brand Shop',
          location: 'Hyrax Business Centre, near downtown Naivas Supermarket',
          mapQuery: 'Hyrax Business Centre, Nakuru, Kenya',
          zoom: 17,
          isCompanyShop: true
        }
      ]
    },
    {
      town: 'Nairobi',
      stores: [
        {
          id: 'afyalishe-nairobi-jamia',
          name: 'Afyalishe Physical Shop — Jamia Mall (Shop F33)',
          type: 'Company Brand Shop',
          location: 'Jamia Mall Rent-a-Shelf, Shop F33, Nairobi CBD (Banda Street / Tubman Road)',
          mapQuery: 'Jamia Mall, Nairobi, Kenya',
          zoom: 18,
          isCompanyShop: true
        },
        {
          id: 'mkulima-nairobi',
          name: 'Mkulima Supermarket',
          location: 'Nairobi Metro Retail Outlet',
          mapQuery: 'Mkulima Supermarket, Nairobi, Kenya',
          zoom: 15
        },
        {
          id: 'jambo-nairobi',
          name: 'Jambo Supermarket',
          location: 'Nairobi Metro Retail Outlet',
          mapQuery: 'Jambo Supermarket, Nairobi, Kenya',
          zoom: 15
        },
        {
          id: 'skyhome-nairobi',
          name: 'Skyhome Supermarket',
          location: 'Nairobi Metro Retail Outlet',
          mapQuery: 'Skyhome Supermarket, Nairobi, Kenya',
          zoom: 15
        }
      ]
    },
    {
      town: 'Nyahururu',
      stores: [
        {
          id: 'jmart-nyahururu',
          name: 'JMart Bargain',
          location: 'Nyahururu Town Centre, Laikipia',
          mapQuery: 'JMart Supermarket, Nyahururu, Kenya',
          zoom: 16
        },
        {
          id: 'shirikisho-nyahururu',
          name: 'Shirikisho Supermarket',
          location: 'Nyahururu Town Main Street',
          mapQuery: 'Shirikisho Supermarket, Nyahururu, Kenya',
          zoom: 16
        }
      ]
    },
    {
      town: 'Nanyuki',
      stores: [
        {
          id: 'chieni-metro-nanyuki',
          name: 'Chieni Metro',
          location: 'Kenyatta Highway, Nanyuki Town',
          mapQuery: 'Chieni Supermarket, Nanyuki, Kenya',
          zoom: 17
        },
        {
          id: 'siel-nanyuki',
          name: 'Siel Supermarket (Nanyuki)',
          location: 'Nanyuki Town Centre',
          mapQuery: 'Siel Supermarket, Nanyuki, Kenya',
          zoom: 16
        },
        {
          id: 'roadmap-nanyuki',
          name: 'Roadmap Group',
          location: 'Nanyuki Commercial District',
          mapQuery: 'Nanyuki Town Centre, Laikipia, Kenya',
          zoom: 15
        }
      ]
    },
    {
      town: 'Naromoru',
      stores: [
        {
          id: 'noble-naromoru',
          name: 'Noble Supermarket',
          location: 'Naro Moru Town along Nyeri–Nanyuki Highway',
          mapQuery: 'Noble Supermarket, Naro Moru, Kenya',
          zoom: 16
        }
      ]
    },
    {
      town: 'Meru',
      stores: [
        {
          id: 'beisawa-meru',
          name: 'Bei Sawa Supermarket',
          location: 'Meru Town CBD',
          mapQuery: 'Bei Sawa Supermarket, Meru, Kenya',
          zoom: 16
        }
      ]
    },
    {
      town: 'Embu',
      stores: [
        {
          id: 'cylet-embu',
          name: 'Cylet Supermarket',
          location: 'Embu Town Centre',
          mapQuery: 'Cylet Supermarket, Embu, Kenya',
          zoom: 16
        }
      ]
    },
    {
      town: 'Mweiga',
      stores: [
        {
          id: 'siel-mweiga',
          name: 'Siel Supermarket (Mweiga)',
          location: 'Mweiga Town along Nyeri–Nyahururu Road',
          mapQuery: 'Mweiga Town, Nyeri, Kenya',
          zoom: 15
        }
      ]
    },
    {
      town: 'Juja',
      stores: [
        {
          id: 'lakewood-juja',
          name: 'Lakewood Mini Mart',
          location: 'Juja Town / Thika Superhighway',
          mapQuery: 'Lakewood Mini Mart, Juja, Kenya',
          zoom: 16
        },
        {
          id: 'ecomatt-juja',
          name: 'Ecomatt Supermarket',
          location: 'Juja Town Centre, Kiambu',
          mapQuery: 'Ecomatt Supermarket, Juja, Kenya',
          zoom: 16
        },
        {
          id: 'alkins-juja',
          name: 'Alkins Supermarket',
          location: 'Juja Gate / Kenyatta Road Area',
          mapQuery: 'Alkins Supermarket, Juja, Kenya',
          zoom: 16
        },
        {
          id: 'county-juja',
          name: 'County Supermarket',
          location: 'Juja Town Shopping Centre',
          mapQuery: 'County Supermarket, Juja, Kenya',
          zoom: 16
        },
        {
          id: 'tea-depot-juja',
          name: 'Tea Depot',
          location: 'Juja Town Retail Hub',
          mapQuery: 'Juja Town, Kiambu, Kenya',
          zoom: 15
        }
      ]
    },
    {
      town: 'Chaka',
      stores: [
        {
          id: 'yeston-chaka',
          name: 'Yeston Supermarket',
          location: 'Chaka Town Centre along Nyeri–Nanyuki Road',
          mapQuery: 'Chaka Town, Nyeri, Kenya',
          zoom: 16
        }
      ]
    }
  ],

  // SERVICES
  services: [
    {
      id: 'nutritional-consulting',
      title: 'Nutritional Consulting',
      icon: 'heart-pulse',
      tagline: 'Evidence-based functional dietary guidance',
      description: 'Personalized nutritional evaluations rooted in the philosophy of food as medicine. Our certified nutrition specialists collaborate with you to address gut sensitivities, energy dips, and holistic metabolic wellness.',
      deliverables: ['Comprehensive dietary analysis', 'Gut microbiome nourishment protocol', 'Ongoing progress monitoring']
    },
    {
      id: 'product-development',
      title: 'Product Development',
      icon: 'flask-round',
      tagline: 'Formulating innovative functional foods',
      description: 'Consultancy for food producers, bakeries, and beverage startups looking to incorporate functional botanicals like yacon inulin, chia seed gel, and hibiscus extracts without artificial additives.',
      deliverables: ['Formulation & stability testing', 'Ingredient sourcing from Kenyan growers', 'Label compliance and nutritional profiling']
    },
    {
      id: 'workshops-education',
      title: 'Workshops & Education',
      icon: 'graduation-cap',
      tagline: 'Empowering communities through practical knowledge',
      description: 'Interactive corporate wellness workshops, school nutrition sessions, and community masterclasses on fermentation, dietary prebiotics, and natural wholesome cooking.',
      deliverables: ['Hands-on fermentation demos', 'Corporate wellness packages', 'Educational takeaway guides']
    },
    {
      id: 'wellness-retreats',
      title: 'Wellness Retreats',
      icon: 'mountain-sun',
      tagline: 'Immersive restorative experiences around Mt. Kenya',
      description: 'Guided weekend escapes set against the foothills of Mount Kenya and the Aberdares. Reset your digestive system with farm-fresh organic meals, guided nature walks, mindful meditation, and gut-health workshops.',
      deliverables: ['Organic chef-prepared functional meals', 'Expert wellness coaching', 'Serene natural setting']
    },
    {
      id: 'customized-meal-plans',
      title: 'Customized Meal Plans',
      icon: 'utensils',
      tagline: 'Tailored weekly recipes for your family',
      description: 'Nutritious, easy-to-follow meal plans incorporating affordable, locally available Kenyan whole foods, fortified with chia, prebiotic fibres, and herbal teas.',
      deliverables: ['Weekly shopping lists with local market staples', 'Quick 30-minute balanced recipes', 'Kid-friendly healthy snack ideas']
    }
  ],

  // BLOG ARTICLES (Authentic Afyalishe Content)
  blogPosts: [
    {
      id: 'yacon-supporting-gut-health',
      title: 'Yacon: Supporting Gut Health Through Probiotics, Prebiotics and Better Glycaemic Balance',
      date: 'November 2026',
      readTime: '4 min read',
      excerpt: 'Discover why yacon root is nature’s prebiotic miracle. Packed with fructooligosaccharides (FOS), it feeds beneficial gut flora without spiking glucose levels.',
      category: 'Gut Health',
      image: 'assets/products/ads/yacon-probiotic-immune-boost-ad.webp'
    },
    {
      id: 'chia-uji-sorghum-millet',
      title: 'Chia Uji Flour: A Nutritious Blend of Sorghum, Millet and Chia Seeds',
      date: 'October 2026',
      readTime: '3 min read',
      excerpt: 'Revitalizing the traditional Kenyan breakfast. How combining ancient grains with omega-3-packed chia seeds creates sustained morning stamina for all ages.',
      category: 'Family Nutrition',
      image: 'assets/products/ads/chia-uji-ad.webp'
    },
    {
      id: 'chia-oil-plant-omega-3',
      title: 'Chia Oil: A Plant-Based Source of Omega-3 for Everyday Wellness',
      date: 'September 2026',
      readTime: '5 min read',
      excerpt: 'Chia oil contains the highest plant-based concentration of ALA omega-3. Learn how a daily spoonful supports cardiovascular flexibility and glowing skin.',
      category: 'Healthy Fats',
      image: 'assets/products/ads/chia-oil-ad.webp'
    },
    {
      id: 'chia-yoghurt-probiotics-nutrition',
      title: 'Chia Yoghurt: A Delicious Combination of Probiotics, Chia and Everyday Nutrition',
      date: 'August 2026',
      readTime: '4 min read',
      excerpt: 'The symbiotic power of live active cultures combined with soaked chia fiber. Why this creamy functional yoghurt is the ultimate afternoon restorative.',
      category: 'Probiotics',
      image: 'assets/products/ads/chia-yoghurt-ad.webp'
    },
    {
      id: 'understanding-prebiotics-probiotics',
      title: 'Understanding Why Your Gut Needs Both Prebiotics and Probiotics',
      date: 'July 2026',
      readTime: '6 min read',
      excerpt: 'Probiotics are the good bacteria; prebiotics are the food that keeps them thriving. Here is how synbiotics transform everyday digestion and vitality.',
      category: 'Science & Wellness',
      image: 'assets/products/ads/yacon-probiotic-syrup-kefir-ad.webp'
    },
    {
      id: 'food-as-medicine-everyday-wellness',
      title: 'Why Choose "Food as Medicine"? The Power of Food in Everyday Wellness',
      date: 'June 2026',
      readTime: '5 min read',
      excerpt: 'Our founding philosophy: nature provides the most potent preventative nourishment. How intentional daily dietary choices build lasting resilience.',
      category: 'Philosophy',
      image: 'assets/products/ads/hibiscus-dried-flowers-ad.webp'
    }
  ],

  // KENYAN DELIVERY ZONES
  deliveryZones: [
    { id: 'nairobi', name: 'Nairobi Metro (Same / Next Day)', fee: 350, turnaround: '24 hours' },
    { id: 'nyeri-central', name: 'Nyeri & Central Kenya (Local Courier)', fee: 250, turnaround: '12-24 hours' },
    { id: 'rest-of-kenya', name: 'Rest of Kenya (Parcel Courier / Matatu Service)', fee: 450, turnaround: '24-48 hours' }
  ],

  // ------------------------------------------------------------------------
  // CART STATE & OPERATIONS (WooCommerce Store API + Local Fallback Sync)
  // ------------------------------------------------------------------------
  formatKes(amount) {
    const num = Number(amount || 0);
    return `KES ${Math.round(num).toLocaleString('en-KE')}`;
  },

  isLiveWooCartActive() {
    const wc = window.AFYALISHE_WC;
    return Boolean(wc && wc.isWooLive && wc.wooCart && Array.isArray(wc.wooCart.items));
  },

  getCart() {
    if (this.isLiveWooCartActive()) {
      const wcCart = window.AFYALISHE_WC.wooCart;
      const minorUnit = Number((wcCart.totals && wcCart.totals.currency_minor_unit) ?? 2);
      const divisor = Math.pow(10, minorUnit);
      return wcCart.items.map((item) => {
        const unitMinor = Number((item.prices && item.prices.price) || 0);
        const lineMinor = Number((item.totals && item.totals.line_total) || unitMinor * item.quantity);
        const unitPrice = unitMinor / divisor;
        const lineTotal = lineMinor / divisor;
        const variationLabels = (item.variation || []).map((v) => v.value).filter(Boolean);
        return {
          key: item.key,
          wcId: item.id,
          id: item.slug || `wc-${item.id}`,
          name: window.AFYALISHE_WC.stripHtml(item.name),
          category: '',
          image: (item.images && item.images[0] && item.images[0].src) || 'assets/products/ads/chia-oil-ad.webp',
          size: variationLabels[0] || '',
          flavour: variationLabels[1] || null,
          quantity: item.quantity,
          unitPrice,
          lineTotal,
          priceText: this.formatKes(unitPrice),
          isWooItem: true
        };
      });
    }

    try {
      const stored = localStorage.getItem('afyalishe_cart');
      const items = stored ? JSON.parse(stored) : [];
      return items.map((item) => {
        const catalogMatch = this.products.find((p) => p.id === item.id);
        const unitPrice = Number(item.unitPrice || (catalogMatch && catalogMatch.priceNumeric) || 0);
        const qty = Math.max(1, Number(item.quantity || 1));
        return {
          ...item,
          unitPrice,
          lineTotal: unitPrice * qty,
          priceText: unitPrice > 0 ? this.formatKes(unitPrice) : (item.priceText || 'KES 0'),
          isWooItem: false
        };
      });
    } catch (e) {
      return [];
    }
  },

  getCartSubtotal() {
    if (this.isLiveWooCartActive() && window.AFYALISHE_WC.wooCart.totals) {
      const t = window.AFYALISHE_WC.wooCart.totals;
      const minorUnit = Number(t.currency_minor_unit ?? 2);
      return Number(t.total_items || 0) / Math.pow(10, minorUnit);
    }
    return this.getCart().reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
  },

  getAppliedCoupons() {
    if (this.isLiveWooCartActive() && Array.isArray(window.AFYALISHE_WC.wooCart.coupons)) {
      return window.AFYALISHE_WC.wooCart.coupons.map((c) => ({
        code: c.code,
        discount: Number((c.totals && c.totals.total_discount) || 0) / Math.pow(10, Number((c.totals && c.totals.currency_minor_unit) ?? 2))
      }));
    }
    return [];
  },

  saveCart(cart) {
    try {
      localStorage.setItem('afyalishe_cart', JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart } }));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  },

  async addToCart(productId, size = null, flavour = null, quantity = 1) {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return this.getCart();

    const chosenSize = size || (product.sizes && product.sizes.length ? product.sizes[0] : 'Standard');
    const chosenFlavour = flavour || (product.flavours && product.flavours.length ? product.flavours[0] : null);
    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    // 1. Live WooCommerce Store API mode
    if (product.wcId && window.AFYALISHE_WC) {
      let targetId = product.wcId;
      const variationPayload = [];
      if (product.wcType === 'variable' && Array.isArray(product.wcVariations) && product.wcVariations.length) {
        const matchedVar = product.wcVariations.find((v) => {
          const vals = (v.attributes || []).map((a) => String(a.value || '').toLowerCase());
          return vals.includes(String(chosenSize).toLowerCase()) || (chosenFlavour && vals.includes(String(chosenFlavour).toLowerCase()));
        });
        if (matchedVar && matchedVar.id) {
          targetId = matchedVar.id;
        }
      }
      await window.AFYALISHE_WC.addWooItem(targetId, qty, variationPayload);
      const updated = this.getCart();
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: updated } }));
      return updated;
    }

    // 2. Graceful local catalog fallback (pre-WooCommerce catalog population)
    const cart = this.getCart().filter((i) => !i.isWooItem);
    const existingIndex = cart.findIndex(
      (item) => item.id === productId && item.size === chosenSize && item.flavour === chosenFlavour
    );

    const unitPrice = Number(product.priceNumeric || 0);
    if (existingIndex > -1) {
      cart[existingIndex].quantity += qty;
      cart[existingIndex].lineTotal = unitPrice * cart[existingIndex].quantity;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        image: product.image,
        size: chosenSize,
        flavour: chosenFlavour,
        quantity: qty,
        unitPrice,
        lineTotal: unitPrice * qty,
        priceText: unitPrice > 0 ? this.formatKes(unitPrice) : product.priceText
      });
    }

    this.saveCart(cart);
    return cart;
  },

  async updateQuantity(index, delta) {
    const cart = this.getCart();
    const target = cart[index];
    if (!target) return;

    const nextQty = target.quantity + delta;

    if (target.isWooItem && target.key && window.AFYALISHE_WC) {
      if (nextQty <= 0) {
        await window.AFYALISHE_WC.removeWooItem(target.key);
      } else {
        await window.AFYALISHE_WC.updateWooItem(target.key, nextQty);
      }
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: this.getCart() } }));
      return;
    }

    if (nextQty <= 0) {
      cart.splice(index, 1);
    } else {
      cart[index].quantity = nextQty;
      cart[index].lineTotal = Number(cart[index].unitPrice || 0) * nextQty;
    }
    this.saveCart(cart);
  },

  async removeFromCart(index) {
    const cart = this.getCart();
    const target = cart[index];
    if (!target) return;

    if (target.isWooItem && target.key && window.AFYALISHE_WC) {
      await window.AFYALISHE_WC.removeWooItem(target.key);
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: this.getCart() } }));
      return;
    }

    cart.splice(index, 1);
    this.saveCart(cart);
  },

  clearCart() {
    this.saveCart([]);
  },

  getCartCount() {
    const cart = this.getCart();
    return cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
  },

  // Generates a pre-filled WhatsApp link for direct ordering or product inquiry
  getWhatsAppOrderLink(itemOrCart, customerNotes = '') {
    const phone = this.whatsappNumber;
    let message = 'Hello Afyalishe Wellness,\nI would like to place an order / request pricing for:\n\n';

    if (Array.isArray(itemOrCart)) {
      if (itemOrCart.length === 0) {
        message += 'I am interested in exploring your natural wellness products.\n';
      } else {
        itemOrCart.forEach((item, idx) => {
          message += `${idx + 1}. *${item.name}*\n`;
          if (item.size) message += `   Size: ${item.size}\n`;
          if (item.flavour) message += `   Flavour: ${item.flavour}\n`;
          message += `   Quantity: ${item.quantity}\n\n`;
        });
      }
    } else if (itemOrCart && itemOrCart.name) {
      message += `*${itemOrCart.name}*\n`;
      if (itemOrCart.size) message += `Size: ${itemOrCart.size}\n`;
      if (itemOrCart.flavour) message += `Flavour: ${itemOrCart.flavour}\n`;
      if (itemOrCart.quantity) message += `Quantity: ${itemOrCart.quantity}\n`;
    }

    if (customerNotes) {
      message += `Note: ${customerNotes}\n`;
    }
    message += '\nPlease confirm availability and delivery to my location in Kenya. Thank you!';

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }
};
