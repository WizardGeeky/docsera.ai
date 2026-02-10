import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://docsera-ai.vercel.app/"),

  title: {
    default: "AI Document Intelligence Platform | Extract Data from PDFs, Images & Docs",
    template: "%s | AI Document Intelligence"
  },

  description:
    "All-in-one AI platform to extract, analyze and chat with PDFs, images, documents, payslips, invoices and IDs using advanced AI.",

  keywords: [
    "AI document processing",
    "AI PDF extraction",
    "OCR AI platform",
    "document intelligence",
    "AI chatbot for documents",
    "payslip extraction AI",
    "invoice processing AI"
  ],

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  },

  openGraph: {
    title: "AI Document Intelligence Platform",
    description:
      "Extract insights from PDFs, images & documents. Chat with your files using AI.",
    url: "https://docsera-ai.vercel.app/",
    siteName: "docsera-ai",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "AI Document Intelligence Platform"
      }
    ],
    locale: "en_US",
    type: "website"
  },

  twitter: {
    card: "summary_large_image",
    title: "AI Document Intelligence Platform",
    description:
      "Extract & chat with PDFs, images, documents using AI.",
    images: ["/og-image.png"]
  },

  alternates: {
    canonical: "https://docsera-ai.vercel.app/"
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
