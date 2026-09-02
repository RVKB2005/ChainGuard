import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FolderOpen, Users, ShieldCheck, Activity, TrendingUp, Link2, Server, Settings, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { caseApi, userApi, transferApi, auditApi } from "@/lib/api";

interface DashboardStats {
  totalCases: number;
  totalEvidence: number;
  activeUsers: number;
  pendingTransfers: number;
  blockchainSynced: boolean;
}

interface RecentActivity {
  id: string;
  action: string;
  user_name?: string;
  resource_type: string;
  resource_id?: string;
  created_at: string;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [blockchainStatus, setBlockchainStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [caseStats, userStats, transferStats, auditLogs, bcStatus] = await Promise.all([
        caseApi.getStats().catch(() => ({ data: { cases: {}, evidence: {} } })),
        userApi.getStats().catch(() => ({ data: { totals: { active: 0 } } })),
        transferApi.getStats().catch(() => ({ data: { pending: 0 } })),
        auditApi.getLogs({ limit: 5 }).catch(() => ({ data: { logs: [] } })),
        auditApi.getBlockchainStatus().catch(() => ({ data: { connected: false } }))
      ]);

      setStats({
        totalCases: parseInt(caseStats.data?.cases?.total_cases || '0'),
        totalEvidence: parseInt(caseStats.data?.evidence?.total_evidence || '0'),
        activeUsers: parseInt(userStats.data?.totals?.active || '0'),
        pendingTransfers: parseInt(transferStats.data?.pending || '0'),
        blockchainSynced: bcStatus.data?.connected || false
      });

      setRecentActivity(auditLogs.data?.logs || []);
      setBlockchainStatus(bcStatus.data);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${Math.floor(diffHours / 24)} days ago`;
  };

  const statCards = [
    {
      title: "Total Cases",
      value: stats?.totalCases || 0,
      description: "Investigation cases",
      icon: FolderOpen,
      color: "primary",
    },
    {
      title: "Total Evidence",
      value: stats?.totalEvidence || 0,
      description: "Evidence items in system",
      icon: ShieldCheck,
      color: "accent",
    },
    {
      title: "Active Users",
      value: stats?.activeUsers || 0,
      description: "Across all roles",
      icon: Users,
      color: "success",
    },
    {
      title: "Blockchain",
      value: stats?.blockchainSynced ? "Online" : "Offline",
      description: stats?.blockchainSynced ? "Connected" : "Disconnected",
      icon: Link2,
      color: stats?.blockchainSynced ? "success" : "destructive",
    },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; glow: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)]" },
      accent: { bg: "bg-accent/10", text: "text-accent", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--accent)/0.4)]" },
      warning: { bg: "bg-warning/10", text: "text-warning", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--warning)/0.4)]" },
      success: { bg: "bg-success/10", text: "text-success", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--success)/0.4)]" },
      destructive: { bg: "bg-destructive/10", text: "text-destructive", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--destructive)/0.4)]" },
    };
    return colors[color] || colors.primary;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="animate-fade-in-up">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Settings className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">System Administration</h2>
            <p className="text-muted-foreground">Monitor ChainGuard infrastructure and case activity</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 stagger-children">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const colorClasses = getColorClasses(stat.color);
          return (
            <Card 
              key={stat.title} 
              className={cn(
                "group relative overflow-hidden transition-all duration-300 hover-lift",
                "bg-card/50 backdrop-blur-sm border-border/50",
                colorClasses.glow
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", colorClasses.bg)}>
                  <Icon className={cn("h-5 w-5", colorClasses.text)} />
                </div>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-5 stagger-children">
        <Card className="lg:col-span-3 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Latest system events</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No recent activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-primary/10">
                      {item.resource_type === 'case' ? (
                        <FolderOpen className="h-5 w-5 text-primary" />
                      ) : (
                        <ShieldCheck className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-medium">{item.action?.replace(/_/g, " ")}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.resource_type} {item.resource_id ? `(${item.resource_id.substring(0, 8)}...)` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">By {item.user_name || 'System'}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">{formatTimeAgo(item.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-accent" />
                  System Status
                </CardTitle>
                <CardDescription>Infrastructure health</CardDescription>
              </div>
              <Badge className={cn("text-xs", blockchainStatus?.connected ? "bg-success/10 text-success border-0" : "bg-destructive/10 text-destructive border-0")}>
                {blockchainStatus?.connected ? "All Systems Go" : "Issues Detected"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  <span className={cn("w-2 h-2 rounded-full", blockchainStatus?.connected ? "bg-success animate-pulse" : "bg-destructive")} />
                  <span className="text-sm font-medium">Blockchain Network</span>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  {blockchainStatus?.connected ? "Connected" : "Disconnected"}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  <span className="text-sm font-medium">IPFS Storage</span>
                </div>
                <Badge variant="outline" className="font-mono text-xs">Active</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  <span className="text-sm font-medium">Database</span>
                </div>
                <Badge variant="outline" className="font-mono text-xs">Active</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
