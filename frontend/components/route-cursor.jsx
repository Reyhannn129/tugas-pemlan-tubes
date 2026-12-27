"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const routeMeta = [
  { match: ["/login", "/register"], label: "Akun", tone: "auth" },
  { match: ["/manage"], label: "Kelola", tone: "manage" },
  { match: ["/applications", "/profile", "/notifications"], label: "Ruang saya", tone: "account" },
  { match: ["/events/", "/recruitments/"], label: "Detail", tone: "detail" },
];

function getRouteMeta(pathname) {
  return routeMeta.find((route) => route.match.some((path) => pathname === path || pathname.startsWith(path))) || { label: "Jelajah", tone: "home" };
}

export function RouteCursor() {
  return null;
}
