"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, ChevronDown, ChevronUp, ArrowRight, Package, AlertTriangle, X } from "lucide-react";
import { authFetch, apiFetch } from "@/lib/api";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const FILTERS = [
  { key: "all",             label: "All" },
  { key: "ordered",         label: "Pending" },
  { key: "processing",      label: "Processing" },
  { key: "shipped",         label: "Shipped" },
  { key: "out_for_delivery",label: "Out for Delivery" },
  { key: "delivered",       label: "Delivered" },
];

const STATUS_STYLE: Record<string, string> = {
  ordered:          "text-blue-400   bg-blue-500/10   border-blue-500/30",
  processing:       "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  shipped:          "text-purple-400 bg-purple-500/10 border-purple-500/30",
  out_for_delivery: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  delivered:        "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
};

const NEXT_ACTION: Record<string, string> = {
  ordered:          "Start Processing",
  processing:       "Mark as Shipped",
  shipped:          "Out for Delivery",
  out_for_delivery: "Verify Delivery",
};

export default function MerchantOrders() {
  const [orders, setOrders]     = useState<any[]>([]);
  const [filter, setFilter]     = useState("all");
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState<string | null>(null);
  const [error, setError]       = useState("");
  const [verifyModal, setVerifyModal] = useState<{orderId: string, deliveryCode: string} | null>(null);
  const [deliveryCode, setDeliveryCode] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>(`${BASE}/api/marketplace/merchant/orders?status=${filter}`);
      setOrders(data);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const handleAdvance = async (orderId: string) => {
    const order = orders.find(o => o.orderId === orderId);
    
    // If order is out for delivery, show verification modal
    if (order?.status === 'out_for_delivery') {
      setVerifyModal({ orderId, deliveryCode: order.deliveryCode || '' });
      return;
    }
    
    setAdvancing(orderId);
    try {
      const res = await authFetch(`${BASE}/api/marketplace/merchant/orders/${orderId}/advance`, { method: "PUT" });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setOrders(prev => prev.map(o => o.orderId === orderId ? {...o, status: data.status} : o));
      
      if (data.requiresDeliveryCode) {
        setError(`Order is now out for delivery. Delivery code: ${data.deliveryCode || 'N/A'}`);
      }
    } catch (e: any) { setError(e.message); }
    finally { setAdvancing(null); }
  };

  const handleVerifyDelivery = async () => {
    if (!verifyModal) return;
    
    setAdvancing(verifyModal.orderId);
    try {
      const res = await authFetch(`${BASE}/api/marketplace/merchant/orders/${verifyModal.orderId}/verify-delivery`, {
        method: "POST",
        body: JSON.stringify({ deliveryCode })
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      
      setOrders(prev => prev.map(o => o.orderId === verifyModal.orderId ? {...o, status: 'delivered'} : o));
      setVerifyModal(null);
      setDeliveryCode("");
      setError("");
    } catch (e: any) { setError(e.message); }
    finally { setAdvancing(null); }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold text-white">Orders</h1>
        <p className="text-zinc-400 text-sm mt-1">Manage and fulfill customer orders</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all border ${
              filter === f.key
                ? "bg-[#0566d9]/15 text-[#4edea3] border-[#0566d9]/40"
                : "text-zinc-400 border-[#1e2a3a] hover:text-white hover:bg-white/5"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-[#0566d9] animate-spin" /></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 bg-[#0a1020] border border-dashed border-[#1e2a3a] rounded-2xl">
          <Package className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-400">No farmers have placed orders yet</p>
          <p className="text-zinc-500 text-sm mt-2">Orders from farmers will appear here when they purchase your products</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order, i) => (
            <motion.div key={order.orderId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl overflow-hidden hover:border-[#1e3a5a] transition-all"
            >
              {/* Order row */}
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="text-white font-bold font-mono text-sm">{order.orderId}</p>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${STATUS_STYLE[order.status] ?? STATUS_STYLE.ordered}`}>
                      {order.status.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-medium">
                      {order.paymentMethod === "cod" ? "💵 COD" : "💳 Online"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    {new Date(order.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    {" · "}{order.items.length} item{order.items.length !== 1 ? "s" : ""}
                    {" · "}₹{order.totalAmount.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Advance status button */}
                  {NEXT_ACTION[order.status] && (
                    <button
                      onClick={() => handleAdvance(order.orderId)}
                      disabled={advancing === order.orderId}
                      className="flex items-center gap-1.5 bg-[#0566d9]/15 hover:bg-[#0566d9]/25 text-[#4edea3] border border-[#0566d9]/30 text-xs font-bold px-3 py-2 rounded-xl transition-all disabled:opacity-50"
                    >
                      {advancing === order.orderId
                        ? <Loader2 className="w-3 h-3 animate-spin" />
                        : <><ArrowRight className="w-3 h-3" />{NEXT_ACTION[order.status]}</>
                      }
                    </button>
                  )}
                  <button onClick={() => setExpanded(expanded === order.orderId ? null : order.orderId)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                    {expanded === order.orderId ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Expanded detail */}
              <AnimatePresence>
                {expanded === order.orderId && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="border-t border-[#1e2a3a] overflow-hidden"
                  >
                    <div className="p-5 grid md:grid-cols-2 gap-6">
                      {/* Items */}
                      <div>
                        <p className="text-xs text-zinc-400 uppercase font-bold mb-3">Items Ordered</p>
                        <div className="space-y-2">
                          {order.items.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-3 bg-[#060d1a] rounded-xl p-3">
                              <img src={item.image} alt={item.title} className="w-10 h-10 rounded-lg object-cover" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-white truncate">{item.title}</p>
                                <p className="text-xs text-zinc-500">Qty: {item.quantity} {item.unit}</p>
                              </div>
                              <p className="text-[#4edea3] font-mono text-sm font-bold">₹{item.subtotal.toLocaleString("en-IN")}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Tracking history */}
                      <div>
                        <p className="text-xs text-zinc-400 uppercase font-bold mb-3">Tracking History</p>
                        <div className="space-y-2">
                          {order.trackingHistory.map((event: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-3">
                              <div className="w-2 h-2 rounded-full bg-[#4edea3] mt-1.5 shrink-0" />
                              <div>
                                <p className="text-sm font-bold text-white">{event.label}</p>
                                <p className="text-xs text-zinc-500 font-mono">
                                  {new Date(event.timestamp).toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Payment info */}
                        <div className="mt-4 p-3 bg-[#060d1a] rounded-xl border border-[#1e2a3a]">
                          <p className="text-xs text-zinc-400 uppercase font-bold mb-2">Payment & Delivery</p>
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Method</span>
                            <span className="text-white font-medium capitalize">{order.paymentMethod}</span>
                          </div>
                          <div className="flex justify-between text-sm mt-1">
                            <span className="text-zinc-400">Status</span>
                            <span className={order.paymentId || order.paymentMethod === "cod" ? "text-emerald-400 font-bold" : "text-yellow-400 font-bold"}>
                              {order.paymentId ? "Paid" : order.paymentMethod === "cod" ? "COD" : "Pending"}
                            </span>
                          </div>
                          {order.deliveryCode && (
                            <div className="flex justify-between text-sm mt-1">
                              <span className="text-zinc-400">Delivery Code</span>
                              <span className="text-[#4edea3] font-mono font-bold">{order.deliveryCode}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm mt-1 pt-1 border-t border-[#1e2a3a]">
                            <span className="text-zinc-400">Total</span>
                            <span className="text-white font-black">₹{order.totalAmount.toLocaleString("en-IN")}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}
      
      {/* Delivery Verification Modal */}
      <AnimatePresence>
        {verifyModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          >
            <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e2a3a]">
                <h2 className="font-bold text-white">Verify Delivery</h2>
                <button onClick={() => { setVerifyModal(null); setDeliveryCode(""); }} className="text-zinc-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-[#060d1a] p-4 rounded-xl border border-[#1e2a3a]">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-2">Expected Code</p>
                  <p className="text-[#4edea3] font-mono font-bold text-lg">{verifyModal.deliveryCode}</p>
                  <p className="text-xs text-zinc-500 mt-1">Customer should provide this code upon delivery</p>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 uppercase font-bold mb-2 block">Enter Code from Customer</label>
                  <input
                    value={deliveryCode}
                    onChange={(e) => setDeliveryCode(e.target.value.toUpperCase())}
                    placeholder="Enter delivery code"
                    className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white font-mono text-center text-lg focus:outline-none focus:border-[#0566d9]"
                    maxLength={6}
                  />
                </div>
                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
                    {error}
                  </div>
                )}
                <button
                  onClick={handleVerifyDelivery}
                  disabled={advancing === verifyModal.orderId || !deliveryCode || deliveryCode.length < 6}
                  className="w-full bg-[#0566d9] hover:bg-[#0566d9]/80 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {advancing === verifyModal.orderId ? <Loader2 className="w-4 h-4 animate-spin" /> : "Complete Delivery"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
