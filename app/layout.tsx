import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://linear-release-notes-ai.com"
  ),
  title: {
    default: "Linear Release Notes AI",
    template: "%s | Linear Release Notes AI",
  },
  description:
    "Turn completed Linear issues into polished release notes grouped by feature area in one click.",
  applicationName: "Linear Release Notes AI",
  keywords: [
    "Linear release notes",
    "AI changelog generator",
    "sprint changelog",
    "product release notes",
    "dev tools",
  ],
  openGraph: {
    title: "Linear Release Notes AI",
    description:
      "From sprint to polished changelog in one click. Connect Linear, pick a sprint or date range, and publish release notes people can read.",
    type: "website",
    siteName: "Linear Release Notes AI",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Linear Release Notes AI",
    description:
      "Auto-generate polished release notes from completed Linear issues.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0d1117] text-slate-100">
        {children}
      </body>
    </html>
  );
}
