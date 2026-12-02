import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { deleteNewsletterSubscriber } from "@/lib/newsletter/newsletter-service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("/admin/subscribers");
    const { id } = await params;

    const success = await deleteNewsletterSubscriber(id);
    if (!success) {
      return NextResponse.json({ error: "Failed to delete subscriber" }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Subscriber removed successfully" });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Unauthorized or failed" }, { status: 500 });
  }
}
