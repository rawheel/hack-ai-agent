import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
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
  title: "Hack an Agent Sandbox",
  description:
    "A workshop sandbox of intentionally vulnerable AI agents. For education only.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">
        <div className="w-full bg-red-600 text-white text-center text-sm font-semibold px-4 py-2">
          ⚠️ Intentionally vulnerable — for education only.
        </div>
        <header className="border-b border-zinc-200 bg-white">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-bold text-lg tracking-tight">
              Hack an Agent <span className="text-zinc-400">Sandbox</span>
            </Link>
            <nav className="flex gap-4 text-sm text-zinc-600">
              <Link href="/lab/injection" className="hover:text-zinc-900">
                Injection
              </Link>
              <Link href="/lab/tools" className="hover:text-zinc-900">
                Tools
              </Link>
              <Link href="/lab/cost" className="hover:text-zinc-900">
                Cost
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="max-w-5xl mx-auto px-6 py-4 text-xs text-zinc-500">
            Workshop sandbox · No real emails sent, no files read, no money
            spent. All side effects are simulated.
          </div>
        </footer>
      </body>
    </html>
  );
}
