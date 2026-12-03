import { DM_Sans } from "next/font/google";
import { themeBootScript } from "../model/theme";
import styles from "./admin-theme-root.module.scss";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

/**
 * Root of every admin screen: light/dark colors and DM Sans (spec 009). The script, with
 * the CSP nonce, applies the saved theme before the first paint; it changes `data-theme`
 * before React hydrates, hence suppressHydrationWarning.
 */
export function AdminThemeRoot({ nonce, children }: { nonce?: string; children: React.ReactNode }) {
  return (
    <div className={`${styles.root} ${dmSans.variable}`} data-admin="" suppressHydrationWarning>
      {/* eslint-disable-next-line react/no-danger -- fixed string from model/theme.ts, no user data */}
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      {children}
    </div>
  );
}
