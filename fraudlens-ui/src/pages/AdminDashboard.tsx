import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "@/components/shared/GlassCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { AnimatedCounter } from "@/components/shared/AnimatedCounter";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, TrendingDown, Users, AlertTriangle, DollarSign, Download,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";

const chartTooltip = { background: "hsl(232, 25%, 14%)", border: "1px solid hsl(232, 20%, 22%)", borderRadius: "8px", color: "#f1f5f9" };

interface StatsData {
  totalTransactions: number;
  fraudCount: number;
  totalVolume: number;
  activeUsers: number;
  barData: { day: string; normal: number; fraud: number }[];
  fraudTypes: { name: string; value: number; color?: string }[];
  lineData: { date: string; vol: number }[];
  transactions: AdminTx[];
}

interface AdminTx {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  date: string;
  status: string;
  is_fraud: boolean;
  anomalies: string[];
}

const FRAUD_COLORS: Record<string, string> = {
  Velocity: "hsl(0, 84%, 60%)",
  "Geo Anomaly": "hsl(38, 92%, 50%)",
  Device: "hsl(239, 84%, 67%)",
  Ring: "hsl(258, 90%, 66%)",
  Star: "hsl(160, 84%, 39%)",
};

const DEFAULT_BAR = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => ({ day: d, normal: 0, fraud: 0 }));
const DEFAULT_PIE = [
  { name: "Velocity", value: 35, color: "hsl(0, 84%, 60%)" },
  { name: "Geo Anomaly", value: 25, color: "hsl(38, 92%, 50%)" },
  { name: "Device", value: 20, color: "hsl(239, 84%, 67%)" },
  { name: "Ring", value: 12, color: "hsl(258, 90%, 66%)" },
  { name: "Star", value: 8, color: "hsl(160, 84%, 39%)" },
];

export default function AdminDashboard() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [txFilter, setTxFilter] = useState("all");

  const { data, isLoading } = useQuery<StatsData>({
    queryKey: ["admin-stats"],
    queryFn: () => api.get<StatsData>("/admin/stats", token),
    enabled: !!token,
    refetchInterval: 30000,
  });

  const filteredTx = (data?.transactions ?? []).filter((t) => {
    if (txFilter === "fraud") return t.status === "fraud";
    if (txFilter === "pending") return t.status === "pending";
    if (txFilter === "approved") return t.status === "success";
    return true;
  });

  const handleExport = () => {
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/reports/transactions/csv`;
    const a = document.createElement("a");
    a.href = url;
    a.setRequestHeader("Authorization", `Bearer ${token}`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <PageTransition>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Admin Analytics</h1>
          <Button variant="hero-ghost" size="sm" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>

        <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Transactions", value: data?.totalTransactions ?? 0, icon: DollarSign, color: "text-primary", bg: "bg-primary/10" },
            { label: "Fraud Detected", value: data?.fraudCount ?? 0, icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
            { label: "Total Volume", value: `₹${((data?.totalVolume ?? 0) / 100000).toFixed(1)}M`, icon: TrendingUp, color: "text-success", bg: "bg-success/10" },
            { label: "Active Users", value: data?.activeUsers ?? 0, icon: Users, color: "text-secondary", bg: "bg-secondary/10" },
          ].map((c) => (
            <StaggerItem key={c.label}>
              <GlassCard>
                <div className="flex items-start justify-between">
                  <div className={`h-10 w-10 rounded-xl ${c.bg} flex items-center justify-center`}>
                    <c.icon className={`h-5 w-5 ${c.color}`} />
                  </div>
                  <span className="text-xs text-muted-foreground">Live</span>
                </div>
                {isLoading ? (
                  <div className="h-8 w-20 bg-background/30 rounded animate-pulse mt-3" />
                ) : (
                  <p className="text-2xl font-bold mt-3">{c.value}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">{c.label}</p>
              </GlassCard>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassCard hover={false}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Daily Fraud vs Normal</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data?.barData ?? DEFAULT_BAR}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "hsl(215,16%,47%)", fontSize: 12 }} />
                <YAxis hide />
                <Tooltip contentStyle={chartTooltip} />
                <Bar dataKey="normal" fill="hsl(239, 84%, 67%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fraud" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </GlassCard>

          <GlassCard hover={false}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Fraud Type Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={data?.fraudTypes?.map((f, i) => ({
                    ...f,
                    color: DEFAULT_PIE[i]?.color ?? FRAUD_COLORS[f.name] ?? "hsl(215,16%,47%)",
                  })) ?? DEFAULT_PIE}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {(data?.fraudTypes ?? DEFAULT_PIE).map((e, i) => (
                    <Cell key={i} fill={DEFAULT_PIE[i]?.color ?? FRAUD_COLORS[e.name] ?? "hsl(215,16%,47%)"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 mt-2 justify-center">
              {(data?.fraudTypes ?? DEFAULT_PIE).map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: DEFAULT_PIE[i]?.color ?? FRAUD_COLORS[d.name] }} />
                  {d.name} ({d.value}%)
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        <GlassCard hover={false}>
          <h3 className="text-sm font-medium text-muted-foreground mb-4">Transaction Volume Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data?.lineData ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(232, 20%, 22%)" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "hsl(215,16%,47%)", fontSize: 12 }} />
              <YAxis hide />
              <Tooltip contentStyle={chartTooltip} formatter={(v: number) => [`₹${v.toLocaleString()}`, "Volume"]} />
              <Line type="monotone" dataKey="vol" stroke="hsl(258, 90%, 66%)" strokeWidth={2} dot={{ fill: "hsl(258, 90%, 66%)", r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard hover={false}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h3 className="font-semibold">All Transactions</h3>
            <div className="flex gap-2">
              {["all", "fraud", "pending", "approved"].map((f) => (
                <button key={f} onClick={() => setTxFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${txFilter === f ? "gradient-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground bg-background/50"}`}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/30">
                  {["ID", "Sender", "Receiver", "Amount", "Date", "Status", "Anomalies"].map((h) => (
                    <th key={h} className="text-left py-3 px-3 text-xs text-muted-foreground font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(3)].map((_, i) => (
                    <tr key={i} className="border-b border-border/10">
                      {[...Array(7)].map((_, j) => (
                        <td key={j} className="py-3 px-3"><div className="h-4 bg-background/30 rounded animate-pulse w-20" /></td>
                      ))}
                    </tr>
                  ))
                ) : filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground text-sm">No transactions found</td>
                  </tr>
                ) : (
                  filteredTx.map((tx) => (
                    <tr
                      key={tx.id}
                      className={`border-b border-border/10 hover:bg-background/30 transition-colors ${tx.status === "fraud" ? "bg-destructive/5" : ""}`}
                    >
                      <td className="py-3 px-3 font-mono text-xs">{tx.id.slice(-8).toUpperCase()}</td>
                      <td className="py-3 px-3">{tx.sender}</td>
                      <td className="py-3 px-3">{tx.receiver}</td>
                      <td className="py-3 px-3 font-medium">₹{tx.amount.toLocaleString()}</td>
                      <td className="py-3 px-3 text-muted-foreground">{tx.date}</td>
                      <td className="py-3 px-3"><StatusBadge status={tx.status as "success" | "pending" | "fraud" | "failed"} /></td>
                      <td className="py-3 px-3">
                        <div className="flex gap-1 flex-wrap">
                          {tx.anomalies.map((a) => (
                            <span key={a} className="px-2 py-0.5 rounded text-xs bg-destructive/10 text-destructive border border-destructive/20">{a}</span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </PageTransition>
  );
}
