import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isStaff } from "@/lib/admin-auth";
import { blobConfigured, keys } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Issues short-lived client-upload tokens so a multi-hundred-megabyte LiDAR scan
 * can go straight from the iPad to Blob storage, bypassing the 4.5 MB function limit.
 */
export async function POST(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!blobConfigured()) return NextResponse.json({ error: "Blob storage is not connected to this project yet." }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(`${keys.modelFolder()}/`)) throw new Error("Unexpected upload path.");
        return {
          allowedContentTypes: ["model/gltf-binary", "model/gltf+json", "application/octet-stream", "model/vnd.usdz+zip", "application/zip"],
          maximumSizeInBytes: 2 * 1024 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // The client records the model in /api/config once the upload finishes.
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function GET() {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json({ folder: keys.modelFolder(), configured: blobConfigured() });
}
