"use client";

import React from "react";
import { motion } from "framer-motion";
import { Leaf, Sprout, CloudRain, ArrowRight, ShieldCheck, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function KrishiLanding() {
  const { isAuthenticated } = useAuth();
  const [mandiItems, setMandiItems] = React.useState<any[]>([]);

  React.useEffect(() => {
    let isMounted = true;
    
    const fetchMandi = () => {
      fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`)
        .then(r => {
          if (!r.ok) throw new Error("Backend not ready yet");
          return r.json();
        })
        .then(data => {
          if (!isMounted) return;
          if (Array.isArray(data)) {
            const crops = data.filter((i: any) => i.category === 'Crops');
            setMandiItems(crops);
          }
        })
        .catch(e => {
          // Silently fail - landing page will work without mandi ticker
          if (isMounted) {
            console.log("Mandi data not available yet, using fallback");
            setMandiItems([
              { title: 'Wheat', location: 'Delhi', price: 2340, unit: 'Quintal' },
              { title: 'Rice', location: 'Punjab', price: 2850, unit: 'Quintal' },
              { title: 'Sugarcane', location: 'UP', price: 350, unit: 'Quintal' }
            ]);
          }
        });
    };

    fetchMandi();
    return () => { isMounted = false; };
  }, []);

  const handleProtectedNavigation = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!isAuthenticated) {
      e.preventDefault();
      alert("Please login or register to access this feature.");
      // window.location.href = "/login"; // Optional immediate redirect
    }
  };

  return (
    <div className="min-h-screen bg-[#0d1322] text-[#dde2f8] selection:bg-[#10b981]/30 overflow-x-hidden font-sans">
      {/* GLASSMORPHISM NAV */}
      <nav className="fixed top-0 w-full z-50 bg-[#0d1322]/80 backdrop-blur-xl border-b border-[#3c4a42]/30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#4edea3] to-[#10b981] flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              <Leaf className="text-[#002113] w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-wide text-white">KRISHI 2.0</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[#bbcabf]">
            <Link href="#features" className="hover:text-white transition-colors">Features</Link>
            <Link href="/dashboard" onClick={(e) => handleProtectedNavigation(e, "/dashboard")} className="hover:text-[#4edea3] transition-colors">Dashboard</Link>
            <Link href="/dashboard" onClick={(e) => handleProtectedNavigation(e, "/dashboard")} className="hover:text-[#4edea3] transition-colors">Gov Schemes</Link>
            <Link href="/dashboard" onClick={(e) => handleProtectedNavigation(e, "/dashboard")} className="hover:text-[#4edea3] flex items-center gap-1 transition-colors">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></span>
              Enter FarmSight Map
            </Link>
          </div>
          <Link href="/login">
            <Button className="bg-gradient-to-r from-[#4edea3] to-[#10b981] hover:from-[#6ffbbe] hover:to-[#4edea3] text-[#002113] rounded-lg px-6 shadow-[0_0_15px_rgba(16,185,129,0.4)] border-0">
              Login
            </Button>
          </Link>
        </div>
      </nav>

      {/* MANDI TICKER (Synced Component) */}
      <div className="w-full bg-[#151b2b] border-b border-[#3c4a42]/30 mt-20 py-2.5 overflow-hidden flex whitespace-nowrap">
        <motion.div
           animate={{ x: [0, -1000] }}
           transition={{ ease: "linear", duration: 30, repeat: Infinity }}
           className="flex gap-16 items-center text-xs font-mono font-medium text-[#adc6ff]"
        >
          {mandiItems.map((item, idx) => (
            <span key={idx}>🌾 {item.title.toUpperCase()} (${item.location}): ₹{item.price.toLocaleString('en-IN')}/{item.unit.charAt(0)}</span>
          ))}
          {/* Duplicate for seamless loop */}
          {mandiItems.map((item, idx) => (
            <span key={`dup-${idx}`}>🌾 {item.title.toUpperCase()} (${item.location}): ₹{item.price.toLocaleString('en-IN')}/{item.unit.charAt(0)}</span>
          ))}
        </motion.div>
      </div>

      {/* HERO SECTION */}
      <main className="relative max-w-7xl mx-auto px-6 pt-24 pb-32 flex flex-col lg:flex-row items-center justify-between">
        
        {/* Ambient bioluminescent glows */}
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-[#10b981]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#0566d9]/10 rounded-full blur-[150px] pointer-events-none" />

        <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8 }}
           className="lg:w-1/2 relative z-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#242a3a] border border-[#3c4a42]/50 text-[#4edea3] text-xs font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-[#4edea3] animate-pulse" />
            AI-POWERED AGRICULTURE
          </div>
          
          <h1 className="text-5xl lg:text-7xl font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
            Apni fasal ki <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4edea3] to-[#10b981]">
              poori jaankari
            </span> <br />
            ek jagah.
          </h1>
          
          <p className="text-lg text-[#bbcabf] mb-10 max-w-lg leading-relaxed mix-blend-plus-lighter">
            Join the smart farming revolution. From soil health predicting to live AI disease analysis and market trends—all from your digital command center.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <Button size="lg" className="bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] hover:brightness-110 h-14 px-8 text-base shadow-[0_0_24px_rgba(16,185,129,0.3)] rounded-xl group transition-all font-semibold">
              <Link href="/onboarding" className="flex items-center">
                Abhi Shuru Karein (Get Started)
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-14 px-8 text-base border-zinc-700 bg-[#151b2b]/50 hover:bg-[#242a3a] text-white rounded-xl">
              How it works
            </Button>
          </div>
        </motion.div>

        {/* 3D GLOBE / HERO VISUAL ABSTRACTION */}
        <motion.div 
           initial={{ opacity: 0, scale: 0.9 }}
           animate={{ opacity: 1, scale: 1 }}
           transition={{ duration: 1, delay: 0.2 }}
           className="lg:w-1/2 mt-16 lg:mt-0 relative flex justify-center items-center"
        >
          {/* A CSS-based simulation of a glowing digital earth/radar */}
          <div className="relative w-80 h-80 sm:w-[500px] sm:h-[500px]">
            <div className="absolute inset-0 rounded-full border border-[#10b981]/20 shadow-[inset_0_0_80px_rgba(16,185,129,0.1)]" />
            <div className="absolute inset-4 rounded-full border border-[#0566d9]/20" />
            <div className="absolute inset-12 rounded-full border border-[#10b981]/15 bg-[#151b2b]/40 backdrop-blur-3xl flex items-center justify-center">
              
              {/* Radar pulse effect */}
              <motion.div
                animate={{ scale: [1, 2], opacity: [0.8, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
                className="absolute w-32 h-32 rounded-full border border-[#4edea3]"
              />

              <div className="text-center space-y-4">
                <div className="w-20 h-20 mx-auto rounded-full bg-[#242a3a] border border-[#3c4a42] flex items-center justify-center relative overflow-hidden">
                   <div className="absolute inset-0 bg-gradient-to-t from-[#10b981]/20 to-transparent" />
                   <ShieldCheck className="w-10 h-10 text-[#4edea3] relative z-10" />
                </div>
                <div className="bg-[#080e1d] px-4 py-2 rounded-lg border border-[#3c4a42] shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                   <p className="text-[#4edea3] font-mono text-xs tracking-wider">AI HEALTH: 98%</p>
                </div>
              </div>
              
            </div>
            
            {/* Orbiting points representing farms */}
            <motion.div 
               animate={{ rotate: 360 }}
               transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
               className="absolute inset-0"
            >
               <div className="absolute top-0 left-1/2 w-3 h-3 bg-[#adc6ff] rounded-full shadow-[0_0_10px_#0566d9]" />
               <div className="absolute bottom-1/4 right-0 w-4 h-4 bg-[#4edea3] rounded-full shadow-[0_0_15px_#10b981]" />
            </motion.div>
          </div>
        </motion.div>

      </main>

      {/* HOW IT WORKS / VALUE PROPS */}
      <section id="features" className="bg-[#080e1d] py-24 border-t border-[#3c4a42]/30 relative">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">Complete Control in 3 Steps</h2>
            <p className="text-[#bbcabf] max-w-2xl mx-auto">No complex forms or high literacy required. Visual registration engineered specifically for real farmers.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Set 1 */}
            <div className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl p-6 hover:bg-[#242a3a] transition-all duration-300">
                <div className="w-12 h-12 rounded-lg bg-[#0566d9]/20 flex items-center justify-center mb-6">
                    <CloudRain className="text-[#adc6ff] w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">1. Visual Map Setup</h3>
                <p className="text-[#bbcabf] text-sm">Drop a pin on your coordinates. We auto-detect weather zones and elevation without manual entry.</p>
            </div>

            {/* Set 2 */}
            <div className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl p-6 hover:bg-[#242a3a] transition-all duration-300 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-24 h-24 bg-[#10b981]/10 rounded-bl-full blur-[20px]" />
                <div className="relative z-10">
                    <div className="w-12 h-12 rounded-lg bg-[#10b981]/20 flex items-center justify-center mb-6 border border-[#10b981]/30">
                        <Sprout className="text-[#4edea3] w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">2. Soil & Farm Profile</h3>
                    <p className="text-[#bbcabf] text-sm">Choose land sizes (Acres/Bigha) and visually select soil type through high-res glowing illustrations.</p>
                </div>
            </div>

            {/* Set 3 */}
            <div className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl p-6 hover:bg-[#242a3a] transition-all duration-300">
                <div className="w-12 h-12 rounded-lg bg-[#e29100]/20 flex items-center justify-center mb-6">
                    <TrendingUp className="text-[#ffb95f] w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">3. Proactive Insights</h3>
                <p className="text-[#bbcabf] text-sm">Unlock your central dashboard. Receive AI predictive alerts before diseases hit and best-time-to-sell intelligence.</p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
