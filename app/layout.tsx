import type { Metadata, Viewport } from "next";
import { Newsreader, Outfit } from "next/font/google";
import { FieldBackdrop } from "@/components/FieldBackdrop";
import { UnsavedChangesProvider } from "@/components/UnsavedChanges";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#57986a",
};

export const metadata: Metadata = {
  title: "Family NFL Poll",
  description: "Weekly confidence-pool picks for the family NFL poll.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col">
        <FieldBackdrop />
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          <UnsavedChangesProvider>{children}</UnsavedChangesProvider>
        </div>
      </body>
    </html>
  );
}
