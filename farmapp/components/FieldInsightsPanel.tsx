"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Leaf, Droplets, Activity, Cpu, Zap } from "lucide-react";

export interface FieldInsight {
  id: string;
  name: string;
  healthScore: number;
  soilMoisture: number;
  ndvi: number;
  recommendation: string;
  riskLevel: "Low" | "Medium" | "High";
}

interface Props {
  insight: FieldInsight | null;
  onClose: () => void;
}

const riskColor = {
  Low: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  Medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  High: "text-red-400 bg-red-500/10 border-red-500/30",
};

export default function FieldInsightsPanel({ insight, onClose }: Props) {
  return (
    <AnimatePresence>
      {insight && (
        <motion.div
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="absolute top-4 right-4 z-[1000] w-72 bg-[#0d1322]/95 backdrop-blur-md border border-[#3c4a42]/60 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[#3c4a42]/50 bg-[#151b2b]/80">
            <div className="flex items-center gap-2">
              <Leaf className="w-4 h-4 text-[#4edea3]" />
              <span className="font-bold text-white text-sm">{insight.name}</span>
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4">
            {/* Health Score */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Health Score</span>
                <span className="text-[#4edea3] font-mono font-bold">{insight.healthScore}%</span>
              </div>
              <div className="h-1.5 w-full bg-[#1e293b] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${insight.healthScore}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-[#10b981] to-[#4edea3] rounded-full"
                />
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#151b2b] rounded-xl p-3 border border-[#3c4a42]/40">
                <div className="flex items-center gap-1.5 mb-1">
                  <Droplets className="w-3 h-3 text-blue-400" />
                  <span className="text-[10px] text-zinc-400 uppercase">Moisture</span>
                </div>
                <span className="text-white font-mono font-bold text-lg">{insight.soilMoisture}%</span>
              </div>
              <div className="bg-[#151b2b] rounded-xl p-3 border border-[#3c4a42]/40">
                <div className="flex items-center gap-1.5 mb-1">
                  <Cpu className="w-3 h-3 text-emerald-400" />
                  <span className="text-[10px] text-zinc-400 uppercase">NDVI</span>
                </div>
                <span className="text-[#4edea3] font-mono font-bold text-lg">{insight.ndvi}</span>
              </div>
            </div>

            {/* Risk Level */}
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-bold ${riskColor[insight.riskLevel]}`}>
              <Activity className="w-4 h-4" />
              Risk Level: {insight.riskLevel}
            </div>

            {/* AI Recommendation */}
            <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Zap className="w-3 h-3 text-[#adc6ff]" />
                <span className="text-[10px] text-[#adc6ff] font-bold uppercase tracking-wider">AI Recommendation</span>
              </div>
              <p className="text-xs text-[#bbcabf] leading-relaxed">{insight.recommendation}</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
