import type { Metadata } from "next";
import "./globals.css";
import Navigation from "@/components/Navigation";

export const metadata: Metadata = {
  title: "Demo App - Azure DevOps Playwright",
  description: "Sample Next.js app for Playwright testing with Azure DevOps integration",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <Navigation />
        <main className="container mx-auto px-4 py-8 max-w-4xl">{children}</main>
        <footer className="border-t bg-white mt-16 py-6 text-center text-gray-500 text-sm">
          <p>Demo App &mdash; Azure DevOps Playwright Reporter Showcase</p>
        </footer>
      </body>
    </html>
  );
}
