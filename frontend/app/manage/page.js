"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ManagementPanel } from "@/components/management-panel";
import { PortalShell } from "@/components/portal-shell";
import { useSession } from "@/components/session-provider";

export default function ManagePage() {
  const router = useRouter();
  const { user, token } = useSession();
  useEffect(() => {
    if (token && user && user.role !== "admin" && user.role !== "ukm_admin") router.replace("/ssr");
    if (!token) router.replace("/login");
  }, [token, user, router]);
  if (!token || !user || !["admin", "ukm_admin"].includes(user.role)) return null;
  return <PortalShell mode="csr"><main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10"><ManagementPanel /></main></PortalShell>;
}
