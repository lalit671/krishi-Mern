"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, Package, Truck, MapPin, Home, ShoppingBag } from "lucide-react";

export interface TrackingEvent {
  status: string;
  label: string;
  timestamp: string;
}

export interface Order {
  orderId: string;
  items: {
    listingId: string;
    title: string;
    price: number;
    unit: string;
    image: string;
    quantity: number;
    subtotal: number;
  }[];
  totalAmount: number;
  paymentMethod: string;
  status: string;
  trackingHistory: TrackingEvent[];
  createdAt: string;
  deliveryCode?: string;
}

const STEPS = [
  { key: "ordered",          label: "Order Placed",     icon: ShoppingBag },
  { key: "processing",       label: "Processing",       icon: Package },
  { key: "shipped",          label: "Shipped",          icon: Truck },
  { key: "out_for_delivery", label: "Out for Delivery", icon: MapPin },
  { key: "delivered",        label: "Delivered",        icon: Home },
];

const STATUS_COLOR: Record<string, string> = {
  ordered:          "text-blue-400 bg-blue-500/10 border-blue-500/30",
  processing:       "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  shipped:          "text-purple-400 bg-purple-500/10 border-purple-500/30",
  out_for_delivery: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  delivered:        "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
};

interface Props {
  order: Order;
}

export default function OrderTracker({ order }: Props) {
  const currentIdx = STEPS.findIndex(s => s.key === order.status);

  return (
    <div className="bg-[#151b2b] border border-[#3c4a42]/60 rounded-2xl overflow-hidden">
      {/* Order header */}
      <div className="p-4 border-b border-[#3c4a42]/50 flex items-center justify-between">
        <div>
          <p className="text-xs text-zinc-400 font-mono uppercase tracking-wider">Order ID</p>
          <p className="text-white font-bold font-mono">{order.orderId}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-400">
            {new Date(order.createdAt).toLocaleDateString("en-IN", {
              day: "numeric", month: "short", year: "numeric",
            })}
          </span>
          <span className={`text-xs font-bold px-3 py-1 rounded-full border capitalize ${STATUS_COLOR[order.status] ?? STATUS_COLOR.ordered}`}>
            {order.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Step tracker */}
      <div className="p-6">
        <div className="relative flex items-start justify-between">
          {/* Progress line */}
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-[#3c4a42]/50 mx-8" />
          <motion.div
            className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-[#10b981] to-[#4edea3] mx-8"
            initial={{ width: 0 }}
            animate={{ width: currentIdx <= 0 ? "0%" : `${(currentIdx / (STEPS.length - 1)) * 100}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isDone    = idx < currentIdx;
            const isCurrent = idx === currentIdx;
            const isPending = idx > currentIdx;

            return (
              <div key={step.key} className="relative flex flex-col items-center gap-2 z-10 flex-1">
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: isCurrent ? [1, 1.15, 1] : 1 }}
                  transition={{ duration: 1.2, repeat: isCurrent ? Infinity : 0, ease: "easeInOut" }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    isDone    ? "bg-[#10b981] border-[#10b981] text-black" :
                    isCurrent ? "bg-[#10b981]/20 border-[#4edea3] text-[#4edea3]" :
                                "bg-[#0d1322] border-[#3c4a42] text-zinc-600"
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                </motion.div>
                <span className={`text-[10px] font-bold text-center leading-tight ${
                  isDone || isCurrent ? "text-white" : "text-zinc-600"
                }`}>
                  {step.label}
                </span>
                {/* Timestamp from history */}
                {(() => {
                  const event = order.trackingHistory.find(e => e.status === step.key);
                  return event ? (
                    <span className="text-[9px] text-zinc-500 font-mono text-center">
                      {new Date(event.timestamp).toLocaleTimeString("en-IN", {
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </span>
                  ) : null;
                })()}
              </div>
            );
          })}
        </div>
      </div>

      {/* Items summary */}
      <div className="px-6 pb-4 space-y-2">
        {order.items.map((item, i) => (
          <div key={i} className="flex items-center gap-3 bg-[#0d1322]/60 rounded-xl p-3 border border-[#3c4a42]/30">
            <img src={item.image} alt={item.title} className="w-12 h-12 rounded-lg object-cover" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{item.title}</p>
              <p className="text-xs text-zinc-400">Qty: {item.quantity} {item.unit}</p>
            </div>
            <p className="text-[#4edea3] font-mono font-bold text-sm">
              ₹{item.subtotal.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
        <div className="flex justify-between items-center pt-2 border-t border-[#3c4a42]/40">
          <span className="text-zinc-400 text-sm">
            {order.paymentMethod === "cod" ? "💵 Cash on Delivery" : "💳 Online Payment"}
          </span>
          <span className="text-white font-black text-lg">
            ₹{order.totalAmount.toLocaleString("en-IN")}
          </span>
        </div>
        
        {/* Delivery Code - Show when out for delivery */}
        {order.status === 'out_for_delivery' && order.deliveryCode && (
          <div className="mt-3 p-3 bg-[#10b981]/10 border border-[#10b981]/30 rounded-xl">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 bg-[#4edea3] rounded-full animate-pulse" />
              <span className="text-xs text-[#4edea3] font-bold uppercase tracking-wider">Delivery Code</span>
            </div>
            <p className="text-[#4edea3] font-mono font-bold text-xl text-center">{order.deliveryCode}</p>
            <p className="text-xs text-zinc-400 text-center mt-1">Share with delivery person</p>
          </div>
        )}
      </div>
    </div>
  );
}
