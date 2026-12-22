import "./globals.css";
import Link from "next/link";
import { LayoutDashboard, Blocks, Library } from "lucide-react";

export const metadata = { title: "Discord Server Architect · Mitos Megathrusht" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id"><body className="md:flex min-h-screen">
      <aside className="md:w-60 shrink-0 bg-panel p-4">
        <img src="/logo.png" alt="Mitos Megathrusht" className="w-40 mb-4" />
        <nav className="flex md:flex-col gap-1">
          <Link className="flex gap-2 p-2 rounded-lg hover:bg-ocean" href="/"><LayoutDashboard size={20}/>Dashboard</Link>
          <Link className="flex gap-2 p-2 rounded-lg hover:bg-ocean" href="/builder"><Blocks size={20}/>Visual Builder</Link>
          <Link className="flex gap-2 p-2 rounded-lg hover:bg-ocean" href="/templates"><Library size={20}/>Template</Link>
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-4 md:p-6">{children}</main>
    </body></html>
  );
}
