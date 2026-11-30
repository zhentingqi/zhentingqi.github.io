import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { GoeistSerifRegular } from "goeist/font/serif/regular";
import "./globals.css";
import { getConfig } from "@/lib/config";
import ThemeProvider from "@/components/ThemeProvider";
import TabNav from "@/components/TabNav";
import RouteFade from "@/components/RouteFade";

// One set of faces for the whole site, by role (see docs/blog-design.md):
// titles in Newsreader, running text in Goeist Serif, small UI text in Instrument Sans.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const config = getConfig();
  return {
    title: {
      default: config.site.title,
      template: `%s | ${config.site.title}`,
    },
    description: config.site.description,
    keywords: [config.author.name, "PhD", "Research", config.author.institution],
    authors: [{ name: config.author.name }],
    icons: { icon: config.site.favicon },
    openGraph: {
      type: "website",
      locale: "en_US",
      title: config.site.title,
      description: config.site.description,
      siteName: config.author.name,
    },
  };
}

const TAB_BOOTSTRAP =
  "(function(){var h=location.hash.slice(1);document.documentElement.dataset.tab=location.pathname==='/'&&(h==='publications'||h==='blogs')?h:'about'})()";

// The root layout sets up the document, fonts and theme, and owns the one top bar that stays
// pinned above every page. What sits under the bar comes from the route layouts:
// `(site)/layout.tsx` for the home page, `blogs/layout.tsx` for blog posts.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const config = getConfig();
  return (
    <html lang="en" className={`${GoeistSerifRegular.variable} ${newsreader.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        {/* Pick the home page's view from the URL before anything is painted. */}
        <script dangerouslySetInnerHTML={{ __html: TAB_BOOTSTRAP }} />
      </head>
      <body className="min-h-screen">
        <ThemeProvider>
          <div id="top" className="h-1 bg-crimson" />
          <TabNav items={config.navigation} />
          <RouteFade>{children}</RouteFade>
        </ThemeProvider>
      </body>
    </html>
  );
}
