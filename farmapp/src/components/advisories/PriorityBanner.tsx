import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Droplets, ThermometerSun } from 'lucide-react';
import { useState, useEffect } from 'react';

interface PriorityBannerProps {
    alert: {
        id: string;
        priority: 'HIGH' | 'MEDIUM' | 'LOW';
        type: 'IRRIGATION' | 'CHEMISTRY' | 'HEAT_STRESS';
        message: string;
        actionRequired: boolean;
    } | null;
}

export function PriorityBanner({ alert }: PriorityBannerProps) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (alert) {
            setVisible(true);
            const timer = setTimeout(() => setVisible(false), 30000); // auto-dismiss in 30s
            return () => clearTimeout(timer);
        }
    }, [alert]);

    if (!alert || !visible) return null;

    const getStyles = () => {
        if (alert.type === 'IRRIGATION') return 'bg-orange-500/20 border-orange-500/50 text-orange-400';
        if (alert.type === 'HEAT_STRESS') return 'bg-red-500/20 border-red-500/50 text-red-400';
        return 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400';
    };

    const getIcon = () => {
        if (alert.type === 'IRRIGATION') return <Droplets className="w-6 h-6 animate-bounce" />;
        if (alert.type === 'HEAT_STRESS') return <ThermometerSun className="w-6 h-6 animate-pulse" />;
        return <AlertTriangle className="w-6 h-6" />;
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className={`fixed bottom-4 left-4 right-4 md:left-auto md:w-96 p-4 rounded-2xl border backdrop-blur-xl shadow-2xl z-[999] flex items-start gap-4 ${getStyles()}`}
            >
                <div className="p-2 rounded-xl bg-black/20">
                    {getIcon()}
                </div>
                <div className="flex-1">
                    <h4 className="font-extrabold text-sm uppercase tracking-wider mb-1">{alert.priority} PRIORITY</h4>
                    <p className="text-sm font-medium">{alert.message}</p>
                    {alert.actionRequired && (
                        <button className="mt-3 w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold transition-all">
                            ACKNOWLEDGE & TRIGGER ACTION
                        </button>
                    )}
                </div>
                <button onClick={() => setVisible(false)} className="text-white/50 hover:text-white">✕</button>
            </motion.div>
        </AnimatePresence>
    );
}
