import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tahu Walik (@tahuwaliku) — Pre-Order Street Food Snacks",
  description:
    "Pre-Order Tahu Walik renyah isi bakso padat bersama Basreng dan Otak-otak. Tersedia rasa Bojot, Balado, BBQ, dan Jagung Bakar. Pengambilan khusus hari Kamis di Telkom University Jakarta - Kampus Minangkabau (C).",
  icons: {
    icon: "/maskot.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#9E340E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FDF6E7] text-[#421506] selection:bg-[#FFE38E] selection:text-[#421506]">
        {children}
      </body>
    </html>
  );
}
