import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const category = (formData.get("category") as string) || "sarees";
    const requestedFolder = (formData.get("folder") as string) || `ecommerce/${category.toLowerCase().replace(/\s+/g, '-')}`;

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Cloudinary with automatic WebP/AVIF format conversion, dimension limiting, and quality auto-compression
    const uploadResult: any = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: requestedFolder,
          // Convert base resource to WebP for modern performance
          format: "webp",
          // Compress size perceptually without losing visual details
          transformation: [
            { width: 1600, height: 2400, crop: "limit" },
            { quality: "auto:good", fetch_format: "auto" }
          ],
          // Generate eager formats in both AVIF and WebP so Cloudinary stores both for ultra-fast CDN edge delivery
          eager: [
            { format: "avif", quality: "auto:good", width: 1600, height: 2400, crop: "limit" },
            { format: "webp", quality: "auto:good", width: 1600, height: 2400, crop: "limit" }
          ],
          eager_async: true,
          resource_type: "image"
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      uploadStream.end(buffer);
    });

    // Construct the ultimate high-speed delivery URL with automatic format (AVIF/WebP) and automatic quality negotiation
    const optimizedUrl = uploadResult.secure_url.includes("/upload/")
      ? uploadResult.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1200/")
      : uploadResult.secure_url;

    return NextResponse.json({
      success: true,
      url: optimizedUrl,
      rawUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      format: uploadResult.format,
      width: uploadResult.width,
      height: uploadResult.height,
      bytes: uploadResult.bytes,
      message: "Image successfully converted to WebP/AVIF and compressed for ultra-fast loading"
    });
  } catch (err: any) {
    console.error("Cloudinary upload & conversion error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to process and upload image to Cloudinary" },
      { status: 500 }
    );
  }
}
