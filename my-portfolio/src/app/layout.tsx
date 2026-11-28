import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "../components/Navbar";
import SmoothScrollProvider from "../components/SmoothScrollProvider";

const poppins = localFont({
  src: [
    { path: "./fonts/poppins-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const googleSansFlex = localFont({
  src: "./fonts/google-sans-flex-1-1000.woff2",
  weight: "1 1000",
  style: "normal",
  variable: "--font-google-sans-flex",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://12valor.vercel.app"),
  title: {
    default: "AG Diaz Evangelista — Full-Stack Developer & Designer",
    template: "%s | AG.Portfolio",
  },
  description:
    "Personal portfolio and selected works of AG Diaz Evangelista: full-stack web applications, interface experiments, video editing, and graphic design.",
  keywords: [
    "AG Diaz Evangelista",
    "12valor",
    "Full-Stack Developer",
    "Web Developer",
    "Next.js",
    "React",
    "Video Editor",
    "Graphic Designer",
    "Portfolio",
  ],
  authors: [{ name: "AG Diaz Evangelista", url: "https://12valor.vercel.app" }],
  creator: "AG Diaz Evangelista",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://12valor.vercel.app",
    title: "AG Diaz Evangelista — Full-Stack Developer & Designer",
    description:
      "Full-stack products, interface experiments, video editing, and practical systems.",
    siteName: "AG.Portfolio",
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: "AG Diaz Evangelista Portfolio Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AG Diaz Evangelista — Full-Stack Developer & Designer",
    description:
      "Full-stack products, interface experiments, video editing, and practical systems.",
    images: ["/api/og"],
  },
  icons: {
    icon: [
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "AG Diaz Evangelista",
  url: "https://12valor.vercel.app",
  sameAs: [
    "https://github.com/12valor",
    "https://www.facebook.com/ag.evangelistaii",
  ],
  jobTitle: "Full-Stack Developer & Designer",
  knowsAbout: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "PostgreSQL",
    "Supabase",
    "Video Editing",
    "UI/UX Design",
  ],
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  return (
    <html lang="en" className="no-scrollbar" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const key = "portfolio-theme";
                const saved = localStorage.getItem(key);
                const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                const shouldUseDark = saved ? saved === "dark" : prefersDark;
                document.documentElement.classList.toggle("dark", shouldUseDark);
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className={`${googleSansFlex.className} ${googleSansFlex.variable} ${poppins.variable} antialiased bg-background text-foreground`}>
        <SmoothScrollProvider>
          <Navbar />
          {children}
          {modal}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
