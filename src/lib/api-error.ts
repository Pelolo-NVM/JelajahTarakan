import { NextResponse } from "next/server";
import { DomainError } from "./reservation-rules";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    { error: "Terjadi kesalahan internal pada server." },
    { status: 500 }
  );
}
