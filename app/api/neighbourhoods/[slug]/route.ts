import { getNeighbourhood } from "@/lib/neighbourhoods";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } },
) {
  try {
    const data = await getNeighbourhood(params.slug);
    if (!data) {
      return NextResponse.json(
        { success: false, error: "Neighbourhood not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error loading neighbourhood:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load neighbourhood." },
      { status: 500 },
    );
  }
}
