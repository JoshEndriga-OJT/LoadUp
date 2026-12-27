import type { Metadata } from "next";
import Link from "next/link";
import { Zap } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LoadUp", template: "%s | LoadUp" },
  description: "Demo game top-up store. No real payments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <p className="bg-amber-300 px-4 py-1.5 text-center text-xs font-semibold text-slate-950">
          Demo only: nothing is charged or delivered. Don&apos;t enter real details.
        </p>
        <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-1.5 text-xl font-black tracking-tight">
            <Zap className="size-5 fill-lime-300 text-lime-300" aria-hidden /> LoadUp
          </Link>
          <Link href="/track" className="text-sm text-slate-300 hover:text-white">Track order</Link>
        </header>
        <main className="mx-auto max-w-3xl px-4 pb-16">{children}</main>
      </body>
    </html>
  );
}
