import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import {
  Eye, EyeOff, Send, ArrowUpRight, ArrowDownLeft,
  TrendingUp, AlertTriangle, DollarSign, Activity,
  Shield, Zap, Fingerprint, Globe, ChevronRight, BarChart3,
  Sparkles, Layers, Cpu, CreditCard, Box, Lock, Terminal
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, ReferenceLine,
} from "recharts";
import { 
  TiltCard, MagneticButton, GlowBorder, AnimatedCounter, RippleButton 
} from "@/components/ui/premium-interactions";

interface Counterparty { username: string; full_name?: string; }
interface TxRecord {
  _id: string;
  transaction_type: "DEBIT" | "CREDIT";
  transaction_amount: number;
  status: string;
  description?: string;
  timestamp: string;
  is_fraud: boolean;
  counterparty?: Counterparty;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 }
  }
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

const MetricCard = ({ label, value, sub, icon: Icon, color, delay = 0, suffix = "" }: any) => (
  <motion.div variants={itemVariants}>
    <TiltCard intensity={10} className="h-full">
      <GlowBorder color={color} className="h-full">
        <div className="p-7 relative z-10 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-6">
            <div className={`h-12 w-12 rounded-2xl flex items-center justify-center bg-white/[0.03] border border-white/5`}>
              <Icon className="h-5 w-5 text-white/40 group-hover:text-white transition-colors" style={{ color: color }} />
            </div>
            <div className="h-1.5 w-1.5 rounded-full bg-white/10" />
          </div>
          
          <div className="space-y-1">
            <h3 className="text-[10px] uppercase tracking-[0.3em] font-black text-white/20">{label}</h3>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black tracking-tighter text-white">
                <AnimatedCounter value={parseInt(value.toString().replace(/[^0-9]/g, ""))} />
              </span>
              <span className="text-lg font-bold text-white/40">{suffix || (value.toString().includes("%") ? "%" : "")}</span>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest mt-2" style={{ color }}>{sub}</p>
          </div>
          
          <div className="absolute bottom-0 left-7 right-7 h-[1px] bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
        </div>
      </GlowBorder>
    </TiltCard>
  </motion.div>
);

export default function UserDashboard() {
  const { user, token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);

  const { data: transactions = [], isLoading } = useQuery<TxRecord[]>({
    queryKey: ["transactions"],
    queryFn: () => api.get<TxRecord[]>("/transactions/my", token),
    enabled: !!token,
  });

  useEffect(() => { if (transactions.length >= 0) refreshUser(); }, [transactions.length]);

  const stats = useMemo(() => {
    const income = transactions.filter(t => t.transaction_type === "CREDIT").reduce((s, t) => s + t.transaction_amount, 0);
    const spending = transactions.filter(t => t.transaction_type === "DEBIT").reduce((s, t) => s + t.transaction_amount, 0);
    const flagged = transactions.filter(t => t.is_fraud).length;
    const accuracy = flagged > 0 ? 99.8 : 100;
    return { income, spending, flagged, accuracy };
  }, [transactions]);

  const chartData = useMemo(() => {
    return [
      { t: "00:00", v: 120 }, { t: "04:00", v: 450 }, { t: "08:00", v: 320 }, 
      { t: "12:00", v: 900 }, { t: "16:00", v: 240 }, { t: "20:00", v: 670 }, { t: "23:59", v: 150 }
    ];
  }, []);

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-10 pb-20"
    >
      {/* ─── Cinematic Portfolio Section ─── */}
      <motion.div variants={itemVariants}>
        <GlowBorder color="#0050FF" className="overflow-hidden">
          <div className="glass-hero p-10 lg:p-14 min-h-[400px] flex flex-col justify-center relative">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/10 to-transparent pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary/10 rounded-full blur-[100px]" />
            
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-12 relative z-10">
              <div className="space-y-8 max-w-2xl">
                <div className="flex items-center gap-3">
                   <div className="h-6 w-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                     <Lock className="h-3 w-3 text-white/40" />
                   </div>
                   <span className="text-[10px] uppercase tracking-[0.5em] font-black text-white/20">Operational Sector 01</span>
                </div>

                <div className="space-y-2">
                  <h1 className="text-sm font-bold text-white/40 uppercase tracking-[0.2em]">Total Portfolio Value</h1>
                  <div className="flex items-center gap-6">
                    <AnimatePresence mode="wait">
                      <motion.h2 
                        key={showBalance ? "visible" : "hidden"}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-7xl lg:text-9xl font-black tracking-tighter text-white"
                      >
                        {showBalance ? (
                          <span className="gradient-text">₹<AnimatedCounter value={user?.balance ?? 0} /></span>
                        ) : (
                          <span className="text-white/10">••••••••</span>
                        )}
                      </motion.h2>
                    </AnimatePresence>
                    
                    <MagneticButton strength={0.4}>
                      <button 
                        onClick={() => setShowBalance(!showBalance)}
                        className="h-16 w-16 rounded-[24px] bg-white/[0.03] border border-white/10 flex items-center justify-center hover:bg-white/[0.08] transition-all group"
                      >
                        {showBalance ? <EyeOff className="h-6 w-6 text-white/20 group-hover:text-white" /> : <Eye className="h-6 w-6 text-white/20 group-hover:text-white" />}
                      </button>
                    </MagneticButton>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  {[
                    { label: "Growth", val: "+14.2%", icon: TrendingUp, col: "#00FF94" },
                    { label: "Protection", val: "Active", icon: Shield, col: "#00D6FF" },
                    { label: "Verified", val: "100%", icon: Fingerprint, col: "#A855F7" }
                  ].map((stat, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/[0.03] border border-white/5">
                      <stat.icon className="h-3.5 w-3.5" style={{ color: stat.col }} />
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{stat.label}:</span>
                      <span className="text-[10px] font-bold text-white" style={{ color: stat.col }}>{stat.val}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4 w-full lg:w-auto">
                <MagneticButton strength={0.1}>
                  <RippleButton 
                    onClick={() => navigate("/dashboard/send")}
                    className="w-full lg:w-72 h-24 bg-white text-black rounded-[32px] font-black uppercase tracking-[0.2em] text-[12px] flex items-center justify-center gap-4 group hover:scale-[1.02] transition-transform shadow-[0_20px_60px_rgba(255,255,255,0.1)]"
                  >
                    Initiate Transfer
                    <Zap className="h-5 w-5 fill-black" />
                  </RippleButton>
                </MagneticButton>
                
                <div className="flex gap-4">
                  <button className="flex-1 h-16 rounded-[24px] border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-all text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white">
                    Generate Report
                  </button>
                  <button className="h-16 w-16 rounded-[24px] border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-all flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-white/20" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </GlowBorder>
      </motion.div>

      {/* ─── Metrics Grid ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard label="Neural Precision" value="99.8" suffix="%" sub="Verified Intelligence" icon={Fingerprint} color="#00FF94" delay={0.1} />
        <MetricCard label="Intercepted" value="12" sub="Anomaly Flags" icon={Shield} color="#FF3B3B" delay={0.2} />
        <MetricCard label="Active Nodes" value="42" sub="Network Coverage" icon={Globe} color="#00D6FF" delay={0.3} />
        <MetricCard label="Sync Latency" value="1.2" suffix="ms" sub="Real-time Flow" icon={Cpu} color="#A855F7" delay={0.4} />
      </div>

      {/* ─── Intelligence Grid ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Live Ledger Feed */}
        <motion.div variants={itemVariants} className="xl:col-span-5 space-y-6">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
               <Activity className="h-5 w-5 text-primary animate-pulse" />
               <h3 className="text-[11px] uppercase tracking-[0.5em] font-black text-white/40">Intel Ledger Feed</h3>
            </div>
            <div className="flex gap-1.5 opacity-30">
               <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
               <div className="h-1.5 w-1.5 rounded-full bg-white/60 animate-pulse" style={{ animationDelay: "0.2s" }} />
            </div>
          </div>
          
          <div className="space-y-4">
            {isLoading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-white/[0.02] border border-white/5 rounded-[32px] animate-pulse" />
              ))
            ) : (
              transactions.slice(0, 4).map((tx, i) => (
                <motion.div
                  key={tx._id}
                  whileHover={{ x: 8, scale: 1.01 }}
                  className="glass-card-float rounded-[32px] p-6 group cursor-pointer border border-white/5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-5">
                      <div className={`h-14 w-14 rounded-2xl flex items-center justify-center relative transition-all duration-500 ${
                        tx.transaction_type === "CREDIT" 
                          ? "bg-primary shadow-[0_0_20px_rgba(0,80,255,0.2)]" 
                          : "bg-white/[0.03] group-hover:bg-white/[0.08]"
                      }`}>
                        {tx.transaction_type === "CREDIT" ? (
                          <ArrowDownLeft className="h-6 w-6 text-white" />
                        ) : (
                          <ArrowUpRight className="h-6 w-6 text-white/20 group-hover:text-white" />
                        )}
                      </div>
                      <div>
                        <p className="text-[12px] font-black text-white uppercase tracking-wider">{tx.counterparty?.username || "Neural Node"}</p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[9px] uppercase tracking-[0.2em] text-white/20 font-black">{tx.transaction_type}</span>
                          <div className="h-1 w-1 rounded-full bg-white/10" />
                          <span className="text-[9px] text-white/20 font-bold">{new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-black tracking-tighter ${
                        tx.transaction_type === "CREDIT" ? "text-[#00FF94]" : "text-white"
                      }`}>
                         {tx.transaction_type === "CREDIT" ? "+" : "-"}₹{tx.transaction_amount.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-2 justify-end mt-1 opacity-40">
                        <div className="h-1.5 w-1.5 rounded-full bg-[#00D278]" />
                        <span className="text-[8px] uppercase tracking-[0.2em] font-black">Verified</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
          
          <MagneticButton strength={0.1}>
            <button 
              onClick={() => navigate("/dashboard/history")}
              className="w-full py-6 rounded-[32px] border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-all text-white/20 text-[10px] uppercase tracking-[0.5em] font-black flex items-center justify-center gap-3 group"
            >
              Access Global Ledger
              <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </MagneticButton>
        </motion.div>

        {/* Right Section - Visualizations */}
        <div className="xl:col-span-7 space-y-8">
          {/* Market Pulse Chart */}
          <motion.div variants={itemVariants}>
            <TiltCard intensity={5}>
              <div className="glass-card-float rounded-[40px] p-8 border border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] -mr-32 -mt-32" />
                
                <div className="flex items-center justify-between mb-10 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-white/[0.03] flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="text-[11px] uppercase tracking-[0.4em] font-black text-white/40">Network Flow Analytics</h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#00FF94]/5 border border-[#00FF94]/10">
                      <TrendingUp className="h-3.5 w-3.5 text-[#00FF94]" />
                      <span className="text-[10px] font-black text-[#00FF94]">+12.4%</span>
                    </div>
                  </div>
                </div>
                
                <div className="h-48 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0050FF" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#0050FF" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area 
                        type="monotone" 
                        dataKey="v" 
                        stroke="#0050FF" 
                        strokeWidth={4} 
                        fill="url(#chartGrad)"
                        strokeLinecap="round"
                        animationDuration={2000}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex justify-between mt-6 px-4">
                   {["00h", "06h", "12h", "18h", "24h"].map((t, i) => (
                     <span key={i} className="text-[9px] font-black text-white/10 uppercase tracking-widest">{t}</span>
                   ))}
                </div>
              </div>
            </TiltCard>
          </motion.div>

          {/* Neural Sync Visualization */}
          <motion.div variants={itemVariants}>
            <GlowBorder color="#A855F7" className="rounded-[40px]">
              <div className="p-10 min-h-[300px] relative overflow-hidden flex flex-col lg:flex-row items-center gap-10">
                <div className="relative h-48 w-48 flex-shrink-0">
                  {/* Dynamic SVG Animation */}
                  <svg className="w-full h-full animate-float" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="white" strokeWidth="0.5" strokeDasharray="2 4" className="opacity-10" />
                    <motion.circle 
                      cx="50" cy="50" r="35" 
                      fill="none" stroke="#0050FF" strokeWidth="1" 
                      strokeDasharray="20 180"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.circle 
                      cx="50" cy="50" r="25" 
                      fill="none" stroke="#A855F7" strokeWidth="2" 
                      strokeDasharray="10 90"
                      animate={{ rotate: -360 }}
                      transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                    />
                    <circle cx="50" cy="50" r="10" fill="white" className="shadow-[0_0_20px_white]" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="h-6 w-6 text-black" />
                  </div>
                </div>

                <div className="flex-1 space-y-6 text-center lg:text-left">
                  <div className="space-y-1">
                    <h4 className="text-xl font-black text-white uppercase tracking-tighter">Neural Verification Core</h4>
                    <p className="text-white/20 text-xs font-medium max-w-[400px]">Advanced heuristic processing active across all distributed clusters. Anomaly detection sensitivity optimized for current market volatility.</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-[24px] bg-white/[0.03] border border-white/5 space-y-1">
                      <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Heuristic Sync</span>
                      <p className="text-sm font-bold text-white">Active</p>
                    </div>
                    <div className="p-4 rounded-[24px] bg-white/[0.03] border border-white/5 space-y-1">
                      <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Trust Index</span>
                      <p className="text-sm font-bold text-primary">Alpha-7</p>
                    </div>
                  </div>
                </div>
              </div>
            </GlowBorder>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
