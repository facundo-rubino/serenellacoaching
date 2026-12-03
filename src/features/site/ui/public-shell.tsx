import type { ReactNode } from "react";
import { getContactInfo, getNavigation, getSiteInfo } from "@/features/content";
import { BackToTop } from "./back-to-top";
import { Footer } from "./footer";
import { Header } from "./header";

/** Header, footer and skip link around every public page (not the admin). */
export async function PublicShell({ children }: { children: ReactNode }) {
  const [contactInfo, navigation, site] = await Promise.all([
    getContactInfo(),
    getNavigation(),
    getSiteInfo(),
  ]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Saltar al contenido principal
      </a>
      <Header contactInfo={contactInfo} navigation={navigation} site={site} />
      {children}
      <Footer contactInfo={contactInfo} navigation={navigation} site={site} />
      <BackToTop />
    </>
  );
}
