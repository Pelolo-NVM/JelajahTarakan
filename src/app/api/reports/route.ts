import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { buildDestinationReports } from "@/lib/reports";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const destinationId =
      request.nextUrl.searchParams.get("destinationId") || undefined;
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");

    const report = await buildDestinationReports(prisma, {
      managerId: auth.user.role === "MANAGER" ? auth.user.userId : undefined,
      destinationId,
      from,
      to,
    });

    return NextResponse.json(report);
  } catch (error) {
    return handleApiError(error);
  }
}
