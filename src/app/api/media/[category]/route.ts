import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

// Configure Cloudinary using environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Map URL categories to exact Cloudinary folder names
const folderMap: Record<string, string> = {
  sarees: "Sarees",
  suits: "suits",
  kurtis: "kurtis",
  lehenga: "Lehenga",
  reels: "Reels",
  dupattas: "Dupattas",
  fulkaris: "Fulkaris",
  sherwani: "Sherwani",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  try {
    const { category } = await params;
    const folderName = folderMap[category.toLowerCase()];

    if (!folderName) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    // Get cursor for pagination if provided
    const url = new URL(request.url);
    const nextCursor = url.searchParams.get("cursor");

    // We can search across images and videos in the folder.
    // Cloudinary Search API allows fetching both types by just specifying the folder.
    let searchQuery = cloudinary.search
      .expression(`folder:${folderName}`)
      .sort_by("created_at", "desc")
      .max_results(30);

    if (nextCursor) {
      searchQuery = searchQuery.next_cursor(nextCursor);
    }

    const result = await searchQuery.execute();

    // Map resources to only return safe, necessary fields for the frontend
    const media = result.resources.map((resource: any) => {
      const isVideo = resource.resource_type === "video";
      
      return {
        id: resource.asset_id,
        public_id: resource.public_id,
        secure_url: resource.secure_url,
        width: resource.width,
        height: resource.height,
        format: resource.format,
        resource_type: resource.resource_type,
        ...(isVideo && { duration: resource.duration }),
      };
    });

    return NextResponse.json({
      media,
      next_cursor: result.next_cursor,
      total_count: result.total_count,
    });

  } catch (error: any) {
    console.error("Cloudinary API Error:", error);
    return NextResponse.json({ error: "Failed to fetch media from Cloudinary" }, { status: 500 });
  }
}
