import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Nav } from "@/components/Nav";
import { FlashBanner } from "@/components/FlashBanner";
import { currentUser } from "@/lib/auth";
import { readFlash } from "@/lib/session";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-body" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: "Azaboys Alumni", template: "%s · Azaboys Alumni" },
  description: "Azaboys Alumni 1998–2001 membership directory and records.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const flash = await readFlash();

  return (
    <html lang="en">
      <body className={`${manrope.variable} ${fraunces.variable}`}>
        <Nav user={user} />
        <main className="container-main">
          {flash ? <FlashBanner tone={flash.tone} message={flash.message} /> : null}
          {children}
        </main>
        <footer className="container-main">Azaboys Alumni 1998–2001 · Member details are for authorised users only.</footer>
      </body>
    </html>
  );
}
