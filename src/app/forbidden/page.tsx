import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { ForbiddenView } from "@/components/ForbiddenView";

export const metadata: Metadata = {
  title: "403 Akses Ditolak",
};

export default async function ForbiddenPage() {
  const user = await getSessionUser();
  return (
    <ForbiddenView
      requiredRole="Pengelola Wisata atau Administrator"
      currentRole={user ? ROLE_LABELS[user.role] : undefined}
    />
  );
}
