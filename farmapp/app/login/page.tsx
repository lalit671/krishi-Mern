"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Lock, Phone, Loader2, MapPin, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<'farmer' | 'merchant'>('farmer');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [userLocation, setUserLocation] = useState<{lat: number, lon: number} | null>(null);
  const [detectingLocation, setDetectingLocation] = useState(true);
  const { login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Clear any existing session when login page loads
    localStorage.clear();
    sessionStorage.clear();
    
    // Clear all cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          setDetectingLocation(false);
        },
        (err) => {
          console.log("Site location detection skipped: ", err);
          setDetectingLocation(false);
        },
        { enableHighAccuracy: true }
      );
    } else {
      setDetectingLocation(false);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!mobile || mobile.trim().length === 0) {
      setError('Please enter your mobile number');
      return;
    }
    
    if (!pin || pin.trim().length === 0) {
      setError('Please enter your PIN');
      return;
    }
    
    if (pin.length < 4) {
      setError('PIN must be at least 4 digits');
      return;
    }
    
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ mobile, pin, role }),
      });

      const data = await response.json().catch(async () => {
        const text = await response.text();
        throw new Error(text || 'Failed to connect');
      });

      if (data.success) {
        login(data.token, {
          userId: data.userId,
          mobile,
          name: data.name,
          role: data.role,
        });

        // Ensure the middleware (on port 3001) can see the token
        document.cookie = `krishi_token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; sameSite=lax`;

        // Show success message
        setError('');
        const successMessage = `Welcome back, ${data.name}! Login successful.`;
        
        if (data.role === 'merchant') {
          // Show success message briefly before redirect
          alert(successMessage);
          // Use the callback bridge to sync token to port 3002's localStorage
          const callbackUrl = `http://localhost:3002/auth-callback?token=${data.token}&role=merchant&userId=${data.userId}&name=${encodeURIComponent(data.name)}`;
          window.location.href = callbackUrl;
        } else {
          // Farmer login
          localStorage.setItem("activeFarmerId", data.farmerId || data.userId || "farm-123");
          localStorage.setItem("activeFarmerName", data.name || "Farmer");
          if (userLocation) {
            localStorage.setItem("loginLocation", JSON.stringify(userLocation));
          }
          // Show success message briefly before redirect
          alert(successMessage);
          router.push('/dashboard');
        }
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setError('Failed to connect to gateway');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d1322] flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Ambient Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#10b981]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[#0566d9]/5 rounded-full blur-[150px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-[#151b2b]/80 backdrop-blur-2xl border border-[#3c4a42]/30 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <Button 
              onClick={() => router.push('/')} 
              variant="ghost" 
              className="mb-4 text-[#bbcabf] hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
            </Button>
            <div className="flex flex-col items-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#4edea3] to-[#10b981] flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.3)] mb-4">
              <Leaf className="text-[#002113] w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Access Krishi 2.0</h1>
            <p className="text-[#bbcabf] text-sm mt-2 text-center">Select your portal to continue</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <button 
              type="button"
              onClick={() => setRole('farmer')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all duration-300 ${role === 'farmer' ? 'bg-[#10b981]/10 border-[#10b981] shadow-[0_0_20px_rgba(16,185,129,0.2)]' : 'bg-[#0d1322]/50 border-[#3c4a42]/30 text-[#bbcabf] hover:border-[#10b981]/30'}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${role === 'farmer' ? 'bg-[#10b981] text-[#002113]' : 'bg-[#151b2b] text-[#bbcabf]'}`}>
                <Leaf className="w-5 h-5" />
              </div>
              <span className={`text-xs font-black tracking-widest ${role === 'farmer' ? 'text-white' : 'text-zinc-500'}`}>FARMER</span>
            </button>
            <button 
              type="button"
              onClick={() => setRole('merchant')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all duration-300 ${role === 'merchant' ? 'bg-[#0566d9]/10 border-[#0566d9] shadow-[0_0_20px_rgba(5,102,217,0.2)]' : 'bg-[#0d1322]/50 border-[#3c4a42]/30 text-[#bbcabf] hover:border-[#0566d9]/30'}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${role === 'merchant' ? 'bg-[#0566d9] text-white' : 'bg-[#151b2b] text-[#bbcabf]'}`}>
                <MapPin className="w-5 h-5" />
              </div>
              <span className={`text-xs font-black tracking-widest ${role === 'merchant' ? 'text-white' : 'text-zinc-500'}`}>MERCHANT</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#4edea3]/70 ml-1">Mobile Number</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#bbcabf]" />
                <Input 
                  type="tel" 
                  placeholder="Enter mobile number" 
                  className="bg-[#0d1322]/50 border-[#3c4a42]/40 text-white placeholder:text-zinc-600 pl-11 h-12 rounded-xl focus:ring-[#10b981]/20 focus:border-[#10b981]/50"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  autoComplete="tel"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#4edea3]/70 ml-1">Pin (Default: 1234)</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#bbcabf]" />
                <Input 
                  type="password" 
                  placeholder="Enter 4-digit pin" 
                  className="bg-[#0d1322]/50 border-[#3c4a42]/40 text-white placeholder:text-zinc-600 pl-11 h-12 rounded-xl focus:ring-[#10b981]/20 focus:border-[#10b981]/50"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && <p className="text-red-400 text-xs text-center font-medium bg-red-400/10 py-2 rounded-lg border border-red-400/20">{error}</p>}

            <Button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] hover:from-[#6ffbbe] hover:to-[#4edea3] h-14 rounded-xl font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all group"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <span className="flex items-center">
                  Login Securely
                </span>
              )}
            </Button>
          </form>

          <p className="text-center text-[#bbcabf] text-xs mt-8">
            Don't have an account? <span onClick={() => router.push('/onboarding')} className="text-[#4edea3] cursor-pointer hover:underline">Register Now</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
