import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { GlassCard } from "@/components/shared/GlassCard";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Cpu, CheckCircle, RefreshCw, Zap, BarChart3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface ModelVersion {
  ver: string;
  date: string;
  acc: number;
  prec: number;
  recall: number;
  f1: number;
}

interface Model {
  id: string;
  name: string;
  version: string;
  accuracy: number;
  lastTrained: string;
  active: boolean;
  versions: ModelVersion[];
}

export default function ModelManagement() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [selectedModelIdx, setSelectedModelIdx] = useState(0);
  const [ratio, setRatio] = useState(1.5);
  const [versionName, setVersionName] = useState("");

  const { data: models = [], isLoading } = useQuery<Model[]>({
    queryKey: ["models"],
    queryFn: () => api.get<Model[]>("/models", token),
    enabled: !!token,
  });

  const switchMutation = useMutation({
    mutationFn: (modelId: string) => api.post(`/models/switch/${modelId}`, {}, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      toast.success("Model activated successfully");
    },
    onError: () => toast.error("Failed to switch model"),
  });

  const retrainMutation = useMutation({
    mutationFn: () => api.post<{ success: boolean; model: Model }>("/models/retrain", {
      modelId: models[selectedModelIdx]?.id,
      versionName: versionName || undefined,
      ratio,
    }, token),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      if (data.model) {
        const idx = models.findIndex(m => m.id === data.model.id);
        if (idx >= 0) setSelectedModelIdx(idx);
      }
      toast.success("Model retrained successfully");
    },
    onError: () => toast.error("Failed to retrain model"),
  });

  const activeModel = models[selectedModelIdx];

  const handleActivate = (idx: number) => {
    const model = models[idx];
    if (model && !model.active) {
      switchMutation.mutate(model.id);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6 max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold">Model Management</h1>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isLoading
            ? [...Array(3)].map((_, i) => (
                <StaggerItem key={i}>
                  <GlassCard>
                    <div className="h-10 w-10 bg-background/30 rounded-xl animate-pulse mb-3" />
                    <div className="h-5 bg-background/30 rounded w-32 animate-pulse mb-2" />
                    <div className="h-3 bg-background/30 rounded w-24 animate-pulse mb-2" />
                    <div className="h-1.5 bg-background/30 rounded-full w-full mt-3 animate-pulse" />
                  </GlassCard>
                </StaggerItem>
              ))
            : models.map((m, i) => (
                <StaggerItem key={m.id}>
                  <GlassCard
                    glow={m.active ? "primary" : "none"}
                    className={`cursor-pointer ${selectedModelIdx === i ? "ring-1 ring-primary" : ""}`}
                  >
                    <div onClick={() => setSelectedModelIdx(i)}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                          <Cpu className="h-5 w-5 text-primary" />
                        </div>
                        {m.active && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success border border-success/20">
                            Active
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold">{m.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1">Version: {m.version}</p>
                      <p className="text-xs text-muted-foreground">Last trained: {m.lastTrained}</p>
                      <div className="mt-3 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-background/50 overflow-hidden">
                          <div className="h-full rounded-full gradient-primary" style={{ width: `${m.accuracy}%` }} />
                        </div>
                        <span className="text-xs font-medium text-primary">{m.accuracy}%</span>
                      </div>
                    </div>
                  </GlassCard>
                </StaggerItem>
              ))}
        </StaggerContainer>

        <GlassCard hover={false}>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            {activeModel?.name ?? "—"} — Version History
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/30">
                  {["Version", "Date", "Accuracy", "Precision", "Recall", "F1 Score", ""].map((h) => (
                    <th key={h} className="text-left py-3 px-3 text-xs text-muted-foreground font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(2)].map((_, i) => (
                    <tr key={i} className="border-b border-border/10">
                      {[...Array(7)].map((_, j) => (
                        <td key={j} className="py-3 px-3"><div className="h-4 bg-background/30 rounded animate-pulse w-16" /></td>
                      ))}
                    </tr>
                  ))
                ) : activeModel?.versions.map((v, i) => (
                  <tr key={v.ver} className="border-b border-border/10">
                    <td className="py-3 px-3 font-mono text-xs">{v.ver}</td>
                    <td className="py-3 px-3 text-muted-foreground">{v.date}</td>
                    <td className="py-3 px-3 font-medium text-success">{v.acc}%</td>
                    <td className="py-3 px-3">{v.prec}%</td>
                    <td className="py-3 px-3">{v.recall}%</td>
                    <td className="py-3 px-3">{v.f1}%</td>
                    <td className="py-3 px-3">
                      {i === 0 && activeModel.active ? (
                        <span className="text-xs text-success flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Active</span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs"
                          onClick={() => handleActivate(selectedModelIdx)}
                          disabled={switchMutation.isPending}
                        >
                          Activate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard hover={false}>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-primary" /> Retrain Model
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Select Model</Label>
                <select
                  value={selectedModelIdx}
                  onChange={(e) => setSelectedModelIdx(Number(e.target.value))}
                  className="w-full h-10 rounded-lg bg-background/50 border border-border/50 px-3 text-sm text-foreground"
                >
                  {models.map((m, i) => <option key={m.id} value={i}>{m.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Balanced Ratio: {ratio.toFixed(1)}</Label>
                <input
                  type="range" min="0.5" max="3.0" step="0.1" value={ratio}
                  onChange={(e) => setRatio(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0.5</span><span>3.0</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Version Name</Label>
                <Input
                  placeholder="e.g. v3.3.0"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  className="bg-background/50 border-border/50"
                />
              </div>
              <Button
                variant="gradient"
                onClick={() => retrainMutation.mutate()}
                disabled={retrainMutation.isPending || models.length === 0}
              >
                {retrainMutation.isPending ? (
                  <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Training...</>
                ) : (
                  <><Zap className="mr-2 h-4 w-4" /> Start Retraining</>
                )}
              </Button>
            </div>

            {retrainMutation.isPending && (
              <div className="flex flex-col justify-center">
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">Training in progress...</p>
                  <div className="h-2 rounded-full bg-background/50 overflow-hidden">
                    <div className="h-full rounded-full gradient-primary animate-pulse" style={{ width: "60%" }} />
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1 font-mono">
                    <p>[INFO] Loading dataset...</p>
                    <p>[INFO] Balancing classes (ratio: {ratio.toFixed(1)})...</p>
                    <p>[INFO] Training epoch 3/10...</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </PageTransition>
  );
}
