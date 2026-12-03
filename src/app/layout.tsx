import type { Metadata } from "next";
import { Open_Sans, Poppins, Roboto } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Analytics, getAnalyticsId, getSiteMetadata } from "@/features/site";
import "@/styles/globals.scss";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-open-sans",
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export function generateMetadata(): Promise<Metadata> {
  return getSiteMetadata();
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Set by src/proxy.ts. Reading headers also makes every page render per request,
  // which a per-request nonce requires; the data itself stays cached (shared/lib/cache.ts).
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const analyticsId = await getAnalyticsId();

  return (
    <html lang="es">
      <body className={`${openSans.variable} ${roboto.variable} ${poppins.variable}`}>
        <Analytics id={analyticsId} nonce={nonce} />
        {children}
      </body>
    </html>
  );
}
