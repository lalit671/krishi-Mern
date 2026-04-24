"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FlaskConical, 
  Droplets, 
  Leaf, 
  Activity, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ChevronLeft,
  Search,
  Sprout,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';

interface SoilData {
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  ph: string;
  organicMatter: string;
}

interface AnalysisResult {
  score: number;
  nutrients: {
    name: string;
    value: number;
    unit: string;
    status: 'Low' | 'Optimal' | 'High';
    color: string;
    recommendation: string;
  }[];
  suitedCrops: string[];
  overallAdvice: string;
}

export default function SoilTestPage() {
  const router = useRouter();
  const [testType, setTestType] = useState<'lab' | 'home' | null>(null);
  const [step, setStep] = useState<'input' | 'report'>('input');
  const [formData, setFormData] = useState<SoilData>({
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    ph: '',
    organicMatter: ''
  });
  const [errors, setErrors] = useState<Partial<SoilData>>({});
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const validate = () => {
    const newErrors: Partial<SoilData> = {};
    if (!formData.nitrogen || parseFloat(formData.nitrogen) < 0) newErrors.nitrogen = 'Invalid N value';
    if (!formData.phosphorus || parseFloat(formData.phosphorus) < 0) newErrors.phosphorus = 'Invalid P value';
    if (!formData.potassium || parseFloat(formData.potassium) < 0) newErrors.potassium = 'Invalid K value';
    if (!formData.ph || parseFloat(formData.ph) < 0 || parseFloat(formData.ph) > 14) newErrors.ph = 'pH must be 0-14';
    if (!formData.organicMatter || parseFloat(formData.organicMatter) < 0) newErrors.organicMatter = 'Invalid OM value';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const analyzeSoil = () => {
    if (!validate()) return;

    const n = parseFloat(formData.nitrogen);
    const p = parseFloat(formData.phosphorus);
    const k = parseFloat(formData.potassium);
    const ph = parseFloat(formData.ph);
    const om = parseFloat(formData.organicMatter);

    let score = 0;
    const nutrients: AnalysisResult['nutrients'] = [];

    // Nitrogen Logic
    const nStat = n < 20 ? 'Low' : n > 50 ? 'High' : 'Optimal';
    score += nStat === 'Optimal' ? 20 : 10;
    nutrients.push({
      name: 'Nitrogen (N)',
      value: n,
      unit: 'mg/kg',
      status: nStat,
      color: nStat === 'Optimal' ? '#10b981' : nStat === 'Low' ? '#f59e0b' : '#ef4444',
      recommendation: nStat === 'Low' ? 'Apply Urea or Ammonium Nitrate.' : nStat === 'High' ? 'Avoid nitrogenous fertilizers; add dry mulch.' : 'Nitrogen levels are healthy.'
    });

    // Phosphorus Logic
    const pStat = p < 15 ? 'Low' : p > 40 ? 'High' : 'Optimal';
    score += pStat === 'Optimal' ? 20 : 10;
    nutrients.push({
      name: 'Phosphorus (P)',
      value: p,
      unit: 'mg/kg',
      status: pStat,
      color: pStat === 'Optimal' ? '#10b981' : pStat === 'Low' ? '#f59e0b' : '#ef4444',
      recommendation: pStat === 'Low' ? 'Apply DAP (Di-Ammonium Phosphate) or Bone Meal.' : pStat === 'High' ? 'Reduce phosphate input; could limit micronutrient uptake.' : 'Phosphorus levels are perfect.'
    });

    // Potassium Logic
    const kStat = k < 120 ? 'Low' : k > 250 ? 'High' : 'Optimal';
    score += kStat === 'Optimal' ? 20 : 10;
    nutrients.push({
      name: 'Potassium (K)',
      value: k,
      unit: 'mg/kg',
      status: kStat,
      color: kStat === 'Optimal' ? '#10b981' : kStat === 'Low' ? '#f59e0b' : '#ef4444',
      recommendation: kStat === 'Low' ? 'Add Muriate of Potash (MOP).' : kStat === 'High' ? 'High potassium interferes with Magnesium uptake.' : 'Potassium levels are balanced.'
    });

    // pH Logic
    const phStat = ph < 6 ? 'Low' : ph > 7.5 ? 'High' : 'Optimal'; // Low = Acidic, High = Alkaline
    score += phStat === 'Optimal' ? 20 : 10;
    nutrients.push({
      name: 'Soil pH',
      value: ph,
      unit: 'pH',
      status: phStat === 'Low' ? 'Low' : phStat === 'High' ? 'High' : 'Optimal',
      color: phStat === 'Optimal' ? '#10b981' : '#ef4444',
      recommendation: phStat === 'Low' ? 'Acidic: Add Agricultural Lime.' : phStat === 'High' ? 'Alkaline: Add Elemental Sulfur or Gypsum.' : 'Soil acidity is ideal.'
    });

    // Organic Matter Logic
    const omStat = om < 1 ? 'Low' : om > 3 ? 'High' : 'Optimal';
    score += omStat === 'Optimal' ? 20 : 10;
    nutrients.push({
      name: 'Organic Matter',
      value: om,
      unit: '%',
      status: omStat,
      color: omStat === 'Optimal' ? '#10b981' : omStat === 'Low' ? '#f59e0b' : '#ef4444',
      recommendation: omStat === 'Low' ? 'Add Compost, Green Manure, or Biochar.' : omStat === 'High' ? 'Very rich soil; maintain current management.' : 'Organic matter is sufficient.'
    });

    // Crop Suggestion Logic
    const suitedCrops = [];
    if (ph >= 6 && ph <= 7) suitedCrops.push('Wheat', 'Cotton');
    if (ph >= 5.5 && ph <= 6.5) suitedCrops.push('Rice', 'Potatoes');
    if (n > 30 && p > 20) suitedCrops.push('Corn (Maize)', 'Sugarcane');
    if (om > 2) suitedCrops.push('Soybeans', 'Organic Vegetables');
    if (suitedCrops.length === 0) suitedCrops.push('Hardy Millets', 'Mustard');

    setResult({
      score,
      nutrients,
      suitedCrops: [...new Set(suitedCrops)],
      overallAdvice: score > 80 ? "Your soil is in excellent condition for the next season." : "Soil needs specific amendments to reach maximum productivity."
    });
    setStep('report');
  };

  return (
    <div className="min-h-screen bg-[#0d1322] text-[#dde2f8] font-sans pb-20">
      {/* Background Ambience */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#10b981]/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#0566d9]/10 rounded-full blur-[150px]" />
      </div>

      <nav className="relative z-50 border-b border-[#3c4a42]/30 bg-[#0d1322]/80 backdrop-blur-xl h-20 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
           <Button variant="ghost" className="text-zinc-400 hover:text-white" onClick={() => {
             if (step === 'report') {
               setStep('input');
             } else if (testType) {
               setTestType(null);
             } else {
               router.back();
             }
           }}>
             <ChevronLeft className="w-5 h-5 mr-1" />
             Back
           </Button>
           <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
             <FlaskConical className="w-5 h-5 text-[#4edea3]" />
             Soil Intelligence Unit
           </h1>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 pt-12 relative z-10">
        <AnimatePresence mode="wait">
          {!testType ? (
            <motion.div
              key="selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl font-black text-white mb-4">Choose Test Method</h2>
                <p className="text-[#bbcabf] text-lg">Select how you want to analyze your soil</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Lab Test Option */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setTestType('lab')}
                  className="bg-[#151b2b]/60 backdrop-blur-xl border-2 border-[#3c4a42]/30 p-10 rounded-[2.5rem] shadow-2xl cursor-pointer hover:border-[#4edea3]/50 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#10b981]/5 rounded-bl-full blur-2xl group-hover:bg-[#10b981]/10 transition-colors" />
                  <div className="relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-[#10b981]/10 flex items-center justify-center mb-6 border border-[#10b981]/20">
                      <FlaskConical className="w-8 h-8 text-[#4edea3]" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">Laboratory Test</h3>
                    <p className="text-[#bbcabf] mb-6">Enter precise values from certified lab reports for accurate NPK, pH, and organic matter analysis.</p>
                    <div className="flex items-center gap-2 text-[#4edea3] font-bold text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      Most Accurate
                    </div>
                  </div>
                </motion.div>

                {/* Home Test Option */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setTestType('home')}
                  className="bg-[#151b2b]/60 backdrop-blur-xl border-2 border-[#3c4a42]/30 p-10 rounded-[2.5rem] shadow-2xl cursor-pointer hover:border-[#adc6ff]/50 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#0566d9]/5 rounded-bl-full blur-2xl group-hover:bg-[#0566d9]/10 transition-colors" />
                  <div className="relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-[#0566d9]/10 flex items-center justify-center mb-6 border border-[#0566d9]/20">
                      <Leaf className="w-8 h-8 text-[#adc6ff]" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">Home Test Kit</h3>
                    <p className="text-[#bbcabf] mb-6">Simple visual tests you can perform at home using basic materials to get quick soil insights.</p>
                    <div className="flex items-center gap-2 text-[#adc6ff] font-bold text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      Quick & Easy
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          ) : testType === 'home' ? (
            <motion.div
              key="home-test"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="mb-8">
                <h2 className="text-3xl font-black text-white mb-2">Home Soil Test Guide</h2>
                <p className="text-[#bbcabf]">Follow these simple tests to understand your soil health without lab equipment.</p>
              </div>

              <div className="space-y-6">
                {/* pH Test */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#adc6ff]" />
                    pH Test (Acidity/Alkalinity)
                  </h3>
                  <div className="space-y-4 text-[#bbcabf]">
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">1.</span>
                      <p>Take 2 soil samples in separate containers. Add vinegar to one - if it fizzes, soil is alkaline (pH &gt; 7).</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">2.</span>
                      <p>Add baking soda mixed with water to the other sample - if it fizzes, soil is acidic (pH &lt; 7).</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">3.</span>
                      <p>No fizzing in either? Your soil is neutral (pH ≈ 7), which is ideal for most crops.</p>
                    </div>
                  </div>
                </div>

                {/* Texture Test */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-[#4edea3]" />
                    Texture Test (Clay/Sand/Loam)
                  </h3>
                  <div className="space-y-4 text-[#bbcabf]">
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">1.</span>
                      <p>Take moist soil and try to form a ball. If it holds shape firmly, it's clay-rich (good water retention).</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">2.</span>
                      <p>If it crumbles easily and feels gritty, it's sandy (drains quickly, needs frequent watering).</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">3.</span>
                      <p>If it holds shape but breaks with gentle pressure, it's loamy (ideal balanced soil).</p>
                    </div>
                  </div>
                </div>

                {/* Drainage Test */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-[#0566d9]" />
                    Drainage Test
                  </h3>
                  <div className="space-y-4 text-[#bbcabf]">
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">1.</span>
                      <p>Dig a hole 30cm deep and fill it with water. Let it drain completely.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">2.</span>
                      <p>Fill it again and time how long it takes to drain. 1-3 hours = good drainage.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">3.</span>
                      <p>Less than 1 hour = too sandy (add compost). More than 4 hours = poor drainage (add sand/organic matter).</p>
                    </div>
                  </div>
                </div>

                {/* Earthworm Test */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Sprout className="w-5 h-5 text-[#10b981]" />
                    Organic Matter Test (Earthworm Count)
                  </h3>
                  <div className="space-y-4 text-[#bbcabf]">
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">1.</span>
                      <p>Dig a 30cm x 30cm x 30cm hole in moist soil and count earthworms.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">2.</span>
                      <p>10+ worms = excellent organic matter. 5-10 = good. Less than 5 = add compost/manure.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-[#4edea3] font-bold shrink-0">3.</span>
                      <p>More worms indicate healthy, nutrient-rich soil with good microbial activity.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-2xl p-6">
                <h4 className="text-[#adc6ff] font-bold mb-3 flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  Quick Recommendations Based on Home Tests
                </h4>
                <div className="space-y-2 text-sm text-[#bbcabf]">
                  <p>• <strong>Acidic soil (vinegar fizz)?</strong> Add lime or wood ash</p>
                  <p>• <strong>Alkaline soil (baking soda fizz)?</strong> Add sulfur or peat moss</p>
                  <p>• <strong>Sandy soil?</strong> Add compost and organic matter to retain water</p>
                  <p>• <strong>Clay soil?</strong> Add sand and compost to improve drainage</p>
                  <p>• <strong>Few earthworms?</strong> Add organic compost, avoid chemical fertilizers</p>
                </div>
              </div>

              <Button
                onClick={() => setTestType(null)}
                variant="outline"
                className="w-full h-14 border-zinc-700 bg-transparent text-white rounded-xl font-bold"
              >
                Back to Test Selection
              </Button>
            </motion.div>
          ) : step === 'input' ? (
            <motion.div 
               key="input"
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -20 }}
               className="space-y-8"
            >
              <div className="mb-8">
                <h2 className="text-3xl font-black text-white mb-2">Technical Analysis</h2>
                <p className="text-[#bbcabf]">Enter the values from your laboratory soil test report to generate an AI-assisted amendment plan.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Major Nutrients Card */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#10b981]/5 rounded-bl-full blur-2xl group-hover:bg-[#10b981]/10 transition-colors" />
                  <h3 className="text-sm font-bold text-[#4edea3] uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Droplets className="w-4 h-4" />
                    Major Nutrients (NPK)
                  </h3>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-xs font-semibold text-zinc-400 ml-1">NITROGEN (N) - mg/kg</label>
                       <Input 
                        placeholder="e.g. 35" 
                        type="number" 
                        value={formData.nitrogen} 
                        onChange={e => setFormData({...formData, nitrogen: e.target.value})}
                        className={`bg-[#0d1322] border-[#3c4a42] h-14 rounded-xl px-5 text-lg ${errors.nitrogen ? 'border-red-500' : ''}`} 
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-xs font-semibold text-zinc-400 ml-1">PHOSPHORUS (P) - mg/kg</label>
                       <Input 
                        placeholder="e.g. 22" 
                        type="number" 
                        value={formData.phosphorus} 
                        onChange={e => setFormData({...formData, phosphorus: e.target.value})}
                        className={`bg-[#0d1322] border-[#3c4a42] h-14 rounded-xl px-5 text-lg ${errors.phosphorus ? 'border-red-500' : ''}`} 
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-xs font-semibold text-zinc-400 ml-1">POTASSIUM (K) - mg/kg</label>
                       <Input 
                        placeholder="e.g. 180" 
                        type="number" 
                        value={formData.potassium} 
                        onChange={e => setFormData({...formData, potassium: e.target.value})}
                        className={`bg-[#0d1322] border-[#3c4a42] h-14 rounded-xl px-5 text-lg ${errors.potassium ? 'border-red-500' : ''}`} 
                       />
                    </div>
                  </div>
                </div>

                {/* Physical/Chemical Properties Card */}
                <div className="bg-[#151b2b]/60 backdrop-blur-xl border border-[#3c4a42]/30 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#0566d9]/5 rounded-bl-full blur-2xl group-hover:bg-[#0566d9]/10 transition-colors" />
                  <h3 className="text-sm font-bold text-[#adc6ff] uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Bio-Chemical Status
                  </h3>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-xs font-semibold text-zinc-400 ml-1">pH LEVEL (Acidity/Alkalinity)</label>
                       <Input 
                        placeholder="e.g. 6.5" 
                        type="number" 
                        step="0.1" 
                        value={formData.ph} 
                        onChange={e => setFormData({...formData, ph: e.target.value})}
                        className={`bg-[#0d1322] border-[#3c4a42] h-14 rounded-xl px-5 text-lg ${errors.ph ? 'border-red-500' : ''}`} 
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-xs font-semibold text-zinc-400 ml-1">ORGANIC MATTER (%)</label>
                       <Input 
                        placeholder="e.g. 1.8" 
                        type="number" 
                        step="0.1" 
                        value={formData.organicMatter} 
                        onChange={e => setFormData({...formData, organicMatter: e.target.value})}
                        className={`bg-[#0d1322] border-[#3c4a42] h-14 rounded-xl px-5 text-lg ${errors.organicMatter ? 'border-red-500' : ''}`} 
                       />
                    </div>
                    
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5 mt-4">
                      <p className="text-[10px] text-[#bbcabf] flex items-center gap-2 leading-relaxed">
                        <Info className="w-3 h-3 text-[#4edea3] shrink-0" />
                        Accurate detection depends on dry-sample testing at recognized state laboratories.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Button 
                onClick={analyzeSoil}
                className="w-full h-16 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-black text-xl rounded-2xl shadow-[0_10px_40px_rgba(16,185,129,0.3)] hover:scale-[1.01] transition-all transform active:scale-95 border-0"
              >
                Analyze Soil Health
                <ArrowRight className="ml-2 w-6 h-6" />
              </Button>
            </motion.div>
          ) : (
            <motion.div 
               key="report"
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 1.05 }}
               className="space-y-8"
            >
              {/* Score Header */}
              <div className="flex flex-col md:flex-row gap-8 items-center bg-gradient-to-br from-[#151b2b] to-[#0d1322] p-10 rounded-[3rem] border border-[#3c4a42]/30 shadow-3xl overflow-hidden relative">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-[#10b981]/5 rounded-full blur-3xl -z-10" />
                 
                 <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                       <circle cx="80" cy="80" r="70" stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="transparent" />
                       <motion.circle 
                          cx="80" cy="80" r="70" 
                          stroke="#10b981" 
                          strokeWidth="12" 
                          fill="transparent" 
                          strokeDasharray={440}
                          initial={{ strokeDashoffset: 440 }}
                          animate={{ strokeDashoffset: 440 - (440 * (result?.score || 0)) / 100 }}
                          transition={{ duration: 1.5, ease: "easeOut" }}
                          strokeLinecap="round"
                       />
                    </svg>
                    <div className="absolute text-center">
                       <span className="text-4xl font-black text-white">{result?.score}</span>
                       <span className="text-xs block text-zinc-500 font-bold uppercase">Index</span>
                    </div>
                 </div>

                 <div className="flex-1 text-center md:text-left">
                    <h2 className="text-4xl font-bold text-white mb-2">Soil Health Report</h2>
                    <p className="text-[#4edea3] font-mono mb-4 text-sm flex items-center justify-center md:justify-start gap-2">
                       <CheckCircle2 className="w-4 h-4" />
                       VERIFIED BY KRISHI AI- ENGINE
                    </p>
                    <p className="text-[#bbcabf] italic underline underline-offset-4 decoration-[#3c4a42]">
                       "{result?.overallAdvice}"
                    </p>
                 </div>
              </div>

              {/* Nutrient Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {result?.nutrients.map((nut, idx) => (
                    <motion.div 
                       key={idx}
                       initial={{ opacity: 0, y: 10 }}
                       animate={{ opacity: 1, y: 0 }}
                       transition={{ delay: idx * 0.1 }}
                    >
                       <div className="bg-[#151b2b]/60 border border-[#3c4a42]/30 p-6 rounded-3xl h-full flex flex-col justify-between group hover:border-white/20 transition-all">
                          <div>
                            <div className="flex justify-between items-start mb-4">
                               <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{nut.name}</span>
                               <div 
                                style={{ backgroundColor: `${nut.color}20`, color: nut.color, borderColor: `${nut.color}40` }}
                                className="px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-tighter"
                               >
                                  {nut.status}
                               </div>
                            </div>
                            <div className="flex items-baseline gap-1 mb-3">
                               <span className="text-2xl font-black text-white">{nut.value}</span>
                               <span className="text-xs text-zinc-500">{nut.unit}</span>
                            </div>
                          </div>
                          
                          <div className="mt-4 p-3 bg-white/5 rounded-xl text-[11px] leading-relaxed text-[#bbcabf] border border-white/5 italic">
                             {nut.recommendation}
                          </div>
                       </div>
                    </motion.div>
                 ))}
              </div>

              {/* Crop Recommendations */}
              <div className="bg-[#151b2b]/60 border border-[#3c4a42]/30 p-10 rounded-[2.5rem] relative overflow-hidden">
                 <div className="absolute bottom-0 right-0 opacity-10">
                    <Search className="w-40 h-40" />
                 </div>
                 <h3 className="text-xl font-bold text-white mb-8 flex items-center gap-2">
                    <Sprout className="w-6 h-6 text-[#10b981]" />
                    Best Suited for the Following
                 </h3>
                 
                 <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {result?.suitedCrops.map((crop, i) => (
                       <motion.div 
                          key={i} 
                          whileHover={{ scale: 1.05 }}
                          className="bg-[#0d1322] border border-[#3c4a42]/50 p-4 rounded-2xl flex items-center gap-3 shadow-lg"
                       >
                          <div className="w-8 h-8 rounded-full bg-[#10b981]/10 flex items-center justify-center text-xs font-bold text-[#4edea3]">
                             #{i+1}
                          </div>
                          <span className="font-bold text-sm">{crop}</span>
                       </motion.div>
                    ))}
                 </div>
              </div>

              <div className="flex gap-4">
                <Button 
                  onClick={() => setStep('input')}
                  variant="outline"
                  className="flex-1 h-14 border-zinc-700 bg-transparent text-white rounded-xl font-bold"
                >
                  New Analysis
                </Button>
                <Button 
                  className="flex-1 h-14 bg-[#242a3a] text-white border border-[#3c4a42] rounded-xl font-bold flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Find Local Fertilizers
                </Button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
