"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, Package, ClipboardList, AlertTriangle,
  CheckCircle2, Loader2, ArrowRight, ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const STATUS_COLOR: Record<string, string> = {
  ordered:          "text-blue-400   bg-blue-500/10   border-blue-500/30",
  processing:       "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  shipped:          "text-purple-400 bg-purple-500/10 border-purple-500/30",
  out_for_delivery: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  delivered:        "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
};

interface Stats {
  totalOrders: number; pendingOrders: number; processingOrders: number;
  shippedOrders: number; deliveredOrders: number; totalRevenue: number;
  totalProducts: number; lowStockCount: number;
  lowStockItems: any[]; recentOrders: any[];




}

export default function MerchantDashboard() {
  const [stats, setStats]     = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    apiFetch<Stats>(`${BASE}/api/marketplace/merchant/dashboard`)
      .then(setStats)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-10 h-10 text-[#0566d9] animate-spin" />
    </div>
  );

  if (error) return (
    <div className="p-6 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400">
      {error}
    </div>
  );

  const kpis = [
    { label: "Total Revenue",  value: `₹${(stats!.totalRevenue).toLocaleString("en-IN")}`, icon: TrendingUp, color: "text-[#4edea3]", bg: "bg-[#10b981]/10 border-[#10b981]/20" },
    { label: "Orders Received",   value: stats!.totalOrders,   icon: ClipboardList, color: "text-blue-400",   bg: "bg-blue-500/10 border-blue-500/20" },
    { label: "Orders Delivered", value: stats!.deliveredOrders, icon: Package,       color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
    { label: "Products Listed",      value: stats!.totalProducts, icon: AlertTriangle, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-400 mt-1 text-sm">Your merchant overview at a glance</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className={`p-5 rounded-2xl border ${k.bg} flex flex-col gap-3`}
          >
            <k.icon className={`w-5 h-5 ${k.color}`} />
            <div>
              <p className="text-2xl font-black text-white">{k.value}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{k.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Order status breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Pending",    count: stats!.pendingOrders,    color: "text-blue-400", desc: "New orders" },
          { label: "Processing", count: stats!.processingOrders, color: "text-yellow-400", desc: "Being prepared" },
          { label: "Shipped",    count: stats!.shippedOrders,    color: "text-purple-400", desc: "In transit" },
          { label: "Delivered",  count: stats!.deliveredOrders,  color: "text-emerald-400", desc: "Completed" },
        ].map(s => (
          <div key={s.label} className="bg-[#0d1525] border border-[#1e2a3a] rounded-xl p-4 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.count}</p>
            <p className="text-xs text-zinc-500 mt-1">{s.label}</p>
            <p className="text-[10px] text-zinc-600 mt-0.5">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e2a3a]">
            <h2 className="font-bold text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#4edea3]" /> Recent Orders
            </h2>
            <Link href="/merchant/orders" className="text-xs text-[#4edea3] hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-[#1e2a3a]">
            {stats!.recentOrders.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No farmer orders yet</p>
                <p className="text-xs text-zinc-600 mt-1">Orders from farmers will appear here</p>
              </div>
            ) : stats!.recentOrders.map(order => (
              <div key={order.orderId} className="px-6 py-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                <div>
                  <p className="text-sm font-bold text-white font-mono">{order.orderId}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    {" · "}₹{order.totalAmount.toLocaleString("en-IN")}
                  </p>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border capitalize ${STATUS_COLOR[order.status] ?? STATUS_COLOR.ordered}`}>
                  {order.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e2a3a]">
            <h2 className="font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-400" /> Low Stock Alerts
            </h2>
            <Link href="/merchant/products" className="text-xs text-[#4edea3] hover:underline flex items-center gap-1">
              Manage <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-[#1e2a3a]">
            {stats!.lowStockItems.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500/40" />
                <p className="text-sm">All products well stocked</p>
              </div>
            ) : stats!.lowStockItems.map(p => (
              <div key={p.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <img src={p.image} alt={p.title} className="w-10 h-10 rounded-lg object-cover" />
                  <div>
                    <p className="text-sm font-bold text-white truncate max-w-[180px]">{p.title}</p>
                    <p className="text-xs text-zinc-500">{p.category}</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-lg ${p.stock === 0 ? "bg-red-500/20 text-red-400" : "bg-yellow-500/20 text-yellow-400"}`}>
                  {p.stock} left
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
