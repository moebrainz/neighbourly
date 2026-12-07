import { getNeighbourhoods } from "@/lib/neighbourhoods";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getNeighbourhoods();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error loading neighbourhoods:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load neighbourhoods." },
      { status: 500 },
    );
  }
}
