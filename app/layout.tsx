import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

// 1. Initialize Geist Sans (Main UI font)
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// 2. Initialize Geist Mono (Code/JSON font)
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 3. Set up professional Metadata for Architect
export const metadata: Metadata = {
  title: "Architect | Pro JSON Visualizer & Editor",
  description: "Advanced real-time JSON visualization, two-way synced editing, and TypeScript code generation.",
  keywords: ["JSON", "Visualizer", "React Flow", "Monaco Editor", "Code Generation", "Developer Tools"],
  authors: [{ name: "Your Name" }],
  viewport: "width=device-width, initial-scale=1",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      // { url: "/favicon.ico", sizes: "any" },
    ],}
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // 4. Inject variables into the HTML class list
      className={cn(
        "h-full antialiased",
        geistSans.className,
        geistMono.className
      )}
    >
      <body className={cn(
        "min-h-full flex flex-col",
        "bg-slate-950 text-slate-200", // Default dark mode background
        "font-sans" // Uses Geist Sans via Tailwind config
      )}>
        {children}
      </body>
    </html>
  );
}