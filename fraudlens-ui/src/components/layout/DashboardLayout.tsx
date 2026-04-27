import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useLocation, Outlet } from "react-router-dom";
import { Bell, Command, User as UserIcon, Activity, Sparkles, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { MagneticButton } from "@/components/ui/premium-interactions";

export default function DashboardLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const firstName = user?.full_name?.split(" ")[0] || user?.username || "Operator";
  const initial = firstName[0].toUpperCase();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-[#020202] text-white relative overflow-hidden font-sans">
        
        {/* ─── Ultra-Premium Background System ─── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Animated Mesh Gradient */}
          <div className="absolute inset-0 opacity-[0.15] animate-mesh bg-[radial-gradient(circle_at_0%_0%,_#0050FF_0%,_transparent_50%),_radial-gradient(circle_at_100%_100%,_#00D6FF_0%,_transparent_50%),_radial-gradient(circle_at_50%_50%,_#A855F7_0%,_transparent_50%)]" />
          
          {/* Floating Ambient Orbs */}
          <div className="absolute top-[10%] left-[5%] w-[40vw] h-[40vw] bg-[#0050FF]/10 rounded-full blur-[120px] animate-orb-float" />
          <div className="absolute bottom-[5%] right-[5%] w-[35vw] h-[35vw] bg-[#00D6FF]/10 rounded-full blur-[100px] animate-orb-float" style={{ animationDelay: "-5s" }} />
          <div className="absolute top-[40%] right-[15%] w-[30vw] h-[30vw] bg-[#A855F7]/5 rounded-full blur-[110px] animate-orb-float" style={{ animationDelay: "-10s" }} />

          {/* Interactive Grid Overlay */}
          <div className="absolute inset-0 opacity-[0.05]" style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '100px 100px'
          }} />
          
          {/* Noise Texture */}
          <div className="absolute inset-0 opacity-[0.02] pointer-events-none mix-blend-overlay" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
          }} />
        </div>

        <AppSidebar />
        
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          {/* ─── Premium Modern Header ─── */}
          <motion.header 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-20 flex items-center justify-between px-8 relative"
          >
            {/* Header Glass Layer */}
            <div className="absolute inset-0 bg-[#020202]/40 backdrop-blur-2xl border-b border-white/[0.03]" />
            
            {/* Subtle Top Glow Line */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
            
            <div className="flex items-center gap-6 relative z-10">
              <MagneticButton strength={0.2}>
                <SidebarTrigger className="text-white/40 hover:text-white transition-all duration-300 hover:bg-white/5 rounded-2xl p-2.5 -ml-2 border border-transparent hover:border-white/5" />
              </MagneticButton>
              
              <div className="h-8 w-[1px] bg-white/[0.05] hidden sm:block" />
              
              <div className="hidden sm:flex flex-col">
                <span className="text-[10px] uppercase tracking-[0.4em] font-black text-white/20 mb-0.5">Financial Intelligence</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white/60 font-medium">Greetings, <span className="text-white font-bold">{firstName}</span></span>
                  <div className="h-1.5 w-1.5 rounded-full bg-[#00D278] animate-pulse" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5 relative z-10">
              {/* Ultra-Premium Command Search */}
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="hidden md:flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/5 text-white/30 hover:text-white/50 hover:border-white/10 transition-all cursor-pointer group"
              >
                <Search className="h-3.5 w-3.5 group-hover:text-primary transition-colors" />
                <span className="text-[10px] uppercase tracking-[0.2em] font-black">Quick Insight</span>
                <div className="flex items-center gap-1 ml-4 opacity-50">
                  <kbd className="h-5 px-1.5 rounded bg-white/5 border border-white/10 font-mono text-[9px]">⌘</kbd>
                  <kbd className="h-5 px-1.5 rounded bg-white/5 border border-white/10 font-mono text-[9px]">K</kbd>
                </div>
              </motion.div>
              
              {/* Notifications with Ripple */}
              <div className="relative">
                <Button variant="ghost" size="icon" className="relative group overflow-hidden rounded-2xl w-11 h-11 bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-all">
                  <Bell className="h-5 w-5 text-white/40 group-hover:text-white transition-colors" />
                  <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors" />
                </Button>
              </div>

              {/* Status Pill */}
              <div className="hidden lg:flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/[0.03] border border-white/5">
                <div className="h-1.5 w-1.5 rounded-full bg-[#00D278] shadow-[0_0_10px_#00D278]" />
                <span className="text-[10px] uppercase tracking-[0.2em] font-black text-white/40">Secure Node</span>
              </div>

              {/* User Avatar with Depth */}
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="h-11 w-11 rounded-2xl bg-gradient-to-br from-white/10 via-white/5 to-transparent border border-white/10 flex items-center justify-center text-sm font-black text-white shadow-[0_10px_30px_rgba(0,0,0,0.4)] relative overflow-hidden group cursor-pointer"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                {initial}
              </motion.div>
            </div>
          </motion.header>

          {/* ─── Smooth Content Area ─── */}
          <main className="flex-1 p-8 overflow-auto selection:bg-primary/30 scrollbar-premium relative">
             <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 1.01 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                className="max-w-[1600px] mx-auto h-full"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
