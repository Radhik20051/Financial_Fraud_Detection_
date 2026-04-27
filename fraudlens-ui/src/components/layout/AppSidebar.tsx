import {
  LayoutDashboard, Send, History, User, BarChart3, Cpu, Shield, LogOut, Users, Activity, Zap
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { MagneticButton } from "@/components/ui/premium-interactions";

const userItems = [
  { title: "Overview", url: "/dashboard", icon: LayoutDashboard },
  { title: "Intel Engine", url: "/dashboard/ai", icon: Activity },
  { title: "Transfer", url: "/dashboard/send", icon: Send },
  { title: "Ledger", url: "/dashboard/history", icon: History },
  { title: "Identity", url: "/dashboard/profile", icon: User },
];

const adminItems = [
  { title: "Strategy", url: "/admin", icon: BarChart3 },
  { title: "Neural Ops", url: "/admin/models", icon: Cpu },
  { title: "Personnel", url: "/admin/users", icon: Users },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { logout, user } = useAuth();
  const isAdmin = user?.isAdmin === true;
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-white/[0.03] bg-[#020202]/60 backdrop-blur-3xl relative z-50">
      {/* ─── Premium Atmosphere ─── */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[300px] bg-gradient-to-b from-primary/10 to-transparent pointer-events-none opacity-40 blur-3xl" />

      <SidebarContent className="bg-transparent relative z-10 scrollbar-none">
        {/* ─── Logo Section ─── */}
        <div className={`flex items-center gap-4 px-6 py-12 ${collapsed ? "justify-center" : ""}`}>
          <MagneticButton strength={0.2}>
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="h-12 w-12 min-w-[48px] rounded-[18px] bg-white flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.1),inset_0_2px_0_rgba(255,255,255,0.2)] relative group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white via-white to-white/80" />
              <Shield className="h-6 w-6 text-black relative z-10" />
              <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.div>
          </MagneticButton>
          
          {!collapsed && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col"
            >
              <span className="text-xl font-black tracking-tighter text-white uppercase leading-none">
                Fraud<span className="text-primary">Lens</span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.4em] text-white/20 font-black mt-1">V2.0 Intelligence</span>
            </motion.div>
          )}
        </div>

        {/* ─── Navigation Groups ─── */}
        <SidebarGroup className="px-4">
          {!collapsed && (
            <SidebarGroupLabel className="px-3 mb-5 text-[10px] uppercase tracking-[0.5em] font-black text-white/10">
              Operations Center
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-2.5">
              {userItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="h-12 hover:bg-transparent active:bg-transparent">
                    <NavLink
                      to={item.url}
                      end={item.url === "/dashboard"}
                      className={({ isActive }) => `
                        relative flex items-center gap-4 px-4 rounded-2xl transition-all duration-500 group
                        ${isActive 
                          ? "bg-white/[0.04] border border-white/5 shadow-[0_10px_30px_rgba(0,0,0,0.2)]" 
                          : "hover:bg-white/[0.02] border border-transparent hover:border-white/5"
                        }
                      `}
                    >
                      {({ isActive }) => (
                        <>
                          <MagneticButton strength={0.3}>
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-500 ${
                              isActive 
                                ? "bg-primary shadow-[0_0_20px_rgba(0,80,255,0.4)]" 
                                : "bg-white/[0.03] group-hover:bg-white/[0.08]"
                            }`}>
                              <item.icon className={`h-4.5 w-4.5 transition-all duration-500 ${
                                isActive ? "text-white scale-110" : "text-white/30 group-hover:text-white/60"
                              }`} />
                            </div>
                          </MagneticButton>
                          
                          {!collapsed && (
                            <span className={`text-[11px] uppercase tracking-[0.25em] font-black transition-all duration-500 ${
                              isActive ? "text-white translate-x-1" : "text-white/30 group-hover:text-white/70"
                            }`}>
                              {item.title}
                            </span>
                          )}

                          {isActive && !collapsed && (
                            <motion.div 
                              layoutId="activeIndicator"
                              className="ml-auto h-1 w-1 rounded-full bg-primary shadow-[0_0_15px_#0050FF]"
                              transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            />
                          )}
                          
                          {/* Hover Glow Effect */}
                          <div className="absolute inset-0 rounded-2xl bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                        </>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* ─── Admin Section ─── */}
        {isAdmin && (
          <SidebarGroup className="px-4 mt-10">
            {!collapsed && (
              <SidebarGroupLabel className="px-3 mb-5 text-[10px] uppercase tracking-[0.5em] font-black text-white/10">
                Core Systems
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-2.5">
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild className="h-12 hover:bg-transparent active:bg-transparent">
                      <NavLink
                        to={item.url}
                        end={item.url === "/admin"}
                        className={({ isActive }) => `
                          relative flex items-center gap-4 px-4 rounded-2xl transition-all duration-500 group
                          ${isActive 
                            ? "bg-white/[0.04] border border-white/5" 
                            : "hover:bg-white/[0.02] border border-transparent hover:border-white/5"
                          }
                        `}
                      >
                        {({ isActive }) => (
                          <>
                            <MagneticButton strength={0.3}>
                              <div className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-500 ${
                                isActive 
                                  ? "bg-[#A855F7] shadow-[0_0_20px_rgba(168,85,247,0.4)]" 
                                  : "bg-white/[0.03] group-hover:bg-white/[0.08]"
                              }`}>
                                <item.icon className={`h-4.5 w-4.5 transition-all duration-500 ${
                                  isActive ? "text-white scale-110" : "text-white/30 group-hover:text-white/60"
                                }`} />
                              </div>
                            </MagneticButton>
                            
                            {!collapsed && (
                              <span className={`text-[11px] uppercase tracking-[0.25em] font-black transition-all duration-500 ${
                                isActive ? "text-white translate-x-1" : "text-white/30 group-hover:text-white/70"
                              }`}>
                                {item.title}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* ─── Neural Status ─── */}
        {!collapsed && (
          <div className="px-6 mt-10">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-[24px] p-5 border border-white/5 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-3 mb-4">
                <div className="relative">
                  <div className="h-2 w-2 rounded-full bg-[#00D278] shadow-[0_0_10px_#00D278]" />
                  <div className="absolute inset-0 h-2 w-2 rounded-full bg-[#00D278] animate-ping opacity-75" />
                </div>
                <span className="text-[10px] uppercase tracking-[0.2em] font-black text-white/40">Neural Sync</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[9px] font-black text-white/20 uppercase tracking-widest">
                  <span>Capacity</span>
                  <span className="text-primary">99.7%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "99.7%" }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-[#00D6FF] shadow-[0_0_10px_#0050FF]" 
                  />
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </SidebarContent>

      {/* ─── Premium Footer ─── */}
      <SidebarFooter className="p-6 bg-transparent relative z-10">
        <MagneticButton strength={0.15}>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-white/20 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-500 group ${collapsed ? "justify-center" : ""}`}
          >
            <LogOut className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
            {!collapsed && (
              <span className="text-[11px] uppercase tracking-[0.25em] font-black">Terminate</span>
            )}
          </button>
        </MagneticButton>
        
        {!collapsed && (
          <div className="mt-6 flex flex-col items-center gap-1 opacity-20">
            <span className="text-[8px] uppercase tracking-[0.4em] font-black text-white">FraudLens Ecosystem</span>
            <div className="flex gap-1">
              <div className="h-1 w-1 rounded-full bg-white" />
              <div className="h-1 w-1 rounded-full bg-white opacity-50" />
              <div className="h-1 w-1 rounded-full bg-white opacity-25" />
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
