"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Landmark, ShieldCheck, CheckCircle2, AlertCircle, Loader2, FileText, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authFetch } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface Scheme {
  id: string;
  name: string;
  description: string;
  benefits: string;
}

export default function SchemesPage() {
  const router = useRouter();
  const { token, isLoading } = useAuth();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [isSchemesLoading, setIsSchemesLoading] = useState(true);
  const [checkingSchemeId, setCheckingSchemeId] = useState<string | null>(null);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (!isLoading && !token && typeof window !== 'undefined') {
      router.push('/login');
    }
  }, [token, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0d1322] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#10b981] animate-spin" />
      </div>
    );
  }

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/schemes`);
        const data = await res.json();
        setSchemes(data);
      } catch (err) {
        console.error('Failed to fetch schemes:', err);
      } finally {
        setIsSchemesLoading(false);
      }
    };
    fetchSchemes();
  }, []);

  const checkEligibility = async (schemeId: string) => {
    setCheckingSchemeId(schemeId);
    setResults(null);
    try {
      const farmerId = localStorage.getItem('activeFarmerId');
      const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/schemes/check-eligibility`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmerId, schemeId })
      });
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error('Check failed:', err);
    } finally {
      setCheckingSchemeId(null);
    }
  };

  return (
    <div className="w-full text-white font-sans relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#0566d9]/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[#10b981]/5 rounded-full blur-[150px] -z-10" />

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0566d9]/10 border border-[#0566d9]/30 text-[#adc6ff] text-xs font-mono mb-6">
            <Landmark className="w-3 h-3" />
            SECURE GOV PORTAL
          </div>
          <h1 className="text-4xl md:text-6xl font-black mb-4">Direct Benefits, <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4edea3] to-[#10b981]">No Middlemen.</span></h1>
          <p className="text-[#bbcabf] max-w-2xl mx-auto text-lg">Access verified government schemes with real-time eligibility checking. Secured by state-level data anchoring to prevent fraud.</p>
        </div>

        {/* Schemes List */}
        <div className="space-y-6">
          {isSchemesLoading ? (
            <div className="flex flex-col items-center py-20">
              <Loader2 className="w-10 h-10 text-[#0566d9] animate-spin mb-4" />
              <p className="text-[#bbcabf]">Syncing with State Portals...</p>
            </div>
          ) : (
            schemes.map((scheme) => (
              <motion.div 
                key={scheme.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 rounded-3xl p-8 flex flex-col md:flex-row gap-8 items-start md:items-center hover:shadow-[0_0_30px_rgba(16,185,129,0.05)] transition-all"
              >
                <div className="w-16 h-16 rounded-2xl bg-[#0d1322] border border-[#3c4a42]/50 flex items-center justify-center shrink-0">
                   <Landmark className="w-8 h-8 text-[#4edea3]" />
                </div>
                
                <div className="flex-grow">
                  <h3 className="text-2xl font-bold mb-2">{scheme.name}</h3>
                  <p className="text-[#bbcabf] text-sm mb-4 leading-relaxed">{scheme.description}</p>
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-[#4edea3] bg-[#10b981]/10 px-3 py-1 rounded-lg">
                    <CheckCircle2 className="w-3 h-3" />
                    BENEFIT: {scheme.benefits}
                  </div>
                </div>

                <div className="shrink-0 w-full md:w-auto">
                   <Button 
                     onClick={() => checkEligibility(scheme.id)}
                     disabled={checkingSchemeId === scheme.id}
                     className="w-full md:w-auto bg-[#242a3a] hover:bg-[#323a4d] text-white border border-[#3c4a42] h-12 px-8 rounded-xl flex items-center gap-2"
                   >
                     {checkingSchemeId === scheme.id ? (
                       <Loader2 className="w-4 h-4 animate-spin" />
                     ) : (
                       <ShieldCheck className="w-4 h-4 text-[#4edea3]" />
                     )}
                     Check Eligibility
                   </Button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Dynamic Result Modal / Overlay */}
        <AnimatePresence>
          {results && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#000]/60 backdrop-blur-sm"
              onClick={() => setResults(null)}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-[#151b2b] border border-[#3c4a42] rounded-[2.5rem] p-10 max-w-md w-full shadow-[0_30px_100px_rgba(0,0,0,0.8)] relative overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                {/* Result Glow */}
                <div className={`absolute top-0 inset-x-0 h-1 ${results.eligible ? 'bg-green-500' : 'bg-red-500'}`} />
                
                <div className="flex justify-between items-start mb-8">
                   <div className={`p-4 rounded-2xl ${results.eligible ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                      {results.eligible ? <CheckCircle2 className="w-8 h-8 text-green-500" /> : <AlertCircle className="w-8 h-8 text-red-500" />}
                   </div>
                   <button onClick={() => setResults(null)} className="text-[#bbcabf] hover:text-white">Close</button>
                </div>

                <h2 className="text-3xl font-bold mb-2">
                  {results.eligible ? 'Eligible!' : 'Not Eligible'}
                </h2>
                <p className="text-[#bbcabf] mb-8 font-medium">{results.reason}</p>

                <div className="space-y-4 bg-[#0d1322] p-6 rounded-2xl border border-[#3c4a42]/50 mb-8">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">PROVIDER</span>
                    <span className="text-white font-mono">Government of India</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">VERIFICATION</span>
                    <span className="text-[#4edea3] font-mono">{results.verificationStatus}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">FRAUD SCORE</span>
                    <span className="text-green-500 font-mono">{results.fraudScore}</span>
                  </div>
                </div>

                {results.eligible ? (
                  <Button className="w-full h-14 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-bold text-lg hover:scale-[1.02] transition-transform">
                    Submit Final Claim
                  </Button>
                ) : (
                  <Button variant="outline" className="w-full h-14 border-zinc-700 text-white rounded-xl font-bold">
                    View Other Schemes
                  </Button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
