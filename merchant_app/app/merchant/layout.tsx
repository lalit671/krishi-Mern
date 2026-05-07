"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, Package, ClipboardList, LogOut,
  TrendingUp, Leaf, Menu, X,
} from "lucide-react";

const NAV = [
  { href: "/merchant/dashboard", label: "Dashboard",  icon: LayoutDashboard },
  { href: "/merchant/products",  label: "Products",   icon: Package },
  { href: "/merchant/orders",    label: "Orders",     icon: ClipboardList },
];

function getMerchantName(): string {
  if (typeof window === "undefined") return "Merchant";
  try {
    const u = localStorage.getItem("krishi_user");
    return u ? JSON.parse(u).name : "Merchant";
  } catch { return "Merchant"; }
}

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  const pathname  = usePathname();
  const router    = useRouter();
  const [name, setName]       = useState("Merchant");
  const [sideOpen, setSideOpen] = useState(false);

  const FARMER_APP_URL = process.env.NEXT_PUBLIC_FARMER_PORTAL_URL || 'http://localhost:3001';

  useEffect(() => {
    // Validate session client-side based on user context
    const user  = localStorage.getItem("krishi_user");
    if (!user) {
      window.location.href = `${FARMER_APP_URL}/login`;
      return;
    }
    try {
      const parsed = JSON.parse(user);
      if (parsed.role !== "merchant") {
        window.location.href = `${FARMER_APP_URL}/unauthorized`;
        return;
      }
      setName(parsed.name || "Merchant");
    } catch {
      window.location.href = `${FARMER_APP_URL}/login`;
    }
  }, [FARMER_APP_URL]);

  const handleLogout = () => {
    const FARMER_APP_URL = process.env.NEXT_PUBLIC_FARMER_PORTAL_URL || 'http://localhost:3001';
    localStorage.removeItem("krishi_user");
    fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/logout`, {
      method: "POST", credentials: "include",
    }).finally(() => { window.location.href = `${FARMER_APP_URL}/login`; });
  };

  const Sidebar = () => (
    <aside className="flex flex-col h-full bg-[#0a1020] border-r border-[#1e2a3a] w-64 shrink-0">
      {/* Brand */}
      <div className="p-6 border-b border-[#1e2a3a]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0566d9] to-[#4edea3] flex items-center justify-center">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">KRISHI 2.0</p>
            <p className="text-[#4edea3] text-[10px] font-mono uppercase tracking-widest">Merchant</p>
          </div>
        </div>
      </div>

      {/* User */}
      <div className="px-6 py-4 border-b border-[#1e2a3a]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#0566d9]/20 border border-[#0566d9]/40 flex items-center justify-center text-[#4edea3] font-bold text-sm">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-bold truncate">{name}</p>
            <p className="text-zinc-500 text-[10px]">Verified Merchant</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setSideOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                active
                  ? "bg-[#0566d9]/15 text-[#4edea3] border border-[#0566d9]/30"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-[#1e2a3a]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#060d1a] text-white flex">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sideOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSideOpen(false)} />
          <div className="relative z-10 h-full">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[#1e2a3a] bg-[#0a1020]">
          <button onClick={() => setSideOpen(true)} className="text-zinc-400 hover:text-white">
            <Menu className="w-5 h-5" />
          </button>
          <p className="text-white font-bold text-sm">KRISHI Merchant</p>
          <div className="w-5" />
        </div>

        <main className="flex-1 p-6 md:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
