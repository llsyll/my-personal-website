import type { Metadata } from "next";
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/latin-400.css';
import Header from "@/components/Header";
import HackerText from "@/components/HackerText";
import "./globals.css";
import "./studio.css";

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
    <html lang="zh-CN" suppressHydrationWarning>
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
