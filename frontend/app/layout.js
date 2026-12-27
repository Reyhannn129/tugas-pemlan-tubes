import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { RouteCursor } from "@/components/route-cursor";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Ruang UKM | Event dan Open Recruitment",
  description: "Satu ruang untuk event kampus dan open recruitment UKM.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-theme="dark">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <RouteCursor />
        {children}
        <Toaster position="bottom-right" richColors theme="dark" />
      </body>
    </html>
  );
}
