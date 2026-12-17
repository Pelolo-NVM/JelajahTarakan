import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const VALID_ROLES: Role[] = ["USER", "MANAGER", "ADMIN"];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const body = await request.json();
    const nextRole = typeof body.role === "string" ? body.role.toUpperCase() : "";

    if (!VALID_ROLES.includes(nextRole as Role)) {
      return NextResponse.json(
        { error: "Peran tidak valid. Pilih USER, MANAGER, atau ADMIN." },
        { status: 400 }
      );
    }

    if (id === auth.user.userId && nextRole !== "ADMIN") {
      return NextResponse.json(
        { error: "Administrator tidak dapat menurunkan peran akunnya sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: nextRole as Role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
