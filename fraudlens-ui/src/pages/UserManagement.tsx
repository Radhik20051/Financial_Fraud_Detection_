import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "@/components/shared/GlassCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Users, Search, AlertTriangle, ChevronLeft, ChevronRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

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

export default function UserManagement() {
  const { token } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [detailData, setDetailData] = useState<UserDetail | null>(null);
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
    <PageTransition>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">User Management</h1>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-4 rounded-lg bg-background/50 border border-border/50 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <GlassCard hover={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/30">
                  {["Username", "Full Name", "Balance", "Transactions", "Fraud Count", "Last Login", "Created", ""].map((h) => (
                    <th key={h} className="text-left py-3 px-3 text-xs text-muted-foreground font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="border-b border-border/10">
                      {[...Array(7)].map((_, j) => (
                        <td key={j} className="py-3 px-3"><div className="h-4 bg-background/30 rounded animate-pulse w-20" /></td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">No users found</td>
                  </tr>
                ) : (
                  filtered.map((u) => (
                    <tr
                      key={u.id}
                      className="border-b border-border/10 hover:bg-background/30 transition-colors"
                    >
                      <td className="py-3 px-3 font-medium">{u.username}</td>
                      <td className="py-3 px-3 text-muted-foreground">{u.full_name || "—"}</td>
                      <td className="py-3 px-3 font-medium">₹{u.balance.toLocaleString()}</td>
                      <td className="py-3 px-3">{u.txCount}</td>
                      <td className="py-3 px-3">
                        {u.fraudCount > 0 ? (
                          <span className="flex items-center gap-1 text-destructive">
                            <AlertTriangle className="h-3 w-3" /> {u.fraudCount}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {u.latest_login
                          ? new Date(u.latest_login).toLocaleDateString()
                          : "Never"}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => { setSelectedUser(u); }}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 px-3">
              <p className="text-xs text-muted-foreground">
                Page {page} of {totalPages} · {data?.total ?? 0} users
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              {selectedUser?.username}
            </DialogTitle>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Full Name", value: detail.user.full_name || "—" },
                  { label: "Gender", value: detail.user.gender || "—" },
                  { label: "PAN Card", value: detail.user.pan_card || "—" },
                  { label: "Balance", value: `₹${detail.user.balance.toLocaleString()}` },
                  { label: "Total Transactions", value: detail.stats.txCount },
                  { label: "Fraud Count", value: detail.stats.fraudCount },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-medium">{item.value}</p>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Recent Transactions</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {detail.recentTransactions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No transactions</p>
                  ) : (
                    detail.recentTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-background/30 text-sm">
                        <div>
                          <p className="font-medium">{tx.counterparty}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">₹{tx.amount.toLocaleString()}</p>
                          <StatusBadge status={tx.status as "success" | "pending" | "fraud" | "failed"} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-12 bg-background/30 rounded animate-pulse" />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
