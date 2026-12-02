import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { USER_ROLES } from "@/lib/auth/roles";
import { getCheckoutPreview } from "@/lib/checkout/checkout-service";

export async function POST(request: Request) {
  try {
    const session = await auth();
    const body = await request.json();
    const isAdminSession = session?.user?.role === USER_ROLES.ADMIN;

    const preview = await getCheckoutPreview({
      items: body.items || [],
      shippingDistrict: body.shippingDistrict,
      couponCode: body.couponCode,
      userId: isAdminSession ? null : session?.user?.id,
      customerEmail:
        body.customerEmail || (isAdminSession ? null : session?.user?.email),
    });

    return NextResponse.json(preview);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to calculate checkout preview";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
