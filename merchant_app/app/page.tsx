"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, ArrowRight, Tag, Loader2, X, ChevronUp, ChevronDown, CheckCircle2, TrendingUp, DollarSign, Package, ClipboardList, PackagePlus, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authFetch } from '@/lib/api';

export default function MerchantPortal() {
    const [merchantData, setMerchantData] = useState<{ listings: any[], sales: any[], total_revenue: number } | null>(null);
    const [isLoadingMerchant, setIsLoadingMerchant] = useState(true);

    // New Listing States (Local to merchant app)
    const [isSellModalOpen, setIsSellModalOpen] = useState(false);
    const [newListing, setNewListing] = useState({ title: '', category: 'Crops', price: '', unit: 'Quintal', location: '', stock: '10', quality: 'A' as 'A' | 'B' | 'C' });
    const [isSubmittingListing, setIsSubmittingListing] = useState(false);

    const fetchMerchantData = async () => {
        try {
            const farmerId = localStorage.getItem('activeFarmerId');
            if (!farmerId) {
                setIsLoadingMerchant(false);
                return;
            }
            const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
            const res = await authFetch(`${baseUrl}/api/marketplace/dashboard/${farmerId}`);
            const data = await res.json();
            setMerchantData(data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoadingMerchant(false);
        }
    };

    useEffect(() => {
        fetchMerchantData();
    }, []);

    const handleSellSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmittingListing(true);
        try {
            const farmerId = localStorage.getItem('activeFarmerId');
            const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
            const res = await authFetch(`${baseUrl}/api/marketplace/listings`, {
                method: 'POST',
                body: JSON.stringify({
                    title: newListing.title,
                    crop_type: newListing.category,
                    price_per_kg: parseFloat(newListing.price),
                    quantity_kg: parseInt(newListing.stock),
                    location: newListing.location,
                    quality_grade: newListing.quality,
                    farmer_id: farmerId,
                    images: ['https://images.unsplash.com/photo-1595292149461-a02b1ebcdaa7?auto=format&fit=crop&q=80&w=400']
                })
            });
            if (res.ok) {
                fetchMerchantData();
                setIsSellModalOpen(false);
                setNewListing({ title: '', category: 'Crops', price: '', unit: 'Quintal', location: '', stock: '10', quality: 'A' });
                alert("Your product has been listed on the marketplace!");
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsSubmittingListing(false);
        }
    };



    return (
        <div className="min-h-screen bg-[#050a15] text-white p-8 font-sans selection:bg-[#10b981]/30">
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#10b981]/5 rounded-full blur-[150px] -z-10" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#0566d9]/5 rounded-full blur-[150px] -z-10" />

            <header className="max-w-7xl mx-auto mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight">Farm <span className="text-[#4edea3]">Commerce</span> Gateway</h1>
                    <p className="text-[#bbcabf] mt-1">Independent dashboard for supply chain & trade</p>
                </div>
                <div className="flex gap-3">
                    <Button onClick={() => setIsSellModalOpen(true)} className="bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] h-14 px-8 rounded-2xl shadow-[0_10px_30px_rgba(16,185,129,0.3)] font-bold transition-all transform hover:scale-105">
                        + New Wholesale Listing
                    </Button>
                    <Button onClick={() => window.location.href = process.env.NEXT_PUBLIC_FARMER_PORTAL_URL || 'http://localhost:3001'} variant="outline" className="border-[#3c4a42] text-[#bbcabf] hover:bg-white/5 rounded-2xl h-14 px-6">
                        Launch Main App
                    </Button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto space-y-12">
                {/* KPI Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[#151b2b]/50 backdrop-blur-xl p-8 rounded-3xl border border-[#3c4a42]/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <DollarSign className="w-24 h-24" />
                        </div>
                        <p className="text-[#bbcabf] text-xs font-bold uppercase tracking-widest mb-2">Total Wholesale Sales</p>
                        <h3 className="text-5xl font-black text-white">₹{(merchantData?.total_revenue || 0).toLocaleString('en-IN')}</h3>
                        <div className="mt-4 flex items-center gap-2 text-[#4edea3] text-sm">
                            Total Value Transacted
                        </div>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-[#151b2b]/50 backdrop-blur-xl p-8 rounded-3xl border border-[#3c4a42]/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Package className="w-24 h-24" />
                        </div>
                        <p className="text-[#bbcabf] text-xs font-bold uppercase tracking-widest mb-2">Receiving Orders</p>
                        <h3 className="text-5xl font-black text-[#4edea3]">{merchantData?.sales.length || 0}</h3>
                        <p className="mt-4 text-xs text-zinc-500">Awaiting Logistics Handover</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-[#151b2b]/50 backdrop-blur-xl p-8 rounded-3xl border border-[#3c4a42]/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <PackagePlus className="w-24 h-24" />
                        </div>
                        <p className="text-[#bbcabf] text-xs font-bold uppercase tracking-widest mb-2">Live Inventory Items</p>
                        <h3 className="text-5xl font-black text-[#0566d9]">{merchantData?.listings.length || 0}</h3>
                        <p className="mt-4 text-xs text-zinc-500">Marketplace Exposure Active</p>
                    </motion.div>
                </div>

                {/* Orders Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-8">
                    <section>
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-2xl font-bold flex items-center gap-3">
                                <ClipboardList className="text-[#10b981]" /> Order Management
                            </h3>
                        </div>

                        {isLoadingMerchant ? (
                            <div className="p-20 flex flex-col items-center justify-center">
                                <Loader2 className="w-10 h-10 text-[#10b981] animate-spin" />
                                <p className="text-zinc-500 mt-4">Syncing B2B channels...</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {merchantData?.sales.length === 0 ? (
                                    <div className="p-16 text-center bg-[#0d1322]/50 border-2 border-dashed border-[#3c4a42]/50 rounded-3xl">
                                        <ShoppingBag className="mx-auto w-12 h-12 text-zinc-800 mb-6" />
                                        <h4 className="text-xl font-bold text-zinc-400">Merchant Channel Silent</h4>
                                        <p className="text-zinc-600 max-w-sm mx-auto mt-2 text-sm">Waiting for incoming wholesale requests from the centralized marketplace app.</p>
                                    </div>
                                ) : (
                                    merchantData?.sales.map((sale: any) => (
                                        <motion.div
                                            key={sale.id}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="bg-[#151b2b] border border-[#3c4a42]/60 p-6 rounded-3xl flex justify-between items-center group hover:border-[#10b981]/50 transition-all shadow-xl"
                                        >
                                            <div className="flex items-center gap-6">
                                                <div className="w-14 h-14 rounded-2xl bg-[#10b981]/10 border border-[#10b981]/20 flex items-center justify-center text-[#10b981]">
                                                    <Package className="w-7 h-7" />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-mono text-[#10b981] font-bold mb-1 tracking-widest uppercase">RECEIVE_ID #{sale.id.slice(-8)}</p>
                                                    <h4 className="font-bold text-lg text-white">Wholesale from Buyer {sale.buyer_id.slice(0, 6)}</h4>
                                                    <p className="text-xs text-[#bbcabf]">{new Date(sale.created_at).toLocaleString()}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-2xl font-black text-white">₹{sale.total_cost.toLocaleString('en-IN')}</p>
                                                <div className="flex items-center gap-2 justify-end mt-1">
                                                    <span className="text-[10px] font-black text-[#10b981] uppercase tracking-tighter">Confirmed</span>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        )}
                    </section>

                    <section>
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-2xl font-bold flex items-center gap-3">
                                <Tag className="text-[#0566d9]" /> Portal Inventory
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            {merchantData?.listings.map((item: any) => (
                                <div key={item.id} className="flex items-center gap-6 bg-[#0d1322]/80 border border-[#3c4a42]/40 p-5 rounded-3xl hover:bg-[#151b2b] transition-all">
                                    <div className="w-20 h-20 rounded-2xl overflow-hidden border border-white/5">
                                        <img src={item.image} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-bold text-white text-lg">{item.title}</h4>
                                            <span className="text-[10px] py-0.5 px-3 bg-zinc-800 rounded-full font-bold text-zinc-400">GRADE {item.quality_grade}</span>
                                        </div>
                                        <p className="text-xs text-[#bbcabf] font-medium uppercase tracking-tight">Vitals: <span className="text-white">{item.quantity_kg}kg Capacity</span> • Unit Rate: <span className="text-[#4edea3]">₹{item.price_per_kg}</span></p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-[10px] font-black text-[#0566d9] uppercase border border-[#0566d9]/40 px-4 py-1.5 rounded-full">{item.crop_type}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </main>

            <AnimatePresence>
                {isSellModalOpen && (
                    <div className="fixed inset-0 bg-[#0d1322]/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#151b2b] border border-[#3c4a42] rounded-[40px] w-full max-w-2xl p-10 relative shadow-2xl">
                            <button onClick={() => setIsSellModalOpen(false)} className="absolute top-8 right-8 text-zinc-500 hover:text-white transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                            <h2 className="text-3xl font-black mb-2">Publish New Listing</h2>
                            <p className="text-[#bbcabf] mb-8">Supply chain exposure for your field output.</p>

                            <form onSubmit={handleSellSubmit} className="space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Title</label>
                                        <Input value={newListing.title} onChange={e => setNewListing({ ...newListing, title: e.target.value })} placeholder="e.g. Organic Wheat" className="bg-[#0d1322] border-[#3c4a42] h-12" required />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Category</label>
                                        <select value={newListing.category} onChange={e => setNewListing({ ...newListing, category: e.target.value })} className="w-full bg-[#0d1322] border-[#3c4a42] border h-12 rounded-md px-3 text-sm">
                                            <option>Seeds</option>
                                            <option>Tools</option>
                                            <option>Machinery</option>
                                            <option>Crops</option>
                                            <option>Fertilizer</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-6">
                                    <div>
                                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Price (₹/kg)</label>
                                        <Input type="number" value={newListing.price} onChange={e => setNewListing({ ...newListing, price: e.target.value })} placeholder="0.00" className="bg-[#0d1322] border-[#3c4a42] h-12" required />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Stock (kg)</label>
                                        <Input type="number" value={newListing.stock} onChange={e => setNewListing({ ...newListing, stock: e.target.value })} placeholder="100" className="bg-[#0d1322] border-[#3c4a42] h-12" required />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Location</label>
                                        <Input value={newListing.location} onChange={e => setNewListing({ ...newListing, location: e.target.value })} placeholder="City/Town" className="bg-[#0d1322] border-[#3c4a42] h-12" required />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Quality Grade</label>
                                    <div className="flex gap-4">
                                        {['A', 'B', 'C'].map(g => (
                                            <button key={g} type="button" onClick={() => setNewListing({ ...newListing, quality: g as any })}
                                                className={`flex-1 h-12 rounded-xl font-bold border ${newListing.quality === g ? 'bg-[#10b981] text-black border-[#10b981]' : 'border-[#3c4a42] text-zinc-400'}`}
                                            >
                                                Grade {g}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <Button disabled={isSubmittingListing} type="submit" className="w-full h-14 bg-[#10b981] text-[#002113] font-black text-lg rounded-2xl mt-4">
                                    {isSubmittingListing ? <Loader2 className="animate-spin" /> : "PUBLISH TO MARKET CHANNELS"}
                                </Button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
