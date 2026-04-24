"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { ShoppingBag, Search, Filter, Tag, MapPin, Loader2, ArrowRight, X, CheckCircle2, Trash2, ChevronUp, ChevronDown } from 'lucide-react';


import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authFetch } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import SellCrop from '@/components/SellCrop';
import CheckoutModal from '@/components/CheckoutModal';

interface Listing {
  id: string;
  title: string;
  category: string;
  price: number;
  unit: string;
  stock: number;
  location: string;
  image: string;
}

export default function MarketplacePage() {
  const router = useRouter();
  const { token, isLoading } = useAuth();
  const { t } = useLanguage();
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoadingListings, setIsLoadingListings] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Checkout / Payment Modal States
  const [selectedItem, setSelectedItem] = useState<Listing | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Sell Modal States
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [newListing, setNewListing] = useState({ title: '', category: 'Crops', price: '', unit: 'Quintal', location: '', stock: '10', quality: 'A' as 'A' | 'B' | 'C' });
  const [isSubmittingListing, setIsSubmittingListing] = useState(false);

  // Merchant View States
  const [viewMode, setViewMode] = useState<'buy' | 'sell'>('buy');
  const [merchantData, setMerchantData] = useState<{listings: any[], sales: any[], total_revenue: number} | null>(null);
  const [isLoadingMerchant, setIsLoadingMerchant] = useState(false);

  const [cart, setCart] = useState<{item: Listing, quantity: number}[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !token && typeof window !== 'undefined') {
      router.push('/login');
    }
  }, [token, isLoading, router]);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`;
        const res = await authFetch(url);
        const data = await res.json();
        // Ensure data is an array
        if (Array.isArray(data)) {
          setListings(data);
        } else if (data && Array.isArray(data.listings)) {
          setListings(data.listings);
        } else {
          console.error('Invalid listings format:', data);
          setListings([]);
        }
      } catch (err) {
        console.error('Failed to fetch listings:', err);
        setListings([]);
      } finally {
        setIsLoadingListings(false);
      }
    };
    fetchListings();
  }, [viewMode]);

  useEffect(() => {
    if (viewMode === 'sell') {
        const fetchMerchantData = async () => {
            setIsLoadingMerchant(true);
            try {
                const farmerId = localStorage.getItem('activeFarmerId');
                const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/dashboard/${farmerId}`);
                const data = await res.json();
                setMerchantData(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoadingMerchant(false);
            }
        };
        fetchMerchantData();
    }
  }, [viewMode]);

  const addToCart = (item: Listing) => {
    setCart(prev => {
        const existing = prev.find(i => i.item.id === item.id);
        if (existing) {
            return prev.map(i => i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
        }
        return [...prev, { item, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(i => {
        if (i.item.id === id) {
            const newQty = Math.max(1, i.quantity + delta);
            return { ...i, quantity: newQty };
        }
        return i;
    }).filter(i => i.quantity > 0));
  };

  const handleBuyNow = (item: Listing) => {
    // Add to cart and open checkout
    setCart([{ item, quantity: 1 }]);
    setIsCheckoutOpen(true);
  };

  const handleCheckout = async (orderData: any) => {
    const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/checkout`, {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
    
    const data = await res.json();
    
    if (!res.ok) {
      const errorMsg = data.details || data.error || 'Order placement failed';
      throw new Error(errorMsg);
    }
    
    return data;
  };

  const handleOrderSuccess = (orderId: string) => {
    // Clear cart on success
    setCart([]);
    // Refresh listings
    setIsLoadingListings(true);
    const fetchListings = async () => {
      try {
        const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`;
        const res = await authFetch(url);
        const data = await res.json();
        if (Array.isArray(data)) {
          setListings(data);
        } else if (data && Array.isArray(data.listings)) {
          setListings(data.listings);
        }
      } catch (err) {
        console.error('Failed to fetch listings:', err);
      } finally {
        setIsLoadingListings(false);
      }
    };
    fetchListings();
  };

  const handleSellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingListing(true);
    try {
        const farmerId = localStorage.getItem('activeFarmerId');
        const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`, {
            method: 'POST',
            body: JSON.stringify({ 
                title: newListing.title,
                category: newListing.category,
                price: parseFloat(newListing.price), 
                stock: parseInt(newListing.stock),
                unit: newListing.unit,
                location: newListing.location,
                sellerId: farmerId,
                image: 'https://images.unsplash.com/photo-1595292149461-a02b1ebcdaa7?auto=format&fit=crop&q=80&w=400'
            })
        });
        if (res.ok) {
            const added = await res.json();
            setListings(prev => [added, ...prev]);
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

  const categories = ['All', 'Seeds', 'Fertilizers', 'Equipment', 'Pesticides', 'Crops'];
  const filteredListings = listings.filter(l => 
    (selectedCategory === 'All' || l.category === selectedCategory) &&
    (l.title.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="w-full text-white font-sans relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#10b981]/5 rounded-full blur-[150px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#0566d9]/5 rounded-full blur-[150px] -z-10" />

      {/* Header */}
      <div className="max-w-7xl mx-auto mb-12 relative z-20 px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10b981]/10 border border-[#10b981]/20 text-[#4edea3] text-xs font-mono mb-4">
              <ShoppingBag className="w-3 h-3" />
              {t("marketplace").toUpperCase()}
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              Buy & Sell <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4edea3] to-[#10b981]">Every Piece</span> of Agriculture
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Button onClick={() => setIsCartOpen(true)} className="bg-[#151b2b] border border-[#3c4a42]/50 text-[#4edea3] h-14 px-6 rounded-2xl relative">
              <ShoppingBag className="w-5 h-5" />
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#4edea3] text-[#002113] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#0d1322]">
                  {cart.length}
                </span>
              )}
            </Button>
            <Button onClick={() => setIsSellModalOpen(true)} className="bg-gradient-to-r from-[#4edea3] to-[#10b981] hover:brightness-110 text-[#002113] h-14 px-8 rounded-2xl shadow-[0_10px_30px_rgba(16,185,129,0.3)] font-bold transition-all transform hover:scale-105">
              + {t("sellCrops")}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <section className="max-w-7xl mx-auto px-6 relative z-20">
          {/* Toolbar */}
          <div className="mb-12 grid md:grid-cols-4 gap-4">
              <div className="md:col-span-2 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#bbcabf]" />
                  <Input 
                      placeholder={t("searchPlaceholder")} 
                      className="bg-[#151b2b]/80 border-[#3c4a42]/30 h-14 pl-12 rounded-2xl focus:ring-[#10b981]/20"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-4 md:pb-0 scroller-hide md:col-span-2">
                  {categories.map(cat => (
                      <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-6 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap border ${
                              selectedCategory === cat 
                              ? 'bg-[#10b981] text-[#002113] border-[#10b981]' 
                              : 'bg-[#151b2b] text-[#bbcabf] border-[#3c4a42]/30 hover:border-[#10b981]/50'
                          }`}
                      >
                          {cat}
                      </button>
                  ))}
              </div>
          </div>

          {isLoadingListings ? (
              <div className="flex flex-col items-center justify-center py-32">
                  <Loader2 className="w-12 h-12 text-[#10b981] animate-spin mb-4" />
                  <p className="text-[#bbcabf]">Syncing with global market nodes...</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-32">
                  {filteredListings.map((item, idx) => (
                      <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="group bg-[#151b2b]/40 backdrop-blur-xl border border-[#3c4a42]/20 rounded-3xl overflow-hidden hover:border-[#10b981]/50 transition-all shadow-xl"
                      >
                          <div className="relative h-48 overflow-hidden">
                              <img 
                                  src={item.image} 
                                  alt={item.title} 
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                              <div className="absolute top-4 left-4 bg-[#0d1322]/80 backdrop-blur-md px-3 py-1 rounded-lg border border-white/5 flex items-center gap-1.5 text-[10px] font-bold text-[#4edea3] uppercase tracking-wider">
                                  <Tag className="w-3 h-3" />
                                  {item.category}
                              </div>
                          </div>
                          
                          <div className="p-6">
                              <div className="flex justify-between items-start mb-2">
                                  <h3 className="font-bold text-lg leading-tight group-hover:text-[#4edea3] transition-colors">{item.title}</h3>
                              </div>
                              
                              <div className="flex items-center gap-1 text-[#bbcabf] text-xs mb-4">
                                  <MapPin className="w-3 h-3" />
                                  {item.location}
                              </div>

                              <div className="flex items-end justify-between">
                                  <div>
                                      <span className="text-2xl font-black text-white">₹{(item.price || 0).toLocaleString('en-IN')}</span>
                                      <span className="text-[#bbcabf] text-xs ml-1">/{item.unit}</span>
                                  </div>
                                  
                                  <div className="flex gap-2">
                                      <Button onClick={() => addToCart(item)} size="sm" variant="outline" className="border-[#3c4a42] hover:bg-white/5 text-[#bbcabf] rounded-xl px-3">
                                          {t("cart")}
                                      </Button>
                                      <Button onClick={() => handleBuyNow(item)} size="sm" className="bg-[#10b981]/20 hover:bg-[#10b981] text-[#4edea3] hover:text-[#002113] rounded-xl border border-[#10b981]/30 px-4 group/btn">
                                          {t("buy")}
                                          <ArrowRight className="w-3 h-3 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                                      </Button>
                                  </div>
                              </div>
                          </div>
                      </motion.div>
                  ))}
              </div>
          )}
      </section>

      {/* SELL MODAL */}
      <AnimatePresence>
        {isSellModalOpen && (
            <SellCrop 
              onClose={() => setIsSellModalOpen(false)}
              onSuccess={() => {
                // Refresh listings
                setIsLoadingListings(true);
                const fetchListings = async () => {
                  try {
                    const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`;
                    const res = await authFetch(url);
                    const data = await res.json();
                    if (Array.isArray(data)) {
                      setListings(data);
                    } else if (data && Array.isArray(data.listings)) {
                      setListings(data.listings);
                    }
                  } catch (err) {
                    console.error('Failed to fetch listings:', err);
                  } finally {
                    setIsLoadingListings(false);
                  }
                };
                fetchListings();
              }}
            />
        )}
      </AnimatePresence>

      {/* CHECKOUT MODAL */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        onSuccess={handleOrderSuccess}
        onCheckout={handleCheckout}
      />

      {/* CART DRAWER */}
      <AnimatePresence>
        {isCartOpen && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[100] flex justify-end">
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
                <motion.div 
                  initial={{x: '100%'}} 
                  animate={{x: 0}} 
                  exit={{x: '100%'}}
                  transition={{type: 'spring', damping: 25, stiffness: 200}}
                  className="relative w-full max-w-md bg-[#151b2b] border-l border-[#3c4a42] shadow-2xl h-full flex flex-col"
                >
                    <div className="p-6 border-b border-[#3c4a42] flex justify-between items-center bg-[#0d1322]/50">
                        <div className="flex items-center gap-2">
                            <ShoppingBag className="text-[#10b981] w-5 h-5" />
                            <h2 className="text-xl font-bold">Your Marketplace Cart</h2>
                        </div>
                        <button onClick={() => setIsCartOpen(false)} className="text-zinc-400 hover:text-white"><X /></button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center">
                                <ShoppingBag className="w-16 h-16 text-zinc-800 mb-4" />
                                <p className="text-zinc-500 font-medium">Your cart is empty.</p>
                                <Button onClick={() => setIsCartOpen(false)} variant="link" className="text-[#10b981] mt-2">Start Shopping</Button>
                            </div>
                        ) : (
                            cart.map((item) => (
                                <div key={item.item.id} className="flex gap-4 p-4 rounded-2xl bg-[#0d1322]/40 border border-[#3c4a42]/30">
                                    <img src={item.item.image} className="w-20 h-20 rounded-xl object-cover" />
                                    <div className="flex-1">
                                        <h3 className="font-bold text-sm text-white mb-1">{item.item.title}</h3>
                                        <p className="text-[#4edea3] font-mono text-xs mb-3">₹{(item.item.price || 0).toLocaleString('en-IN')}</p>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center bg-[#242a3a] rounded-lg p-1 border border-[#3c4a42]">
                                                <button onClick={() => updateQuantity(item.item.id, -1)} className="p-1 hover:text-[#4edea3]"><ChevronDown className="w-4 h-4" /></button>
                                                <span className="px-3 text-sm font-bold min-w-[30px] text-center">{item.quantity}</span>
                                                <button onClick={() => updateQuantity(item.item.id, 1)} className="p-1 hover:text-[#4edea3]"><ChevronUp className="w-4 h-4" /></button>
                                            </div>
                                            <button onClick={() => updateQuantity(item.item.id, -item.quantity)} className="text-zinc-500 hover:text-red-400 p-2"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {cart.length > 0 && (
                        <div className="p-6 border-t border-[#3c4a42] bg-[#0d1322]/50 space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-zinc-400">Estimated Total</span>
                                <span className="text-2xl font-black text-white">₹{cart.reduce((acc, i) => acc + ((i.item.price || 0) * i.quantity), 0).toLocaleString('en-IN')}</span>
                            </div>
                            <Button 
                              onClick={() => {
                                setIsCartOpen(false);
                                setIsCheckoutOpen(true);
                              }}
                              disabled={isProcessing}
                              className="w-full h-14 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-black text-lg rounded-xl shadow-[0_10px_30px_rgba(16,185,129,0.3)]"
                            >
                                Proceed to Checkout
                            </Button>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

