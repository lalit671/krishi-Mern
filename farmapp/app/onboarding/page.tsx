"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowRight, Leaf, MapPin, CheckCircle2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";
import { data } from "framer-motion/client";

const FarmMap = dynamic(() => import("@/components/MapComponent"), { ssr: false });
const AiAdvisor = dynamic(() => import("@/components/AiAdvisor"), { ssr: false });

export default function Onboarding() {
    const router = useRouter();
    const { login, isAuthenticated, user } = useAuth();
    const [step, setStep] = useState(0); // Start at role selection
    const [role, setRole] = useState<'farmer' | 'merchant' | null>(null);
    const [farmer, setFarmer] = useState({ mobile: "", village: "", name: "", pin: "" });
    const [farm, setFarm] = useState({ size: "5", unit: "Bigha", soil: "Loamy", lat: 30, lon: 79 });
    const [loading, setLoading] = useState(false);

    // Clear any existing session when onboarding page loads
    useEffect(() => {
        localStorage.clear();
        // Clear cookies
        document.cookie.split(";").forEach((c) => {
            document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
        });
    }, []);

    useEffect(() => {
        if (isAuthenticated && user) {
            setRole(user.role as 'farmer' | 'merchant');
            setFarmer(prev => ({ ...prev, name: user.name || "", mobile: user.mobile || "" }));
            // We set the defaults but do NOT skip the step, so the user can still see the role choice.
        }
    }, [isAuthenticated, user]);

    const handleVillageSearch = async (villageName: string) => {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(villageName)}`);
            const data = await res.json();
            if (data && data.length > 0) {
                setFarm(prev => ({ ...prev, lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) }));
            }
        } catch (e) {
            console.error("Geocoding failed", e);
        }
    };

    const nextStep = async () => {
        if (step === 0 && !role) return;
        if (step === 1 && farmer.village) {
            await handleVillageSearch(farmer.village);
        }

        // Skip farm details if merchant
        if (step === 1 && role === 'merchant') {
            handleSubmit();
            return;
        }

        setStep(prev => prev + 1);
    };

    const prevStep = () => {
        if (step > 0) {
            setStep(prev => prev - 1);
        } else {
            router.push('/login');
        }
    };

    // ... useEffect logic if needed ...

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const storedToken = typeof window !== 'undefined' ? (localStorage.getItem('token') || document.cookie.split('; ').find(row => row.startsWith('krishi_token='))?.split('=')[1]) : null;
            let signUpData: any = { success: true, token: storedToken, userId: user?.userId, role: user?.role || role };

            if (!isAuthenticated || !storedToken) {
                console.log("[Onboarding] No session found, creating new account...");
                // 1. Signup Request to Gateway
                const signUpRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/signup`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        name: farmer.name,
                        mobile: farmer.mobile,
                        role: role,
                        pin: farmer.pin
                    })
                });

                signUpData = await signUpRes.json(); // ✅ FIXED

                if (!signUpRes.ok) {
                    // Check if user already exists
                    if (signUpData.error && signUpData.error.includes("already exists")) {
                        alert("This mobile number is already registered. Redirecting to login...");
                        router.push("/login");
                        return;
                    }
                    throw new Error(signUpData.error || "Signup failed");
                }
                console.log("[Onboarding] Signup successful. Token:", !!signUpData.token);
            }

            // 2. Specific Service Sync (Farmer Only)
            if (role === 'farmer') {
                console.log("[Onboarding] Syncing Farmer & Farm profiles...");

                const farmerSync = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farmers`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        id: signUpData.userId,
                        name: farmer.name,
                        mobile: farmer.mobile,
                        village: farmer.village
                    })
                });

                const farmerRecord = await farmerSync.json(); // ✅ FIX

                if (!farmerSync.ok) {
                    console.error("Farmer Profile Sync failed:", farmerRecord);
                    throw new Error(farmerRecord.error || "Failed to create farmer profile");
                }

                const farmerProfileId = farmerRecord.id;

                const farmSync = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farms`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        farmerId: farmerProfileId,
                        landSize: farm.size,
                        landUnit: farm.unit,
                        soilType: farm.soil,
                        location: { lat: farm.lat, lon: farm.lon }
                    })
                });

                const farmData = await farmSync.json(); // ✅ (optional but better)

                if (!farmSync.ok) {
                    throw new Error(farmData.error || "Farm Profile Sync failed");
                }
            }

            // 3. Finalize
            if (signUpData.success && signUpData.token) {
                console.log("[Onboarding] Finalizing session...");

                login(signUpData.token, {
                    userId: signUpData.userId,
                    role: role as any,
                    mobile: farmer.mobile,
                    name: farmer.name
                });

                document.cookie = `krishi_token=${signUpData.token}; path=/; max-age=${7 * 24 * 60 * 60}; sameSite=None; secure`;
                // The backend has already securely set the HTTP-only cookie during signup.

                if (role === 'farmer') {
                    localStorage.setItem("activeFarmerId", signUpData.userId);
                    localStorage.setItem("activeFarmerName", farmer.name);
                    console.log("[Onboarding] Navigating to Farmer Dashboard");
                    router.replace("/dashboard");
                }
                else {
                    // Merchant redirection via callback bridge to sync token to port 3002
                    const callbackUrl = `${process.env.NEXT_PUBLIC_MERCHANT_PORTAL_URL}/auth-callback?token=${signUpData.token}&role=merchant&userId=${signUpData.userId}&name=${encodeURIComponent(signUpData.name)}`;
                    console.log("[Onboarding] Redirecting to Merchant Portal:", callbackUrl);
                    window.location.href = callbackUrl;
                }
            } else {
                throw new Error("Finalization failed: Missing session token.");
            }
        } catch (e: any) {
            console.error("Onboarding Error:", e);
            alert(`Setup Failed: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0d1322] text-[#dde2f8] font-sans flex items-center justify-center relative overflow-hidden">
            <div className="absolute top-10 left-10 w-96 h-96 bg-[#10b981]/10 rounded-full blur-[120px]" />

            <div className="relative z-10 w-full max-w-2xl bg-[#151b2b]/80 backdrop-blur-md border border-[#3c4a42]/50 rounded-2xl p-8 sm:p-12 shadow-2xl">

                <div className="flex gap-2 justify-center mb-10">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className={`h-1.5 w-12 rounded-full transition-all duration-500 ${step >= i ? 'bg-[#10b981]' : 'bg-[#242a3a]'}`} />
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {step === 0 && (
                        <motion.div key="0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <Button
                                onClick={() => router.push('/login')}
                                variant="ghost"
                                className="mb-4 text-[#bbcabf] hover:text-white"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
                            </Button>
                            <h2 className="text-3xl font-bold text-white mb-2 text-center">Choose Your Role</h2>
                            <p className="text-[#bbcabf] mb-8 text-center">Select how you want to use the platform.</p>
                            <div className="grid grid-cols-2 gap-6">
                                <div
                                    onClick={() => setRole('farmer')}
                                    className={`p-6 rounded-2xl border cursor-pointer transition-all ${role === 'farmer' ? 'border-[#10b981] bg-[#10b981]/10' : 'border-[#3c4a42] bg-[#080e1d] hover:border-[#10b981]/50'}`}
                                >
                                    <div className="w-12 h-12 bg-[#10b981]/20 rounded-xl flex items-center justify-center mb-4">
                                        <Leaf className="text-[#10b981]" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white">Farmer</h3>
                                    <p className="text-xs text-[#bbcabf] mt-1">Manage fields, get AI advice, and access gov schemes.</p>
                                </div>
                                <div
                                    onClick={() => setRole('merchant')}
                                    className={`p-6 rounded-2xl border cursor-pointer transition-all ${role === 'merchant' ? 'border-[#0566d9] bg-[#0566d9]/10' : 'border-[#3c4a42] bg-[#080e1d] hover:border-[#0566d9]/50'}`}
                                >
                                    <div className="w-12 h-12 bg-[#0566d9]/20 rounded-xl flex items-center justify-center mb-4">
                                        <ArrowRight className="text-[#0566d9]" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white">Merchant</h3>
                                    <p className="text-xs text-[#bbcabf] mt-1">Bulk buy crops, track orders, and analyze markets.</p>
                                </div>
                            </div>
                            <Button onClick={nextStep} disabled={!role} className="w-full mt-10 bg-white text-black h-14 font-bold rounded-xl hover:bg-zinc-200">
                                Continue to Registration
                            </Button>
                        </motion.div>
                    )}

                    {step === 1 && (
                        <motion.div key="1" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                            <Button
                                onClick={prevStep}
                                variant="ghost"
                                className="mb-4 text-[#bbcabf] hover:text-white"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                            <h2 className="text-3xl font-bold text-white mb-2">{role?.toUpperCase()} Profile</h2>
                            <p className="text-[#bbcabf] mb-8">What should we call you and your contact details?</p>
                            <div className="space-y-4 text-black">
                                <Input
                                    placeholder="Full Name"
                                    className="bg-[#080e1d] border-[#3c4a42] text-white h-14"
                                    value={farmer.name}
                                    onChange={(e) => setFarmer({ ...farmer, name: e.target.value })}
                                />
                                <Input
                                    placeholder="Mobile Number"
                                    className="bg-[#080e1d] border-[#3c4a42] text-white h-14"
                                    value={farmer.mobile}
                                    onChange={(e) => setFarmer({ ...farmer, mobile: e.target.value })}
                                />
                                {role === 'farmer' && (
                                    <Input
                                        placeholder="Village / District"
                                        className="bg-[#080e1d] border-[#3c4a42] text-white h-14"
                                        value={farmer.village}
                                        onChange={(e) => setFarmer({ ...farmer, village: e.target.value })}
                                    />
                                )}
                                <Input
                                    type="text"
                                    maxLength={4}
                                    placeholder="Create a 4-Digit Security Pin"
                                    className="bg-[#080e1d] border-[#3c4a42] text-white h-14"
                                    value={farmer.pin}
                                    onChange={(e) => setFarmer({ ...farmer, pin: e.target.value.replace(/\D/g, '') })}
                                />
                            </div>
                            <Button onClick={nextStep} disabled={!farmer.name || farmer.pin.length < 4} className="w-full mt-8 bg-gradient-to-r from-[#4edea3] to-[#10b981] h-14 text-black text-lg">
                                {role === 'merchant' ? 'Complete Setup' : 'Continue to Map'} <ArrowRight className="ml-2" />
                            </Button>
                        </motion.div>
                    )}

                    {/* Step 2 and 3 continue here (Map and Soil for Farmers) - Preserved logic */}
                    {step === 2 && (
                        <motion.div key="2" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                            <Button
                                onClick={prevStep}
                                variant="ghost"
                                className="mb-4 text-[#bbcabf] hover:text-white"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                            <h2 className="text-3xl font-bold text-white mb-2">Pin Your Farm</h2>
                            <p className="text-[#bbcabf] mb-6">Set your land location for localized advisory.</p>
                            <div className="h-64 rounded-xl overflow-hidden border border-[#10b981]/30">
                                <FarmMap onLocationSelect={(lat, lon) => setFarm({ ...farm, lat, lon })} markerCoords={{ lat: farm.lat, lon: farm.lon }} resetCenter={null} />
                            </div>
                            <Button onClick={nextStep} className="w-full mt-8 bg-gradient-to-r from-[#4edea3] to-[#10b981] h-14 text-black text-lg">Next <ArrowRight className="ml-2" /></Button>
                        </motion.div>
                    )}

                    {step === 3 && (
                        <motion.div key="3" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                            <Button
                                onClick={prevStep}
                                variant="ghost"
                                className="mb-4 text-[#bbcabf] hover:text-white"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                            <h2 className="text-3xl font-bold text-white mb-2">Farm Details</h2>
                            <div className="space-y-6">
                                <div className="flex gap-4">
                                    <Input type="number" placeholder="Land Size" className="bg-[#080e1d] border-[#3c4a42] text-white h-14 flex-1" value={farm.size} onChange={(e) => setFarm({ ...farm, size: e.target.value })} />
                                    <select className="bg-[#080e1d] border border-[#3c4a42] rounded-md text-white px-4" value={farm.unit} onChange={(e) => setFarm({ ...farm, unit: e.target.value })}>
                                        <option>Bigha</option>
                                        <option>Acres</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    {["Loamy", "Clay", "Sandy"].map(type => (
                                        <div key={type} onClick={() => setFarm({ ...farm, soil: type })} className={`cursor-pointer rounded-xl border p-4 text-center ${farm.soil === type ? 'border-[#10b981] bg-[#10b981]/10' : 'border-[#3c4a42]'}`}>
                                            <Leaf className={`w-6 h-6 mx-auto mb-2 ${farm.soil === type ? 'text-[#4edea3]' : 'text-zinc-600'}`} />
                                            <span className="text-xs">{type}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <Button onClick={handleSubmit} disabled={loading} className="w-full mt-8 bg-gradient-to-r from-[#4edea3] to-[#10b981] h-14 text-black text-lg font-bold">
                                {loading ? "Registering..." : "Generate Dashboard"} <CheckCircle2 className="ml-2" />
                            </Button>
                        </motion.div>
                    )}

                </AnimatePresence>
            </div>
            
            {/* AI Chatbot Assistant */}
            <AiAdvisor />
        </div>
    );
}
