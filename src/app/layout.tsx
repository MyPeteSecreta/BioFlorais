import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import GlobalCartButton from "@/components/cart/GlobalCartButton";
import CartAddedToast from "@/components/cart/CartAddedToast";
import SiteFooter from "@/components/layout/SiteFooter";
import MobileLineBar from "@/components/layout/MobileLineBar";
import UgcFloatingButton from "@/components/ugc/UgcFloatingButton";
import HideOnB2B from "@/components/layout/HideOnB2B";
import CampaignStrip from "@/components/campaign/CampaignStrip";
import WebAnalytics from "@/components/analytics/WebAnalytics";
import { OG_IMAGES, OG_IMAGE_SIZE } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/seo/site-url";
import { jsonLdString, organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import OppRefCapture from "@/components/consent/OppRefCapture";
import AttributionCapture from "@/components/consent/AttributionCapture";
import CreatorLinkCatcher from "@/components/partners/CreatorLinkCatcher";
import AnalyticsEvents from "@/components/analytics/AnalyticsEvents";
import CookieBanner from "@/components/consent/CookieBanner";
import GoogleTag from "@/components/measurement/GoogleTag";
import MetaPixel from "@/components/measurement/MetaPixel";
import FunnelCounter from "@/components/measurement/FunnelCounter";
import { funnelCountingOn } from "@/lib/funnel-count";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Bio Florais | Equilíbrio para viver melhor",
  description:
    "Bio Florais. Flores frescas brasileiras, fórmulas sem álcool e cuidado para diferentes momentos da vida.",
  openGraph: {
    type: "website",
    siteName: "Bio Florais",
    locale: "pt_BR",
    images: [{ url: OG_IMAGES.home, width: OG_IMAGE_SIZE.width, height: OG_IMAGE_SIZE.height, alt: "Bio Florais" }],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGES.home] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        {/* Organization + WebSite (schema.org) em todas as páginas; sameAs só com os perfis publicados no rodapé. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(organizationJsonLd(getSiteUrl())) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd(getSiteUrl())) }} />
        {/* Aviso de cookies (Aceitar/Recusar + Configurar): no celular, no fluxo do topo da página; não cobre nada (14/11). */}
        <CookieBanner />
        <CartProvider>
          {/* Esquenta Black / Black Friday: só no B2C e só dentro das datas (src/lib/campaign/esquenta-black.ts). */}
          <CampaignStrip />
          {children}
          <HideOnB2B>
            <GlobalCartButton />
            <CartAddedToast />
          </HideOnB2B>
          <SiteFooter />
          <HideOnB2B hideOnProductMobile>
            <UgcFloatingButton />
            <MobileLineBar />
          </HideOnB2B>
        </CartProvider>
        <WebAnalytics />
        {/* Captura do oppref (ChatGPT Ads) só com aceite de marketing (o aviso de cookies fica no topo do body). */}
        <OppRefCapture />
        {/* Origem da venda (utm_* e domínio do referrer, first-touch, 30 dias): dado de atribuição sem dado pessoal. */}
        <AttributionCapture />
        {/* Link da criadora (?cupom=CODIGO): guarda o código para o checkout aplicar sozinho pela validação de sempre. */}
        <CreatorLinkCatcher />
        {/* Eventos do Vercel Analytics (chegada, ver_produto, sacola, checkout) com origem e campanha; sem dado pessoal. */}
        <AnalyticsEvents />
        {/* Google tag (Consent Mode v2, padrão negado) e pixel da Meta (só com aceite de marketing). IDs em variáveis de ambiente; sem ID, nada carrega. */}
        <GoogleTag />
        <MetaPixel />
        {/* Contagem interna anônima do funil (TEC-3032): só com a chave CONTAGEM_FUNIL=1; sem ela nada é enviado. */}
        <FunnelCounter enabled={funnelCountingOn()} />
      </body>
    </html>
  );
}



