import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import "./studio-edition.css";
import "./field-notes.css";
import "./themes.css";
import "./carbon.css";
import { Atmosphere } from "@/components/atmosphere";
import { PortfolioTools } from "@/components/portfolio-tools";
import { Cursor } from "@/components/cursor";
import { GraphicsProvider } from "@/components/graphics";
import { Preloader } from "@/components/preloader";
import { SmoothScroll } from "@/components/smooth-scroll";
import { personal } from "@/lib/portfolio";
import { publicSiteUrl } from "@/lib/site";
import { themeBootstrap, themeColors } from "@/lib/theme";

const description =
  "Explore the portfolio of Parth Panchal, a full-stack developer based in Ahmedabad, India, working on web applications, healthcare software, and creative production platforms.";

export const metadata: Metadata = {
  title: {
    default: "Parth Panchal | Full-Stack Developer & Product Owner",
    template: "%s | Parth Panchal",
  },
  description,
  metadataBase: new URL(
    publicSiteUrl ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
  ),
  robots: { index: Boolean(publicSiteUrl), follow: Boolean(publicSiteUrl) },
  openGraph: {
    type: "website",
    title: "Parth Panchal · Beyond the Code",
    description,
    siteName: personal.name,
    locale: "en_IN",
    url: publicSiteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Parth Panchal · Beyond the Code",
    description,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme="dark"
      data-theme-preference="dark"
      suppressHydrationWarning
    >
      <head>
        <meta name="theme-color" content={themeColors.dark} suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <GraphicsProvider>
          <SmoothScroll />
          <Preloader />
          <Atmosphere />
          <PortfolioTools>{children}</PortfolioTools>
          <Cursor />
        </GraphicsProvider>
      </body>
    </html>
  );
}
