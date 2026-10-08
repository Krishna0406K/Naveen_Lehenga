import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const publicId = decodeURIComponent(id);

    // Fetch the single resource using Cloudinary Admin API
    let resource;
    try {
      resource = await cloudinary.api.resource(publicId, { resource_type: "image" });
    } catch (e: any) {
      if (e.error && e.error.http_code === 404) {
        resource = await cloudinary.api.resource(publicId, { resource_type: "video" });
      } else {
        throw e;
      }
    }

    const product = {
      id: resource.asset_id,
      public_id: resource.public_id,
      secure_url: resource.secure_url,
      width: resource.width,
      height: resource.height,
      format: resource.format,
      resource_type: resource.resource_type,
      folder: resource.folder,
    };

    return NextResponse.json({ product });
  } catch (error: any) {
    console.error("Cloudinary Single API Error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}
