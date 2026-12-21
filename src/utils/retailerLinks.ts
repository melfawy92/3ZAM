export interface ResolvedRetailerLink {
  url: string;
  labelAr: string;
  labelEn: string;
  hostname: string;
  isDirect: boolean;
}

interface StoreSearchRule {
  match: RegExp;
  countries?: string[];
  buildUrl: (query: string, countryCode: string) => string;
}

const KNOWN_STORES: StoreSearchRule[] = [
  // Amazon regional domains
  {
    match: /amazon|أمازون|امازون/i,
    buildUrl: (q, cc) => {
      const domainMap: Record<string, string> = {
        EG: 'www.amazon.eg',
        SA: 'www.amazon.sa',
        AE: 'www.amazon.ae',
        US: 'www.amazon.com',
        GB: 'www.amazon.co.uk',
        DE: 'www.amazon.de',
        FR: 'www.amazon.fr',
        IT: 'www.amazon.it',
        ES: 'www.amazon.es',
        NL: 'www.amazon.nl',
        CA: 'www.amazon.ca',
        AU: 'www.amazon.com.au',
        TR: 'www.amazon.com.tr',
        JP: 'www.amazon.co.jp',
        IN: 'www.amazon.in',
      };
      const host = domainMap[cc] ?? 'www.amazon.com';
      return `https://${host}/s?k=${encodeURIComponent(q)}`;
    },
  },
  // Noon
  {
    match: /noon|نون/i,
    buildUrl: (q, cc) => {
      const region = cc === 'SA' ? 'saudi-en' : cc === 'AE' ? 'uae-en' : 'egypt-en';
      return `https://www.noon.com/${region}/search/?q=${encodeURIComponent(q)}`;
    },
  },
  // Jumia
  {
    match: /jumia|جوميا/i,
    buildUrl: (q, cc) => {
      const domain = cc === 'MA' ? 'www.jumia.ma' : cc === 'DZ' ? 'www.jumia.dz' : cc === 'TN' ? 'www.jumia.com.tn' : 'www.jumia.com.eg';
      return `https://${domain}/catalog/?q=${encodeURIComponent(q)}`;
    },
  },
  // Carrefour
  {
    match: /carrefour|كارفور/i,
    buildUrl: (q, cc) => {
      const cfg: Record<string, string> = {
        EG: 'https://www.carrefouregypt.com/mafegy/en/v4/search?keyword=',
        AE: 'https://www.carrefouruae.com/mafuae/en/v4/search?keyword=',
        SA: 'https://www.carrefourksa.com/mafsau/en/v4/search?keyword=',
        QA: 'https://www.carrefourqatar.com/mafqa/en/v4/search?keyword=',
        KW: 'https://www.carrefourkuwait.com/mafkwt/en/v4/search?keyword=',
        JO: 'https://www.carrefourjordan.com/mafjor/en/v4/search?keyword=',
        OM: 'https://www.carrefouroman.com/mafomn/en/v4/search?keyword=',
        BH: 'https://www.carrefourbahrain.com/mafbhr/en/v4/search?keyword=',
      };
      const base = cfg[cc] ?? 'https://www.google.com/search?q=carrefour+';
      return `${base}${encodeURIComponent(q)}`;
    },
  },
  // Nahdi (Saudi)
  {
    match: /nahdi|النهدي|نهدي/i,
    buildUrl: (q) => `https://www.nahdionline.com/en/search?query=${encodeURIComponent(q)}`,
  },
  // Al-Dawaa (Saudi)
  {
    match: /al-?dawaa|الدواء/i,
    buildUrl: (q) => `https://www.al-dawaa.com/english/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  },
  // Jarir
  {
    match: /jarir|جرير/i,
    buildUrl: (q, cc) => {
      const seg = cc === 'QA' ? 'qa-en' : cc === 'KW' ? 'kw-en' : cc === 'AE' ? 'ae-en' : 'sa-en';
      return `https://www.jarir.com/${seg}/catalogsearch/result?search=${encodeURIComponent(q)}`;
    },
  },
  // Extra (Saudi/Bahrain/Oman)
  {
    match: /\bextra\b|اكسترا|إكسترا/i,
    buildUrl: (q) => `https://www.extra.com/en-sa/search/?text=${encodeURIComponent(q)}`,
  },
  // B.TECH (Egypt)
  {
    match: /b\.?tech|بي\s*تك/i,
    buildUrl: (q) => `https://btech.com/en/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  },
  // El-Ezaby Pharmacy (Egypt)
  {
    match: /ezaby|العزبي/i,
    buildUrl: (q) => `https://www.elezabypharmacy.com/en/search/?q=${encodeURIComponent(q)}`,
  },
  // Xcite (Kuwait / Saudi)
  {
    match: /xcite|اكسايت|إكسايت/i,
    buildUrl: (q, cc) => {
      const base = cc === 'SA' ? 'https://www.xcite.com.sa' : 'https://www.xcite.com';
      return `${base}/search?q=${encodeURIComponent(q)}`;
    },
  },
  // Blink (Kuwait)
  {
    match: /blink|بلينك/i,
    buildUrl: (q) => `https://www.blink.com.kw/en/search?q=${encodeURIComponent(q)}`,
  },
  // Boots Middle East / UK
  {
    match: /boots|بوتس/i,
    buildUrl: (q, cc) => {
      const sub: Record<string, string> = {
        KW: 'https://www.kw.boots.com/en/search?q=',
        AE: 'https://www.ae.boots.com/en/search?q=',
        SA: 'https://www.sa.boots.com/en/search?q=',
        QA: 'https://www.qa.boots.com/en/search?q=',
        BH: 'https://www.bh.boots.com/en/search?q=',
        GB: 'https://www.boots.com/search?q=',
      };
      return `${sub[cc] ?? 'https://www.kw.boots.com/en/search?q='}${encodeURIComponent(q)}`;
    },
  },
  // Taw9eel (Kuwait)
  {
    match: /taw9eel|توصيل/i,
    buildUrl: (q) => `https://www.taw9eel.com/en/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  },
  // Sharaf DG
  {
    match: /sharaf\s*dg|شرف\s*دي\s*جي/i,
    buildUrl: (q, cc) => {
      const host = cc === 'EG' ? 'egypt.sharafdg.com' : cc === 'BH' ? 'bahrain.sharafdg.com' : cc === 'OM' ? 'oman.sharafdg.com' : 'uae.sharafdg.com';
      return `https://${host}/?q=${encodeURIComponent(q)}`;
    },
  },
  // Lulu Hypermarket
  {
    match: /lulu|لولو/i,
    buildUrl: (q, cc) => {
      const seg: Record<string, string> = {
        KW: 'en-kw',
        AE: 'en-ae',
        SA: 'en-sa',
        QA: 'en-qa',
        BH: 'en-bh',
        OM: 'en-om',
        EG: 'en-eg',
      };
      return `https://www.luluhypermarket.com/${seg[cc] ?? 'en-ae'}/search/?text=${encodeURIComponent(q)}`;
    },
  },
  // Boutiqaat
  {
    match: /boutiqaat|بوتيكات/i,
    buildUrl: (q) => `https://www.boutiqaat.com/en-kw/search/?q=${encodeURIComponent(q)}`,
  },
  // Sephora
  {
    match: /sephora|سيفورا/i,
    buildUrl: (q, cc) => {
      if (cc === 'AE' || cc === 'SA' || cc === 'KW' || cc === 'QA' || cc === 'BH' || cc === 'OM') {
        return `https://www.sephora.me/en/search?q=${encodeURIComponent(q)}`;
      }
      return `https://www.sephora.com/search?keyword=${encodeURIComponent(q)}`;
    },
  },
  // iHerb
  {
    match: /iherb|آيهيرب|اي\s*هيرب/i,
    buildUrl: (q) => `https://www.iherb.com/search?kw=${encodeURIComponent(q)}`,
  },
  // Trendyol
  {
    match: /trendyol|ترينديول/i,
    buildUrl: (q) => `https://www.trendyol.com/en/sr?q=${encodeURIComponent(q)}`,
  },
  // Hepsiburada
  {
    match: /hepsiburada/i,
    buildUrl: (q) => `https://www.hepsiburada.com/ara?q=${encodeURIComponent(q)}`,
  },
  // Walmart / Target / Best Buy
  {
    match: /walmart/i,
    buildUrl: (q) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    match: /target/i,
    buildUrl: (q) => `https://www.target.com/s?searchTerm=${encodeURIComponent(q)}`,
  },
  {
    match: /best\s*buy/i,
    buildUrl: (q) => `https://www.bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(q)}`,
  },
  // Nice One (Saudi/Gulf beauty)
  {
    match: /nice\s*one|نايس\s*ون/i,
    buildUrl: (q) => `https://niceonesa.com/en/search?q=${encodeURIComponent(q)}`,
  },
  // Faces (Middle East beauty)
  {
    match: /faces|وجوه/i,
    buildUrl: (q) => `https://www.faces.com/en/search?q=${encodeURIComponent(q)}`,
  },
];

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function buildProductSearchQuery(brand: string, nameEn: string, nameAr: string, variant?: string): string {
  const base = nameEn.trim() || nameAr.trim();
  const parts: string[] = [];
  if (brand && !base.toLowerCase().includes(brand.toLowerCase())) {
    parts.push(brand.trim());
  }
  if (base) parts.push(base);
  if (variant && !base.toLowerCase().includes(variant.toLowerCase())) {
    parts.push(variant.trim());
  }
  return parts.join(' ').trim();
}

export function resolveRetailerLink(params: {
  retailerName: string;
  verifiedUrl?: string;
  productQuery: string;
  countryCode: string;
  countryNameEn: string;
}): ResolvedRetailerLink {
  const { retailerName, verifiedUrl, productQuery, countryCode, countryNameEn } = params;

  // 1. Prefer verified direct URL from search grounding
  if (
    typeof verifiedUrl === 'string' &&
    (verifiedUrl.startsWith('https://') || verifiedUrl.startsWith('http://'))
  ) {
    return {
      url: verifiedUrl,
      labelAr: 'رابط مباشر',
      labelEn: 'Direct link',
      hostname: extractHostname(verifiedUrl),
      isDirect: true,
    };
  }

  // 2. Match known regional store search endpoint
  const rule = KNOWN_STORES.find((r) => r.match.test(retailerName));
  if (rule) {
    const url = rule.buildUrl(productQuery, countryCode.toUpperCase());
    return {
      url,
      labelAr: 'عرض في المتجر',
      labelEn: 'View on store',
      hostname: extractHostname(url),
      isDirect: false,
    };
  }

  // 3. Fallback: targeted web search on Google for retailer + product + country
  const fallbackUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${retailerName} ${productQuery} ${countryNameEn}`
  )}`;
  return {
    url: fallbackUrl,
    labelAr: 'بحث عن الرابط',
    labelEn: 'Find link',
    hostname: 'google.com',
    isDirect: false,
  };
}

export function buildGoogleShoppingUrl(productQuery: string, countryNameEn: string): string {
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${productQuery} ${countryNameEn}`)}`;
}

export function buildGoogleBuyUrl(productQuery: string, countryNameEn: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`buy ${productQuery} ${countryNameEn} price`)}`;
}
