import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import ConditionalNavbar from "@/components/ConditionalNavbar";
import ConditionalFooter from "@/components/ConditionalFooter";

// Self-hosted fonts via next/font/local to prevent Next.js 16 Turbopack Google Fonts fetch flakes
const inter = localFont({
  src: "./fonts/inter-200-700.woff2",
  weight: "200 700",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans-300-800.woff2",
  weight: "300 800",
  style: "normal",
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

// Redirect font-poppins classes globally to Plus Jakarta Sans
const poppins = localFont({
  src: "./fonts/plus-jakarta-sans-300-800.woff2",
  weight: "300 800",
  style: "normal",
  variable: "--font-poppins",
  display: "swap",
});

const boldonse = localFont({
  src: "./fonts/boldonse-400.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-boldonse",
  display: "swap",
});

const italianno = localFont({
  src: "./fonts/italianno-400.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-italianno",
  display: "swap",
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "8K IoT Solutions",
    template: "%s - 8K IoT Solutions",
  },
  description: "Advanced IoT hardware integration and web solutions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${plusJakartaSans.variable} ${poppins.variable} ${boldonse.variable} ${italianno.variable} font-sans flex flex-col min-h-screen bg-brand-50 text-gray-900 antialiased`}>
        <SmoothScroll>
          <ConditionalNavbar>
            <Navbar />
          </ConditionalNavbar>
          <main className="flex-grow w-full">
            {children}
          </main>
          <ConditionalFooter>
            <Footer />
          </ConditionalFooter>
        </SmoothScroll>
      </body>
    </html>
  );
}