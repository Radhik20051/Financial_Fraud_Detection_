import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Users, Search, AlertTriangle, ChevronLeft, ChevronRight,
  UserCheck, Shield, Activity, Calendar, DollarSign, Database,
  ArrowRight, Filter, MoreHorizontal, User
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { 
  TiltCard, MagneticButton, GlowBorder, AnimatedCounter, RippleButton 
} from "@/components/ui/premium-interactions";

interface AdminUser {
  id: string;
  username: string;
  full_name: string;
  gender: string;
  pan_card: string;
  balance: number;
  latest_login: string | null;
  createdAt: string;
  txCount: number;
  fraudCount: number;
}

interface UsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
}

interface UserDetail {
  user: Omit<AdminUser, "txCount" | "fraudCount">;
  stats: { txCount: number; fraudCount: number };
  recentTransactions: {
    id: string;
    counterparty: string;
    amount: number;
    type: string;
    status: string;
    is_fraud: boolean;
    timestamp: string;
  }[];
}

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

export default function UserManagement() {
  const { token } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const limit = 10;

  const { data, isLoading } = useQuery<UsersResponse>({
    queryKey: ["admin-users", page],
    queryFn: () => api.get<UsersResponse>(`/admin/users?page=${page}&limit=${limit}`, token),
    enabled: !!token,
  });

  const { data: detail } = useQuery<UserDetail>({
    queryKey: ["admin-user-detail", selectedUser?.id],
    queryFn: () => api.get<UserDetail>(`/admin/users/${selectedUser!.id}`, token),
    enabled: !!selectedUser,
  });

  const filtered = (data?.users ?? []).filter(
    (u) =>
      !search ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = data ? Math.ceil(data.total / limit) : 1;

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-12 pb-20 max-w-[1200px] mx-auto"
    >
      {/* ─── Header Section ─── */}
      <motion.div variants={itemVariants} className="flex flex-col lg:flex-row items-end justify-between gap-8 px-2">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
             <div className="h-6 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
               <Users className="h-3.5 w-3.5 text-primary" />
             </div>
             <span className="text-[10px] uppercase tracking-[0.5em] font-black text-white/20">System Administration</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-black tracking-tighter text-white uppercase leading-none">
            Personnel <span className="gradient-text">Directory</span>
          </h1>
          <p className="text-white/40 text-sm font-medium max-w-xl">
            Strategic oversight of all network nodes. Monitor user activity, audit identities, 
            and isolate anomalous behavioral vectors across the distributed ledger.
          </p>
        </div>
        
        <div className="flex gap-4">
           <div className="px-6 py-4 rounded-[24px] bg-white/[0.02] border border-white/5 flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-widest font-black text-white/20">Total Population</span>
              <span className="text-2xl font-black text-white tracking-tighter"><AnimatedCounter value={data?.total ?? 0} /></span>
           </div>
        </div>
      </motion.div>

      {/* ─── Search & Controls ─── */}
      <motion.div variants={itemVariants}>
        <GlowBorder color="#0050FF" className="rounded-[32px]">
          <div className="p-4 lg:p-6 flex flex-col lg:flex-row gap-6 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/20" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search personnel by username or identity hash..."
                className="w-full h-16 pl-16 bg-white/[0.03] border border-white/5 rounded-[24px] text-white focus:border-primary/40 focus:bg-white/[0.05] transition-all outline-none placeholder:text-white/10 font-medium text-sm"
              />
            </div>
            
            <div className="flex p-1 bg-white/[0.03] border border-white/5 rounded-[24px] gap-1 shrink-0">
               <button className="px-6 py-3 rounded-2xl text-[9px] uppercase tracking-[0.2em] font-black bg-white text-black shadow-[0_10px_20px_rgba(255,255,255,0.1)] transition-all">All Nodes</button>
               <button className="px-6 py-3 rounded-2xl text-[9px] uppercase tracking-[0.2em] font-black text-white/20 hover:text-white/40 transition-all">Flagged</button>
            </div>
          </div>
        </GlowBorder>
      </motion.div>

      {/* ─── User Table ─── */}
      <motion.div variants={itemVariants} className="glass-card-float rounded-[40px] border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-white/[0.02]">
                {[
                  { label: "Node", w: "250px" },
                  { label: "Identity", w: "200px" },
                  { label: "Allocation", w: "150px" },
                  { label: "Anomalies", w: "120px" },
                  { label: "Last Sync", w: "150px" },
                  { label: "", w: "100px" }
                ].map((h, i) => (
                  <th key={i} className="text-left py-6 px-8 text-[9px] uppercase tracking-[0.3em] font-black text-white/20" style={{ width: h.w }}>{h.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i}><td colSpan={6} className="p-8"><div className="h-8 bg-white/5 rounded-2xl animate-pulse" /></td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-32 text-center">
                    <Users className="h-16 w-16 text-white/5 mx-auto mb-6" />
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">No Personnel Found</h3>
                  </td>
                </tr>
              ) : (
                filtered.map((u, i) => (
                  <motion.tr 
                    key={u.id}
                    onClick={() => setSelectedUser(u)}
                    className="group hover:bg-white/[0.02] cursor-pointer transition-all duration-300"
                  >
                    <td className="py-6 px-8">
                       <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center text-sm font-black text-white group-hover:border-primary/40 transition-colors">
                             {u.username[0].toUpperCase()}
                          </div>
                          <div>
                             <p className="text-sm font-black text-white uppercase tracking-wider">{u.username}</p>
                             <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest mt-0.5">ID: {u.id.slice(-8).toUpperCase()}</p>
                          </div>
                       </div>
                    </td>
                    <td className="py-6 px-8">
                       <p className="text-sm font-bold text-white/40">{u.full_name || "—"}</p>
                       <p className="text-[9px] font-black text-white/10 uppercase tracking-widest mt-1">{u.pan_card || "No PAN"}</p>
                    </td>
                    <td className="py-6 px-8 font-black text-white text-sm tracking-tight">₹{u.balance.toLocaleString()}</td>
                    <td className="py-6 px-8">
                       {u.fraudCount > 0 ? (
                         <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500">
                            <AlertTriangle className="h-3 w-3 shadow-[0_0_10px]" />
                            <span className="text-[10px] font-black">{u.fraudCount}</span>
                         </div>
                       ) : (
                         <span className="text-[10px] font-black text-white/20">0</span>
                       )}
                    </td>
                    <td className="py-6 px-8">
                       <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
                         {u.latest_login ? new Date(u.latest_login).toLocaleDateString() : "Never"}
                       </p>
                    </td>
                    <td className="py-6 px-8 text-right">
                       <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-all">
                          <ChevronRight className="h-4 w-4" />
                       </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-8 border-t border-white/5 flex items-center justify-between bg-white/[0.01]">
           <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20">Showing {filtered.length} of {data?.total ?? 0} Global Nodes</span>
           <div className="flex gap-3">
              <button onClick={() => setPage(p => Math.max(1, p-1))} className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 hover:text-white transition-all disabled:opacity-20" disabled={page === 1}><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p+1))} className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 hover:text-white transition-all disabled:opacity-20" disabled={page === totalPages}><ChevronRight className="h-4 w-4" /></button>
           </div>
        </div>
      </motion.div>

      {/* ─── Detail Dialog ─── */}
      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-2xl bg-[#020202] border border-white/10 rounded-[48px] p-0 overflow-hidden outline-none">
           <div className="p-10 lg:p-14 space-y-10 relative">
              <div className="absolute -top-32 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
              
              <div className="flex items-center gap-6 relative z-10">
                 <div className="h-20 w-20 rounded-[32px] bg-gradient-to-br from-primary to-[#00D6FF] flex items-center justify-center text-3xl font-black text-white shadow-[0_20px_50px_rgba(0,80,255,0.3)]">
                    {selectedUser?.username[0].toUpperCase()}
                 </div>
                 <div>
                    <h3 className="text-3xl font-black text-white uppercase tracking-tighter leading-none">{selectedUser?.username}</h3>
                    <p className="text-sm font-bold text-white/20 mt-2 uppercase tracking-widest">{selectedUser?.full_name || "Unidentified Personnel"}</p>
                 </div>
              </div>

              {detail ? (
                <div className="space-y-10 relative z-10">
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: "Allocation", val: `₹${detail.user.balance.toLocaleString()}`, icon: DollarSign, col: "#00FF94" },
                        { label: "Activity", val: detail.stats.txCount, icon: Activity, col: "#00D6FF" },
                        { label: "Threats", val: detail.stats.fraudCount, icon: AlertTriangle, col: "#FF3B3B" },
                        { label: "Joined", val: new Date(detail.user.createdAt).toLocaleDateString(), icon: Calendar, col: "#A855F7" }
                      ].map((item, i) => (
                        <div key={i} className="p-5 rounded-3xl bg-white/[0.03] border border-white/5 space-y-3">
                           <item.icon className="h-4 w-4" style={{ color: item.col }} />
                           <div className="space-y-0.5">
                              <p className="text-[9px] font-black uppercase tracking-widest text-white/20">{item.label}</p>
                              <p className="text-sm font-black text-white">{item.val}</p>
                           </div>
                        </div>
                      ))}
                   </div>

                   <div className="space-y-6">
                      <h4 className="text-[10px] uppercase tracking-[0.4em] font-black text-white/20 px-2">Historical Vectors</h4>
                      <div className="space-y-3 max-h-[300px] overflow-auto pr-2 scrollbar-none">
                         {detail.recentTransactions.map(tx => (
                           <div key={tx.id} className="p-5 rounded-3xl bg-white/[0.02] border border-white/5 flex items-center justify-between hover:bg-white/[0.05] transition-all">
                              <div className="flex items-center gap-4">
                                 <div className={`h-10 w-10 rounded-xl flex items-center justify-center bg-white/[0.03] ${tx.is_fraud ? "text-red-500" : "text-primary"}`}>
                                    {tx.is_fraud ? <AlertTriangle className="h-5 w-5" /> : <Database className="h-5 w-5" />}
                                 </div>
                                 <div>
                                    <p className="text-sm font-bold text-white uppercase tracking-tight">{tx.counterparty}</p>
                                    <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest">{new Date(tx.timestamp).toLocaleString()}</p>
                                 </div>
                              </div>
                              <div className="text-right">
                                 <p className="text-sm font-black text-white">₹{tx.amount.toLocaleString()}</p>
                                 <StatusBadge status={tx.status as any} />
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>
              ) : (
                <div className="py-20 text-center"><div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" /></div>
              )}
           </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
