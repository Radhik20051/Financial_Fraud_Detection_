import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain, Shield, AlertTriangle, Activity, Fingerprint,
  ChevronRight, X, Zap, Eye, TrendingUp, Lock, Globe,
  BarChart3, Target, Cpu, Sparkles, Network, ArrowRight,
  Terminal, Search, Database, Layers, User, DollarSign
} from "lucide-react";
import { 
  TiltCard, MagneticButton, GlowBorder, AnimatedCounter, RippleButton 
} from "@/components/ui/premium-interactions";

const MOCK_TRANSACTIONS = [
  {
    id: "TXN-8F4A2C",
    sender: "Alice Kapoor",
    receiver: "Bob Sharma",
    amount: 4500,
    timestamp: "2026-04-10T14:32:00",
    riskScore: 12,
    status: "safe" as const,
    features: [
      { name: "Neural Velocity", value: 0.08, impact: "low" as const },
      { name: "Pattern Variance", value: 0.12, impact: "low" as const },
      { name: "Geo Topology", value: 0.95, impact: "low" as const },
      { name: "Biometric Hash", value: 0.98, impact: "low" as const },
    ],
    reason: "Normal peer-to-peer transfer within known network topology.",
  },
  {
    id: "TXN-3E9B7D",
    sender: "Raj Patel",
    receiver: "Unknown Entity",
    amount: 89000,
    timestamp: "2026-04-10T14:28:00",
    riskScore: 87,
    status: "fraud" as const,
    features: [
      { name: "Neural Velocity", value: 0.92, impact: "critical" as const },
      { name: "Pattern Variance", value: 0.88, impact: "critical" as const },
      { name: "Geo Topology", value: 0.15, impact: "high" as const },
      { name: "Biometric Hash", value: 0.22, impact: "high" as const },
    ],
    reason: "Anomalous high-value transfer to unverified endpoint. Velocity spike detected with geo-inconsistent device.",
  },
  {
    id: "TXN-7C1D5E",
    sender: "Priya Singh",
    receiver: "Amazon Pay",
    amount: 2100,
    timestamp: "2026-04-10T14:25:00",
    riskScore: 34,
    status: "suspicious" as const,
    features: [
      { name: "Neural Velocity", value: 0.45, impact: "medium" as const },
      { name: "Pattern Variance", value: 0.22, impact: "low" as const },
      { name: "Geo Topology", value: 0.78, impact: "low" as const },
      { name: "Biometric Hash", value: 0.55, impact: "medium" as const },
    ],
    reason: "Moderate velocity anomaly with new device fingerprint. Monitoring engaged.",
  },
];

type ImpactLevel = "low" | "medium" | "high" | "critical";

const impactColor: Record<ImpactLevel, string> = {
  low: "#00FF94",
  medium: "#00D6FF",
  high: "#FFA500",
  critical: "#FF3B3B",
};

const statusConfig = {
  safe: { label: "SECURED", color: "#00FF94", bg: "rgba(0,255,148,0.05)", border: "rgba(0,255,148,0.15)", icon: Shield },
  suspicious: { label: "FLAGGED", color: "#FFA500", bg: "rgba(255,165,0,0.05)", border: "rgba(255,165,0,0.15)", icon: Eye },
  fraud: { label: "BLOCKED", color: "#FF3B3B", bg: "rgba(255,59,59,0.05)", border: "rgba(255,59,59,0.15)", icon: AlertTriangle },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { duration: 0.7, ease: [0.23, 1, 0.32, 1] }
  }
};

export default function AIEnginePage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "safe" | "suspicious" | "fraud">("all");

  const filtered = useMemo(() => {
    if (filter === "all") return MOCK_TRANSACTIONS;
    return MOCK_TRANSACTIONS.filter((t) => t.status === filter);
  }, [filter]);

  const selectedTx = MOCK_TRANSACTIONS.find((t) => t.id === selected);

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-10 pb-20"
    >
      {/* ─── Neural Header Section ─── */}
      <motion.div variants={itemVariants} className="relative">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
        
        <GlowBorder color="#0050FF" className="overflow-hidden">
          <div className="glass-hero p-10 lg:p-14 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="space-y-6 relative z-10 text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-4">
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-[#00D6FF] flex items-center justify-center shadow-[0_10px_30px_rgba(0,80,255,0.3)]">
                  <Brain className="h-7 w-7 text-white" />
                </div>
                <div className="text-left">
                   <span className="text-[10px] uppercase tracking-[0.4em] font-black text-white/20">Neural Engine v4.2</span>
                   <h1 className="text-4xl lg:text-5xl font-black tracking-tighter text-white uppercase leading-none">Intelligence <span className="gradient-text">Core</span></h1>
                </div>
              </div>
              <p className="text-white/40 text-sm font-medium max-w-xl leading-relaxed">
                Explainable AI (XAI) processing at scale. Our heuristic models decompose complex 
                transaction vectors into human-readable insights with 99.8% biometric precision.
              </p>
              
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6">
                {[
                  { label: "Accuracy", val: "99.8%", icon: Target },
                  { label: "Latency", val: "1.2ms", icon: Zap },
                  { label: "Sync", val: "Live", icon: Globe }
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/5">
                    <s.icon className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{s.label}:</span>
                    <span className="text-[10px] font-bold text-white">{s.val}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-4 w-full lg:w-auto relative z-10">
               <div className="flex items-center gap-4 px-8 py-5 rounded-[32px] bg-[#00D278]/5 border border-[#00D278]/20 text-[#00D278]">
                 <div className="h-2 w-2 rounded-full bg-[#00D278] shadow-[0_0_15px_#00D278]" />
                 <span className="text-[11px] font-black uppercase tracking-[0.3em]">Heuristic Guard: Enabled</span>
               </div>
               <MagneticButton strength={0.1}>
                 <button className="w-full lg:w-64 h-20 rounded-[32px] bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] transition-all text-[10px] font-black uppercase tracking-[0.4em] text-white/30 hover:text-white flex items-center justify-center gap-3">
                   Force Recalibration
                   <Sparkles className="h-4 w-4" />
                 </button>
               </MagneticButton>
            </div>
          </div>
        </GlowBorder>
      </motion.div>

      {/* ─── Main Neural Workspace ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        
        {/* Transaction Flow Scanner */}
        <motion.div variants={itemVariants} className="xl:col-span-5 space-y-6">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
               <Network className="h-5 w-5 text-primary" />
               <h3 className="text-[11px] uppercase tracking-[0.5em] font-black text-white/40">Vector Stream</h3>
            </div>
            
            <div className="flex p-1 bg-white/[0.02] border border-white/5 rounded-2xl gap-1">
              {["all", "safe", "fraud"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f as any)}
                  className={`px-4 py-2 rounded-xl text-[9px] uppercase tracking-[0.1em] font-black transition-all ${
                    filter === f ? "bg-white text-black" : "text-white/20 hover:text-white/40"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filtered.map((tx, i) => {
              const sc = statusConfig[tx.status];
              const StatusIcon = sc.icon;
              const isSelected = selected === tx.id;
              
              return (
                <motion.div
                  key={tx.id}
                  whileHover={{ x: 8, scale: 1.01 }}
                  onClick={() => setSelected(isSelected ? null : tx.id)}
                  className={`group relative rounded-[32px] p-7 cursor-pointer transition-all duration-500 border overflow-hidden ${
                    isSelected 
                      ? "bg-white/[0.04] border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.3)]" 
                      : "bg-white/[0.01] border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1 opacity-20" style={{ background: sc.color }} />
                  
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-5">
                      <div className="h-14 w-14 rounded-2xl flex items-center justify-center relative overflow-hidden" style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
                         <StatusIcon className="h-6 w-6 relative z-10" style={{ color: sc.color }} />
                         {isSelected && <div className="absolute inset-0 bg-white/10 animate-pulse" />}
                      </div>
                      <div>
                        <p className="text-[12px] font-black text-white uppercase tracking-wider">{tx.sender}</p>
                        <div className="flex items-center gap-3 mt-1.5 opacity-30">
                          <span className="text-[9px] uppercase tracking-[0.2em] font-black">ID: {tx.id}</span>
                          <div className="h-1 w-1 rounded-full bg-white" />
                          <span className="text-[9px] font-bold">₹{tx.amount.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                       <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: sc.color }}>{sc.label}</span>
                       <div className="flex items-center gap-2 justify-end mt-1">
                          <span className="text-[10px] font-black text-white/40">SCORE</span>
                          <span className="text-xl font-black text-white tracking-tighter" style={{ color: sc.color }}>{tx.riskScore}</span>
                       </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                       <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${tx.riskScore}%` }}
                        className="h-full rounded-full" 
                        style={{ background: sc.color, boxShadow: `0 0 10px ${sc.color}40` }} 
                       />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Neural Analysis Detail Panel */}
        <motion.div variants={itemVariants} className="xl:col-span-7">
          <AnimatePresence mode="wait">
            {selectedTx ? (
              <motion.div
                key={selectedTx.id}
                initial={{ opacity: 0, x: 20, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -20, scale: 1.02 }}
                className="space-y-8"
              >
                {/* ─── Risk Profile Card ─── */}
                <TiltCard intensity={5}>
                  <GlowBorder color={statusConfig[selectedTx.status].color} className="rounded-[40px]">
                    <div className="p-10 lg:p-14 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[100px] -mr-32 -mt-32" />
                      
                      <div className="flex items-start justify-between relative z-10 mb-12">
                        <div className="space-y-2">
                           <span className="text-[10px] uppercase tracking-[0.4em] font-black text-white/20">Vector Analysis Case</span>
                           <h2 className="text-4xl font-black tracking-tighter text-white uppercase">{selectedTx.id}</h2>
                        </div>
                        <div className="h-20 w-20 rounded-[28px] border border-white/5 bg-white/[0.02] flex items-center justify-center">
                           <Target className="h-8 w-8 text-primary" />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
                        <div className="space-y-6">
                           <div className="flex flex-col gap-1">
                              <span className="text-[10px] font-black uppercase text-white/20 tracking-widest">Neural Confidence Index</span>
                              <div className="flex items-baseline gap-3">
                                 <span className="text-7xl font-black tracking-tighter text-white">
                                   <AnimatedCounter value={selectedTx.riskScore} />
                                 </span>
                                 <span className="text-xl font-bold text-white/20 uppercase tracking-[0.2em]">Risk / 100</span>
                              </div>
                           </div>
                           <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden relative">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${selectedTx.riskScore}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className="h-full rounded-full" 
                                style={{ background: statusConfig[selectedTx.status].color, boxShadow: `0 0 20px ${statusConfig[selectedTx.status].color}60` }} 
                              />
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                           {[
                             { label: "Sender Node", val: selectedTx.sender, icon: User },
                             { label: "Target Node", val: selectedTx.receiver, icon: Shield },
                             { label: "Volume", val: `₹${selectedTx.amount.toLocaleString()}`, icon: DollarSign },
                             { label: "Time Sector", val: "14:32:00", icon: Activity }
                           ].map((item, i) => (
                             <div key={i} className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                               <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">{item.label}</span>
                               <p className="text-[11px] font-bold text-white truncate">{item.val}</p>
                             </div>
                           ))}
                        </div>
                      </div>
                    </div>
                  </GlowBorder>
                </TiltCard>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="glass-card-float p-10 rounded-[40px] border border-white/5 space-y-8">
                    <div className="flex items-center gap-4">
                       <div className="h-10 w-10 rounded-xl bg-white/[0.03] flex items-center justify-center">
                          <BarChart3 className="h-5 w-5 text-primary" />
                       </div>
                       <h3 className="text-[11px] uppercase tracking-[0.4em] font-black text-white">Feature Variance</h3>
                    </div>
                    
                    <div className="space-y-6">
                      {selectedTx.features.map((f, i) => (
                        <div key={i} className="space-y-2">
                           <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                              <span className="text-white/40">{f.name}</span>
                              <span style={{ color: impactColor[f.impact] }}>{f.impact}</span>
                           </div>
                           <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${f.value * 100}%` }}
                                className="h-full rounded-full" 
                                style={{ background: impactColor[f.impact] }} 
                              />
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card-float p-10 rounded-[40px] border border-white/5 flex flex-col justify-between">
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-white/[0.03] flex items-center justify-center">
                            <Sparkles className="h-5 w-5 text-[#A855F7]" />
                        </div>
                        <h3 className="text-[11px] uppercase tracking-[0.4em] font-black text-white">Neural Reasoning</h3>
                      </div>
                      <p className="text-white/40 text-sm leading-relaxed font-medium italic">
                        "{selectedTx.reason}"
                      </p>
                    </div>

                    <div className="pt-10 flex flex-wrap gap-4">
                       <div className="px-4 py-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2">
                          <Lock className="h-3 w-3 text-white/20" />
                          <span className="text-[9px] font-black uppercase text-white/20">SHA-256 Verified</span>
                       </div>
                       <div className="px-4 py-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2">
                          <Layers className="h-3 w-3 text-white/20" />
                          <span className="text-[9px] font-black uppercase text-white/20">Layer-7 Sync</span>
                       </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full min-h-[600px] flex flex-col items-center justify-center text-center p-12 glass-card-float rounded-[48px] border border-white/5 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-radial from-primary/5 to-transparent pointer-events-none" />
                <motion.div 
                  animate={{ scale: [1, 1.1, 1], rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="h-48 w-48 rounded-full border border-dashed border-white/10 flex items-center justify-center mb-10 relative"
                >
                   <div className="h-32 w-32 rounded-full border border-white/5 flex items-center justify-center">
                     <Brain className="h-12 w-12 text-white/10" />
                   </div>
                   <div className="absolute top-0 h-4 w-4 rounded-full bg-primary/20 blur-md" />
                </motion.div>
                
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">Neural Vector Standby</h3>
                <p className="text-white/20 text-sm font-medium max-w-[320px] leading-relaxed">
                  Select a transaction vector from the stream to decompose its neural signature and visualize heuristic importance.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
}
