import connectToDatabase from "@/lib/mongodb";
import { validateReview } from "@/lib/reviewValidation";
import Review from "@/models/Review";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON." },
      { status: 400 },
    );
  }

  const result = validateReview(body);
  if (!result.ok) {
    return NextResponse.json(
      { success: false, error: result.errors.join(" "), errors: result.errors },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const newReview = await Review.create(result.data);
    return NextResponse.json(
      { success: true, data: { id: newReview._id } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save review. Please try again." },
      { status: 500 },
    );
  }
}
