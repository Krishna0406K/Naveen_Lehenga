import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Configure Cloudinary using environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Curated collections for categories that do not exist in Cloudinary or for offline resilience
const CURATED_SHERWANI_ITEMS = [
  { id: "sher-1", public_id: "groom-imperial-raw-silk-sherwani", secure_url: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
  { id: "sher-2", public_id: "groom-royal-zari-embroidered-achkan", secure_url: "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
  { id: "sher-3", public_id: "groom-maharaja-banarasi-sherwani", secure_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
  { id: "sher-4", public_id: "groom-velvet-embroidered-royal-sherwani", secure_url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
  { id: "sher-5", public_id: "groom-ivory-chikankari-bandhgala", secure_url: "https://images.unsplash.com/photo-1605296867304-46d5465a13f1?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
  { id: "sher-6", public_id: "groom-heritage-emerald-silk-sherwani", secure_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", wedding_type: "Groom Sherwani" },
];

const CURATED_DUPATTAS_ITEMS = [
  { id: "dup-1", public_id: "reuuyqoftd5s297h2gnq", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/reuuyqoftd5s297h2gnq.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "dup-2", public_id: "zwdecwtuidwcmszhzpaa", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/zwdecwtuidwcmszhzpaa.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "dup-3", public_id: "domtrra7oye8eahrs4cy", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925781/domtrra7oye8eahrs4cy.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "dup-4", public_id: "jehphqrwvn72hcx1swqc", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/jehphqrwvn72hcx1swqc.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
];

const CURATED_FULKARIS_ITEMS = [
  { id: "ful-1", public_id: "dpbkjavasooeuc1bjw3g", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933783/dpbkjavasooeuc1bjw3g.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "ful-2", public_id: "xpbfjainl7evp9r7qs1n", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933782/xpbfjainl7evp9r7qs1n.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "ful-3", public_id: "q0mcqhvvoakkqxz3xqqb", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933781/q0mcqhvvoakkqxz3xqqb.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
  { id: "ful-4", public_id: "cjuyviiexxxnhqu3lozr", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933780/cjuyviiexxxnhqu3lozr.jpg", width: 600, height: 800, format: "jpg", resource_type: "image" },
];

const FALLBACK_LEHENGA_ITEMS = [
  { id: "leh-1", public_id: "wfawa9zrfxoryydp26qd", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933718/wfawa9zrfxoryydp26qd.jpg", width: 377, height: 530, format: "jpg", resource_type: "image" },
  { id: "leh-2", public_id: "nay7iddqlay1wtaz1rpr", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933718/nay7iddqlay1wtaz1rpr.jpg", width: 365, height: 547, format: "jpg", resource_type: "image" },
  { id: "leh-3", public_id: "toml649q3gywxq2nisa6", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933717/toml649q3gywxq2nisa6.jpg", width: 452, height: 678, format: "jpg", resource_type: "image" },
  { id: "leh-4", public_id: "rojl3coz991qufo8j6wc", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933716/rojl3coz991qufo8j6wc.jpg", width: 365, height: 547, format: "jpg", resource_type: "image" },
  { id: "leh-5", public_id: "dbz0xlcizyjc9wolh2ez", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933716/dbz0xlcizyjc9wolh2ez.jpg", width: 191, height: 263, format: "jpg", resource_type: "image" },
  { id: "leh-6", public_id: "fr1slleloikfmuiutxed", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933715/fr1slleloikfmuiutxed.jpg", width: 381, height: 524, format: "jpg", resource_type: "image" },
  { id: "leh-7", public_id: "lbegf1dgfrqq6jvlrnss", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933714/lbegf1dgfrqq6jvlrnss.jpg", width: 365, height: 547, format: "jpg", resource_type: "image" },
  { id: "leh-8", public_id: "ey3uyjznhig3mliwy9eo", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933713/ey3uyjznhig3mliwy9eo.jpg", width: 366, height: 546, format: "jpg", resource_type: "image" },
  { id: "leh-9", public_id: "encojaisgl5eztm4irf4", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933713/encojaisgl5eztm4irf4.jpg", width: 381, height: 524, format: "jpg", resource_type: "image" },
  { id: "leh-10", public_id: "jtlvcymhg2xfwil1ntxz", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933712/jtlvcymhg2xfwil1ntxz.jpg", width: 480, height: 640, format: "jpg", resource_type: "image" },
  { id: "leh-11", public_id: "fazzldxm8zykboz3fpwt", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933712/fazzldxm8zykboz3fpwt.jpg", width: 399, height: 501, format: "jpg", resource_type: "image" },
  { id: "leh-12", public_id: "ksdp2xxpblaotjmcfuuv", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933711/ksdp2xxpblaotjmcfuuv.jpg", width: 365, height: 547, format: "jpg", resource_type: "image" },
];

// In-memory cache for live Cloudinary searches
const memoryCache = new Map<string, { media: any[]; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  try {
    const { category } = await params;
    const catLower = (category || "").toLowerCase().trim();

    const url = new URL(request.url);
    const pageParam = url.searchParams.get("page");
    const limitParam = url.searchParams.get("limit");
    const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : null;
    const limit = limitParam ? Math.max(1, Math.min(100, parseInt(limitParam, 10))) : null;

    let allMedia: any[] = [];

    // Helper: fetch folder from Cloudinary with cache and fallback
    async function fetchCloudinaryFolder(folderName: string, fallback: any[]): Promise<any[]> {
      const cached = memoryCache.get(folderName);
      if (cached && cached.media.length > 0 && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.media;
      }
      try {
        const result = await cloudinary.search
          .expression(`folder:${folderName}`)
          .sort_by("created_at", "desc")
          .max_results(100)
          .execute();

        const resources = (result.resources || []).map((r: any) => ({
          id: r.asset_id,
          public_id: r.public_id,
          secure_url: r.secure_url,
          width: r.width,
          height: r.height,
          format: r.format,
          resource_type: r.resource_type,
          ...(r.resource_type === "video" && { duration: r.duration }),
        }));

        if (resources.length > 0) {
          memoryCache.set(folderName, { media: resources, timestamp: Date.now() });
          return resources;
        }
      } catch (err) {
        console.error(`Failed to fetch Cloudinary folder [${folderName}]:`, err);
      }
      return fallback;
    }

    // Category Dispatch
    if (catLower === "all") {
      const [sarees, suits, kurtis, rawLehenga] = await Promise.all([
        fetchCloudinaryFolder("Sarees", []),
        fetchCloudinaryFolder("suits", []),
        fetchCloudinaryFolder("kurtis", []),
        fetchCloudinaryFolder("Lehenga", FALLBACK_LEHENGA_ITEMS),
      ]);
      const lehengas = rawLehenga.filter((_, idx) => idx % 2 !== 0);
      const bridalLehengas = rawLehenga.filter((_, idx) => idx % 2 === 0).map((item) => ({ ...item, wedding_type: "Bride Lehenga" }));
      allMedia = [
        ...sarees,
        ...suits,
        ...kurtis,
        ...lehengas,
        ...bridalLehengas,
        ...CURATED_SHERWANI_ITEMS,
        ...CURATED_DUPATTAS_ITEMS,
        ...CURATED_FULKARIS_ITEMS,
      ];
    } else if (catLower === "groom-sherwani" || catLower === "sherwani" || catLower === "groomsherwani" || catLower === "groom_sherwani") {
      allMedia = CURATED_SHERWANI_ITEMS;
    } else if (catLower === "dupattas") {
      allMedia = CURATED_DUPATTAS_ITEMS;
    } else if (catLower === "fulkaris") {
      allMedia = CURATED_FULKARIS_ITEMS;
    } else if (catLower === "bride-lehenga" || catLower === "bridelehenga" || catLower === "bride_lehenga") {
      // Bride Lehenga: fetch Lehenga items from Cloudinary and strictly take even-indexed items
      const rawLehenga = await fetchCloudinaryFolder("Lehenga", FALLBACK_LEHENGA_ITEMS);
      allMedia = rawLehenga.filter((_, idx) => idx % 2 === 0);
    } else if (catLower === "lehenga") {
      // Regular Lehenga: strictly take odd-indexed items (Bride Lehenga is NEVER shown in Lehenga option)
      const rawLehenga = await fetchCloudinaryFolder("Lehenga", FALLBACK_LEHENGA_ITEMS);
      allMedia = rawLehenga.filter((_, idx) => idx % 2 !== 0);
    } else if (catLower === "wedding") {
      // Wedding: combine Bride Lehengas and Groom Sherwanis
      const rawLehenga = await fetchCloudinaryFolder("Lehenga", FALLBACK_LEHENGA_ITEMS);
      const bridalLehengas = rawLehenga
        .filter((_, idx) => idx % 2 === 0)
        .map((item) => ({ ...item, wedding_type: "Bride Lehenga" }));
      
      // Interleave bridal and groom
      const combined: any[] = [];
      const maxLen = Math.max(bridalLehengas.length, CURATED_SHERWANI_ITEMS.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < bridalLehengas.length) combined.push(bridalLehengas[i]);
        if (i < CURATED_SHERWANI_ITEMS.length) combined.push(CURATED_SHERWANI_ITEMS[i]);
      }
      allMedia = combined;
    } else if (catLower === "sarees") {
      allMedia = await fetchCloudinaryFolder("Sarees", []);
    } else if (catLower === "suits") {
      allMedia = await fetchCloudinaryFolder("suits", []);
    } else if (catLower === "kurtis") {
      allMedia = await fetchCloudinaryFolder("kurtis", []);
    } else if (catLower === "reels") {
      allMedia = await fetchCloudinaryFolder("Reels", []);
    } else {
      allMedia = await fetchCloudinaryFolder(category, []);
    }

    // Merge real database products from product-service
    try {
      const prodServiceUrl = process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL || 'http://localhost:5002';
      const pRes = await fetch(`${prodServiceUrl}/api/v1/products?limit=100`, { cache: 'no-store' });
      if (pRes.ok) {
        const pData = await pRes.json();
        const dbProducts = pData?.data?.products || pData?.products || [];

        const matchingDbProds = dbProducts.filter((p: any) => {
          if (catLower === "all") return true;
          const pCat = (p.category || "").toLowerCase();
          const pSub = (p.subcategory || "").toLowerCase();

          if (catLower === "sarees") return pCat === "sarees";
          if (catLower === "suits") return pCat === "suits";
          if (catLower === "kurtis") return pCat === "kurtis";
          if (catLower === "lehenga") return pCat === "lehenga" && pSub !== "bride-lehenga";
          if (catLower === "bride-lehenga" || catLower === "bridelehenga") {
            return pCat === "bride-lehenga" || pSub === "bride-lehenga" || (pCat === "wedding" && pSub === "bride-lehenga");
          }
          if (catLower === "groom-sherwani" || catLower === "sherwani") {
            return pCat === "groom-sherwani" || pSub === "groom-sherwani" || (pCat === "wedding" && pSub === "groom-sherwani");
          }
          if (catLower === "dupattas") return pCat.includes("dupatta");
          if (catLower === "fulkaris" || catLower === "fulkari") return pCat.includes("fulkari") || pCat.includes("phulkari");
          if (catLower === "wedding") return pCat === "wedding" || pCat === "bride-lehenga" || pCat === "groom-sherwani";
          return pCat === catLower;
        });

        const mappedDbItems = matchingDbProds.map((p: any) => {
          const primaryImg = p.images?.[0]?.url || p.images?.[0] || p.image || "/hero.jpg";
          const allImgs = Array.isArray(p.images)
            ? p.images.map((im: any) => (typeof im === 'string' ? im : im.url)).filter(Boolean)
            : [primaryImg];

          return {
            id: p.id || p._id,
            public_id: p.id || p._id,
            name: p.title || p.name,
            title: p.title || p.name,
            category: p.category,
            price: Number(p.price),
            mrp: p.mrp ? Number(p.mrp) : Number(p.price),
            fabric: p.fabric,
            description: p.description,
            stock: p.stock,
            secure_url: primaryImg,
            image: primaryImg,
            images: allImgs,
            format: "webp",
            resource_type: "image",
            rating: 5,
            isDbProduct: true
          };
        });

        if (mappedDbItems.length > 0) {
          const dbImgUrls = new Set(mappedDbItems.map((p: any) => p.secure_url));
          const dbIds = new Set(mappedDbItems.map((p: any) => p.id));
          const filteredCloudinary = allMedia.filter((item: any) => !dbImgUrls.has(item.secure_url) && !dbIds.has(item.id) && !dbIds.has(item.public_id));
          // Prepend database products to top so newly added items show first!
          allMedia = [...mappedDbItems, ...filteredCloudinary];
        }
      }
    } catch (e) {
      console.warn("Could not fetch products from product-service in media route:", e);
    }

    const totalCount = allMedia.length;

    // Handle pagination if requested
    if (page !== null && limit !== null) {
      const totalPages = Math.max(1, Math.ceil(totalCount / limit));
      const startIndex = (page - 1) * limit;
      const paginatedMedia = allMedia.slice(startIndex, startIndex + limit);

      return NextResponse.json(
        {
          media: paginatedMedia,
          products: paginatedMedia,
          category,
          page,
          limit,
          total_pages: totalPages,
          total_count: totalCount,
          has_more: page < totalPages,
        },
        {
          headers: {
            "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
          },
        }
      );
    }

    // Default response returning all items
    return NextResponse.json(
      {
        media: allMedia,
        products: allMedia,
        category,
        total_count: totalCount,
      },
      {
        headers: {
          "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
        },
      }
    );
  } catch (error: any) {
    console.error("API Error in /api/media/[category]:", error);
    return NextResponse.json(
      { error: "Failed to fetch media", details: error?.message || String(error) },
      { status: 500 }
    );
  }
}
