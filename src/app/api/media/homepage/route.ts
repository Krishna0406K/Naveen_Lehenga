import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Authentic fallback image URLs directly from Cloudinary account
const CANONICAL_CATEGORY_IMAGES: Record<string, string> = {
  sarees: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg",
  suits: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933784/jci0hou8w1znvyrrl7zq.jpg",
  lehenga: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/nay7iddqlay1wtaz1rpr.jpg",
  kurtis: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933623/zbqbsj1nqjpmpxdw0jug.webp",
  dupattas: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/reuuyqoftd5s297h2gnq.jpg",
  fulkaris: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933783/dpbkjavasooeuc1bjw3g.jpg",
  "bride-lehenga": "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/wfawa9zrfxoryydp26qd.jpg",
  "groom-sherwani": "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800",
};

// In-memory cache for ultra-fast responses
let homepageCachedPayload: any = null;
let homepageCachedTime = 0;
const CACHE_TTL_MS = 10 * 1000; // 10 seconds

export async function GET() {
  const now = Date.now();
  if (homepageCachedPayload && (now - homepageCachedTime < CACHE_TTL_MS)) {
    return NextResponse.json(homepageCachedPayload, {
      headers: {
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      },
    });
  }

  try {
    // Fetch folders in parallel
    const [sareesSearch, suitsSearch, lehengaSearch, kurtisSearch] = await Promise.all([
      cloudinary.search.expression("folder:Sarees").max_results(6).execute().catch(() => ({ resources: [] })),
      cloudinary.search.expression("folder:suits").max_results(6).execute().catch(() => ({ resources: [] })),
      cloudinary.search.expression("folder:Lehenga").max_results(12).execute().catch(() => ({ resources: [] })),
      cloudinary.search.expression("folder:kurtis").max_results(6).execute().catch(() => ({ resources: [] })),
    ]);

    const formatImg = (url?: string, fallback = "") => {
      if (!url) return fallback;
      return url.replace("/upload/", "/upload/f_auto,q_auto,w_600/");
    };

    const sareeImg = formatImg(sareesSearch.resources?.[0]?.secure_url, CANONICAL_CATEGORY_IMAGES.sarees);
    const suitImg = formatImg(suitsSearch.resources?.[0]?.secure_url, CANONICAL_CATEGORY_IMAGES.suits);
    const kurtiImg = formatImg(kurtisSearch.resources?.[0]?.secure_url, CANONICAL_CATEGORY_IMAGES.kurtis);

    // Bride Lehenga is even-indexed, Casual Lehenga is odd-indexed
    const lehengas = lehengaSearch.resources || [];
    const bridalLehengas = lehengas.filter((_: any, idx: number) => idx % 2 === 0);
    const casualLehengas = lehengas.filter((_: any, idx: number) => idx % 2 !== 0);

    const brideImg = formatImg(bridalLehengas[0]?.secure_url, CANONICAL_CATEGORY_IMAGES["bride-lehenga"]);
    const lehengaImg = formatImg(casualLehengas[0]?.secure_url, CANONICAL_CATEGORY_IMAGES.lehenga);

    const categories = [
      { id: "sarees", name: "SAREES", href: "/products?category=sarees", image: sareeImg },
      { id: "suits", name: "SUITS", href: "/products?category=suits", image: suitImg },
      { id: "lehenga", name: "LEHENGA", href: "/products?category=lehenga", image: lehengaImg },
      { id: "kurtis", name: "KURTIS", href: "/products?category=kurtis", image: kurtiImg },
      { id: "dupattas", name: "DUPATTAS", href: "/products?category=dupattas", image: CANONICAL_CATEGORY_IMAGES.dupattas },
      { id: "fulkaris", name: "FULKARIS", href: "/products?category=fulkaris", image: CANONICAL_CATEGORY_IMAGES.fulkaris },
      { id: "bride-lehenga", name: "BRIDE LEHENGA", href: "/wedding/bride-lehenga", image: brideImg },
      { id: "groom-sherwani", name: "GROOM SHERWANI", href: "/wedding/groom-sherwani", image: CANONICAL_CATEGORY_IMAGES["groom-sherwani"] },
    ];

    const bestSellers = [
      {
        id: sareesSearch.resources?.[0]?.public_id || "kons56irc4d6twwt3808",
        name: "Royal Zari Silk Saree",
        category: "Sarees",
        price: 4999,
        image: sareeImg,
      },
      {
        id: bridalLehengas[0]?.public_id || "wfawa9zrfxoryydp26qd",
        name: "Imperial Zardozi Bridal Lehenga",
        category: "Bride Lehenga",
        price: 24999,
        image: brideImg,
      },
      {
        id: kurtisSearch.resources?.[0]?.public_id || "zbqbsj1nqjpmpxdw0jug",
        name: "Handcrafted Festive Kurti Set",
        category: "Kurtis",
        price: 3499,
        image: kurtiImg,
      },
      {
        id: suitsSearch.resources?.[0]?.public_id || "jci0hou8w1znvyrrl7zq",
        name: "Chanderi Embroidered Suit Set",
        category: "Suits",
        price: 4299,
        image: suitImg,
      },
    ];

    let dbProducts: any[] = [];
    try {
      const prodServiceUrl = process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL || 'http://localhost:5002';
      const pRes = await fetch(`${prodServiceUrl}/api/v1/products?limit=8`, { cache: 'no-store' });
      if (pRes.ok) {
        const pJson = await pRes.json();
        dbProducts = pJson?.data?.products || pJson?.products || [];
      }
    } catch (e) {
      console.warn("Could not fetch products from product-service on homepage:", e);
    }

    const mappedDbBestSellers = dbProducts.map((p: any) => ({
      id: p.id || p._id,
      name: p.title || p.name,
      category: p.category ? (p.category.charAt(0).toUpperCase() + p.category.slice(1)) : "Sarees",
      price: Number(p.price),
      image: p.images?.[0]?.url || p.images?.[0] || p.image || "/hero.jpg",
    }));

    const existingIds = new Set(mappedDbBestSellers.map((b: any) => b.id));
    const combinedBestSellers = [
      ...mappedDbBestSellers,
      ...bestSellers.filter((b: any) => !existingIds.has(b.id))
    ].slice(0, 8);

    const payload = { categories, bestSellers: combinedBestSellers };
    homepageCachedPayload = payload;
    homepageCachedTime = Date.now();

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (err: any) {
    console.error("Homepage media error:", err);
    // If external call fails, return instant canonical fallback
    const fallbackPayload = {
      categories: [
        { id: "sarees", name: "SAREES", href: "/products?category=sarees", image: CANONICAL_CATEGORY_IMAGES.sarees },
        { id: "suits", name: "SUITS", href: "/products?category=suits", image: CANONICAL_CATEGORY_IMAGES.suits },
        { id: "lehenga", name: "LEHENGA", href: "/products?category=lehenga", image: CANONICAL_CATEGORY_IMAGES.lehenga },
        { id: "kurtis", name: "KURTIS", href: "/products?category=kurtis", image: CANONICAL_CATEGORY_IMAGES.kurtis },
        { id: "dupattas", name: "DUPATTAS", href: "/products?category=dupattas", image: CANONICAL_CATEGORY_IMAGES.dupattas },
        { id: "fulkaris", name: "FULKARIS", href: "/products?category=fulkaris", image: CANONICAL_CATEGORY_IMAGES.fulkaris },
        { id: "bride-lehenga", name: "BRIDE LEHENGA", href: "/wedding/bride-lehenga", image: CANONICAL_CATEGORY_IMAGES["bride-lehenga"] },
        { id: "groom-sherwani", name: "GROOM SHERWANI", href: "/wedding/groom-sherwani", image: CANONICAL_CATEGORY_IMAGES["groom-sherwani"] },
      ],
      bestSellers: [
        { id: "kons56irc4d6twwt3808", name: "Royal Zari Silk Saree", category: "Sarees", price: 4999, image: CANONICAL_CATEGORY_IMAGES.sarees },
        { id: "wfawa9zrfxoryydp26qd", name: "Imperial Zardozi Bridal Lehenga", category: "Bride Lehenga", price: 24999, image: CANONICAL_CATEGORY_IMAGES["bride-lehenga"] },
        { id: "zbqbsj1nqjpmpxdw0jug", name: "Handcrafted Festive Kurti Set", category: "Kurtis", price: 3499, image: CANONICAL_CATEGORY_IMAGES.kurtis },
        { id: "jci0hou8w1znvyrrl7zq", name: "Chanderi Embroidered Suit Set", category: "Suits", price: 4299, image: CANONICAL_CATEGORY_IMAGES.suits },
      ],
    };

    return NextResponse.json(fallbackPayload, {
      headers: {
        "Cache-Control": "public, max-age=600, s-maxage=1800, stale-while-revalidate=86400",
      },
    });
  }
}
