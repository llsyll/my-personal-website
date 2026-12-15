import type { Metadata } from "next";
import localFont from "next/font/local";
import Header from "@/components/Header";
import HackerText from "@/components/HackerText";
import "./globals.css";
import "./studio.css";

const sohne = localFont({
  src: [
    {
      path: '../fonts/Sohne-Buch.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../fonts/Sohne-Kraftig.woff2',
      weight: '500',
      style: 'normal',
    },
  ],
  variable: '--font-sohne',
});

export const metadata: Metadata = {
  title: "Xu Ke — Creative Director | Pixel Wave",
  description: "Xu Ke, Beijing-based creative director and digital designer. Selected work in 3D, branding and interactive design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={sohne.variable} suppressHydrationWarning>
      <head><style>{'@media screen { ::highlight(pending-text) { color: transparent } }'}</style></head>
      <body>
        <Header />
        <main>{children}</main>
        <footer className="frame site-footer">
          <a href="mailto:llsyll@gmail.com">llsyll@gmail.com ↗</a>
          <a href="https://www.behance.net/llsyll">Behance ↗</a>
          <a href="#top">Back to top ↑</a>
        </footer>
        <HackerText />
      </body>
    </html>
  );
}
