import Script from "next/script";

const GA_ID = /^G-[A-Z0-9]+$/;

type AnalyticsProps = {
  id?: string;
  /** CSP nonce from src/proxy.ts; without it the browser blocks these scripts. */
  nonce?: string;
};

/** Google Analytics, only when the configured id has the expected shape. */
export function Analytics({ id, nonce }: AnalyticsProps) {
  if (!id || !GA_ID.test(id)) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
        nonce={nonce}
      />
      <Script id="google-analytics" strategy="afterInteractive" nonce={nonce}>
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', ${JSON.stringify(id)});
        `}
      </Script>
    </>
  );
}
