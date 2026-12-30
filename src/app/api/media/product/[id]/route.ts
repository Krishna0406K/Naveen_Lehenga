import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const CURATED_SHERWANI_ITEMS = [
  { id: "sher-1", public_id: "groom-imperial-raw-silk-sherwani", secure_url: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
  { id: "sher-2", public_id: "groom-royal-zari-embroidered-achkan", secure_url: "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
  { id: "sher-3", public_id: "groom-maharaja-banarasi-sherwani", secure_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
  { id: "sher-4", public_id: "groom-velvet-embroidered-royal-sherwani", secure_url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
  { id: "sher-5", public_id: "groom-ivory-chikankari-bandhgala", secure_url: "https://images.unsplash.com/photo-1605296867304-46d5465a13f1?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
  { id: "sher-6", public_id: "groom-heritage-emerald-silk-sherwani", secure_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Groom Sherwani" },
];

const CURATED_DUPATTAS_ITEMS = [
  { id: "dup-1", public_id: "reuuyqoftd5s297h2gnq", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/reuuyqoftd5s297h2gnq.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Dupattas" },
  { id: "dup-2", public_id: "zwdecwtuidwcmszhzpaa", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/zwdecwtuidwcmszhzpaa.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Dupattas" },
  { id: "dup-3", public_id: "domtrra7oye8eahrs4cy", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925781/domtrra7oye8eahrs4cy.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Dupattas" },
  { id: "dup-4", public_id: "jehphqrwvn72hcx1swqc", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790925782/jehphqrwvn72hcx1swqc.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Dupattas" },
];

const CURATED_FULKARIS_ITEMS = [
  { id: "ful-1", public_id: "dpbkjavasooeuc1bjw3g", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933783/dpbkjavasooeuc1bjw3g.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Fulkaris" },
  { id: "ful-2", public_id: "xpbfjainl7evp9r7qs1n", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933782/xpbfjainl7evp9r7qs1n.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Fulkaris" },
  { id: "ful-3", public_id: "q0mcqhvvoakkqxz3xqqb", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933781/q0mcqhvvoakkqxz3xqqb.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Fulkaris" },
  { id: "ful-4", public_id: "cjuyviiexxxnhqu3lozr", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933780/cjuyviiexxxnhqu3lozr.jpg", width: 600, height: 800, format: "jpg", resource_type: "image", folder: "Fulkaris" },
];

const FALLBACK_LEHENGA_ITEMS = [
  { id: "leh-1", public_id: "wfawa9zrfxoryydp26qd", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933718/wfawa9zrfxoryydp26qd.jpg", width: 377, height: 530, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-2", public_id: "nay7iddqlay1wtaz1rpr", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933718/nay7iddqlay1wtaz1rpr.jpg", width: 365, height: 547, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-3", public_id: "toml649q3gywxq2nisa6", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933717/toml649q3gywxq2nisa6.jpg", width: 452, height: 678, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-4", public_id: "rojl3coz991qufo8j6wc", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933716/rojl3coz991qufo8j6wc.jpg", width: 365, height: 547, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-5", public_id: "dbz0xlcizyjc9wolh2ez", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933716/dbz0xlcizyjc9wolh2ez.jpg", width: 191, height: 263, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-6", public_id: "fr1slleloikfmuiutxed", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933715/fr1slleloikfmuiutxed.jpg", width: 381, height: 524, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-7", public_id: "lbegf1dgfrqq6jvlrnss", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933714/lbegf1dgfrqq6jvlrnss.jpg", width: 365, height: 547, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-8", public_id: "ey3uyjznhig3mliwy9eo", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933713/ey3uyjznhig3mliwy9eo.jpg", width: 366, height: 546, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-9", public_id: "encojaisgl5eztm4irf4", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933713/encojaisgl5eztm4irf4.jpg", width: 381, height: 524, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-10", public_id: "jtlvcymhg2xfwil1ntxz", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933712/jtlvcymhg2xfwil1ntxz.jpg", width: 480, height: 640, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-11", public_id: "fazzldxm8zykboz3fpwt", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933712/fazzldxm8zykboz3fpwt.jpg", width: 399, height: 501, format: "jpg", resource_type: "image", folder: "Lehenga" },
  { id: "leh-12", public_id: "ksdp2xxpblaotjmcfuuv", secure_url: "https://res.cloudinary.com/dsqjawcbo/image/upload/v1790933711/ksdp2xxpblaotjmcfuuv.jpg", width: 365, height: 547, format: "jpg", resource_type: "image", folder: "Lehenga" },
];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const publicId = decodeURIComponent(id);
    const url = new URL(request.url);
    const queryCategory = url.searchParams.get("category");

    // 1. Check backend product-service first
    try {
      const prodServiceUrl = process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL || 'http://localhost:5002';
      const res = await fetch(`${prodServiceUrl}/api/v1/products/${encodeURIComponent(publicId)}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const p = json?.data?.product || json?.product;
        if (p) {
          const imgs = (p.images || []).map((im: any) => (typeof im === 'string' ? im : im.url)).filter(Boolean);
          const primaryImg = imgs[0] || p.image || "/hero.jpg";
          return NextResponse.json({
            product: {
              id: p.id || p._id,
              public_id: p.id || p._id,
              name: p.title || p.name,
              title: p.title || p.name,
              price: Number(p.price),
              mrp: p.mrp ? Number(p.mrp) : Number(p.price),
              category: p.category ? (p.category.charAt(0).toUpperCase() + p.category.slice(1)) : (queryCategory || "Sarees"),
              fabric: p.fabric,
              description: p.description,
              secure_url: primaryImg,
              image: primaryImg,
              images: imgs.length > 0 ? imgs : [primaryImg],
              stock: p.stock,
              format: "webp",
              resource_type: "image",
              folder: p.category || queryCategory || "Sarees"
            }
          }, {
            headers: {
              "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate"
            }
          });
        }
      }
    } catch (e) {
      console.warn("Could not fetch product from product-service in product detail route:", e);
    }

    // Check curated and fallback collections second
    const allStatic = [
      ...CURATED_SHERWANI_ITEMS,
      ...CURATED_DUPATTAS_ITEMS,
      ...CURATED_FULKARIS_ITEMS,
      ...FALLBACK_LEHENGA_ITEMS,
    ];
    const staticMatch = allStatic.find((item) => item.public_id === publicId || item.id === publicId);
    if (staticMatch) {
      return NextResponse.json({
        product: {
          id: staticMatch.id,
          public_id: staticMatch.public_id,
          secure_url: staticMatch.secure_url,
          width: staticMatch.width,
          height: staticMatch.height,
          format: staticMatch.format,
          resource_type: staticMatch.resource_type,
          folder: queryCategory || staticMatch.folder,
        },
      });
    }

    // Fetch the single resource using Cloudinary Admin API
    let resource;
    try {
      resource = await cloudinary.api.resource(publicId, { resource_type: "image" });
    } catch (e: any) {
      if (e.error && e.error.http_code === 404) {
        try {
          resource = await cloudinary.api.resource(publicId, { resource_type: "video" });
        } catch {
          // If still not found, return 404 json
          return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }
      } else {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }
    }

    // Infer folder if not present
    let folder = queryCategory || resource.folder;
    if (!folder) {
      const pid = publicId.toLowerCase();
      if (pid.includes("saree")) folder = "Sarees";
      else if (pid.includes("lehenga")) folder = "Lehenga";
      else if (pid.includes("suit")) folder = "Suits";
      else if (pid.includes("kurti")) folder = "Kurtis";
      else if (pid.includes("sherwani") || pid.includes("groom")) folder = "Groom Sherwani";
      else if (pid.includes("dupatta")) folder = "Dupattas";
      else if (pid.includes("fulkari")) folder = "Fulkaris";
      else folder = "Sarees";
    }

    const product = {
      id: resource.asset_id,
      public_id: resource.public_id,
      secure_url: resource.secure_url,
      width: resource.width,
      height: resource.height,
      format: resource.format,
      resource_type: resource.resource_type,
      folder,
    };

    return NextResponse.json({ product });
  } catch (error: any) {
    console.error("Cloudinary Single API Error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}
