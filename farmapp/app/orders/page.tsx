"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, Loader2, ShoppingBag } from 'lucide-react';
import { authFetch } from '@/lib/api';
import OrderTracker, { Order } from '@/components/OrderTracker';
import { getSocket, disconnectSocket } from '@/lib/socket';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const farmerId = localStorage.getItem('activeFarmerId');
        if (!farmerId) {
          setError('Farmer ID not found');
          return;
        }

        const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/orders?buyer_id=${farmerId}`);
        const data = await res.json();
        
        if (res.ok) {
          // Transform the data to match OrderTracker interface
          const transformedOrders = data.map((order: any) => {
            // Parse tracking history if it's a string
            let trackingHistory = [];
            if (order.tracking_history) {
              trackingHistory = typeof order.tracking_history === 'string' 
                ? JSON.parse(order.tracking_history) 
                : order.tracking_history;
            }
            
            // If no tracking history, create default
            if (!trackingHistory || trackingHistory.length === 0) {
              trackingHistory = [
                {
                  status: order.status || 'ordered',
                  label: 'Order Placed',
                  timestamp: order.created_at
                }
              ];
            }
            
            return {
              orderId: order.id,
              items: (order.items || []).map((item: any) => ({
                listingId: item.listing_id,
                title: item.title || 'Product',
                price: item.price_per_kg || item.price || 0,
                unit: item.unit || 'kg',
                image: item.image || 'https://images.unsplash.com/photo-1595292149461-a02b1ebcdaa7?auto=format&fit=crop&q=80&w=400',
                quantity: item.quantity_kg || item.quantity || 0,
                subtotal: item.total || 0
              })),
              totalAmount: parseFloat(order.total_cost || 0),
              paymentMethod: (order.payment_method || 'cod').toLowerCase(),
              status: order.status || 'ordered',
              trackingHistory: trackingHistory,
              createdAt: order.created_at,
              deliveryCode: order.delivery_code
            };
          });
          
          setOrders(transformedOrders);
        } else {
          setError(data.error || 'Failed to fetch orders');
        }
      } catch (err: any) {
        console.error('Failed to fetch orders:', err);
        setError(err.message || 'Failed to fetch orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();

    // Real-time socket listener
    const farmerId = localStorage.getItem('activeFarmerId');
    if (farmerId) {
      const socket = getSocket(farmerId);
      
      socket?.on('ORDER_UPDATED', (data: any) => {
        console.log('[Socket] Received order update:', data);
        setOrders(prevOrders => prevOrders.map(order => {
          if (order.orderId === data.orderId) {
            return {
              ...order,
              status: data.status,
              trackingHistory: [
                ...order.trackingHistory,
                {
                  status: data.status,
                  label: data.label,
                  timestamp: data.timestamp
                }
              ]
            };
          }
          return order;
        }));
      });
    }

    return () => {
      disconnectSocket();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050a15] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#10b981] animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050a15] text-white p-6">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#10b981]/5 rounded-full blur-[150px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#0566d9]/5 rounded-full blur-[150px] -z-10" />

      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10b981]/10 border border-[#10b981]/20 text-[#4edea3] text-xs font-mono mb-4">
            <Package className="w-3 h-3" />
            ORDER TRACKING
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight mb-2">
            Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4edea3] to-[#10b981]">Orders</span>
          </h1>
          <p className="text-zinc-400">Track your marketplace purchases and deliveries</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 mb-8">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-16 h-16 text-zinc-700 mx-auto mb-6" />
            <h3 className="text-2xl font-bold text-zinc-400 mb-2">No Orders Yet</h3>
            <p className="text-zinc-500 mb-8">Start shopping in the marketplace to see your orders here</p>
            <motion.a
              href="/marketplace"
              whileHover={{ scale: 1.05 }}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-bold px-8 py-4 rounded-2xl shadow-[0_10px_30px_rgba(16,185,129,0.3)]"
            >
              <ShoppingBag className="w-5 h-5" />
              Browse Marketplace
            </motion.a>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order, index) => (
              <motion.div
                key={order.orderId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <OrderTracker order={order} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}