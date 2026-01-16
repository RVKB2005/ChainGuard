import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Users, ShieldCheck, Activity, TrendingUp, Clock, CheckCircle2, Link2, Server, Database, AlertTriangle, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const AdminDashboard = () => {
  const stats = [
    {
      title: "Total Evidence",
      value: "1,234",
      description: "Active items in system",
      icon: FileText,
      trend: "+12%",
      trendLabel: "from last month",
      color: "primary",
    },
    {
      title: "Active Users",
      value: "87",
      description: "Across all 7 roles",
      icon: Users,
      trend: "+5",
      trendLabel: "new this week",
      color: "accent",
    },
    {
      title: "Pending Transfers",
      value: "23",
      description: "Awaiting custodian action",
      icon: ShieldCheck,
      trend: "8",
      trendLabel: "require attention",
      color: "warning",
    },
    {
      title: "Blockchain Sync",
      value: "100%",
      description: "All records verified",
      icon: Link2,
      trend: "Synced",
      trendLabel: "last block: 2 min ago",
      color: "success",
    },
  ];

  const recentActivity = [
    { id: "EV-2024-0892", action: "Evidence registered", detail: "CCTV footage uploaded by Evidence Reporter", time: "12 min ago", status: "success", block: "#1,234,892" },
    { id: "EV-2024-0891", action: "Custody transferred", detail: "Storage → Forensic Lab by Custodian", time: "45 min ago", status: "success", block: "#1,234,891" },
    { id: "EV-2024-0890", action: "Analysis complete", detail: "Forensic report submitted", time: "2 hours ago", status: "success", block: "#1,234,890" },
    { id: "EV-2024-0889", action: "65B Certificate generated", detail: "Court-ready document for Prosecutor", time: "3 hours ago", status: "info", block: "#1,234,889" },
  ];

  const systemHealth = [
    { label: "Frontend Application", status: "operational", uptime: "99.99%" },
    { label: "Backend Services", status: "operational", uptime: "99.97%" },
    { label: "Blockchain Network", status: "operational", uptime: "100%" },
    { label: "IPFS Storage", status: "operational", uptime: "99.95%" },
    { label: "Database Cluster", status: "operational", uptime: "99.98%" },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; glow: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)]" },
      accent: { bg: "bg-accent/10", text: "text-accent", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--accent)/0.4)]" },
      warning: { bg: "bg-warning/10", text: "text-warning", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--warning)/0.4)]" },
      success: { bg: "bg-success/10", text: "text-success", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--success)/0.4)]" },
    };
    return colors[color] || colors.primary;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="animate-fade-in-up">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Settings className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">System Administration</h2>
            <p className="text-muted-foreground">
              Monitor ChainGuard infrastructure and user activity
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 stagger-children">
        {stats.map((stat) => {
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
              <div className={cn(
                "absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20 transition-opacity group-hover:opacity-40",
                colorClasses.bg
              )} />
              
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                  colorClasses.bg
                )}>
                  <Icon className={cn("h-5 w-5", colorClasses.text)} />
                </div>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.description}
                </p>
                <div className="flex items-center gap-1.5 mt-3">
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-xs font-medium border-0",
                      colorClasses.bg, colorClasses.text
                    )}
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {stat.trend}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{stat.trendLabel}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Activity and System Health */}
      <div className="grid gap-6 lg:grid-cols-5 stagger-children">
        {/* Recent Activity - Takes 3 columns */}
        <Card className="lg:col-span-3 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Blockchain Activity
                </CardTitle>
                <CardDescription>Chain of custody events with block verification</CardDescription>
              </div>
              <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/20">
                <span className="w-1.5 h-1.5 rounded-full bg-success mr-1.5 animate-pulse" />
                Live
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.map((item, i) => (
                <div 
                  key={i} 
                  className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors group"
                >
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                    item.status === "success" ? "bg-success/10" : "bg-primary/10"
                  )}>
                    {item.status === "success" ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <FileText className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="outline" className="font-mono text-xs shrink-0">
                        {item.id}
                      </Badge>
                      <span className="text-sm font-medium">{item.action}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className="bg-accent/10 text-accent border-0 text-[10px] font-mono">
                        Block {item.block}
                      </Badge>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* System Health - Takes 2 columns */}
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-accent" />
                  System Health
                </CardTitle>
                <CardDescription>Infrastructure status</CardDescription>
              </div>
              <Badge className="bg-success/10 text-success border-0 text-xs">
                All Systems Go
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {systemHealth.map((service, i) => (
                <div 
                  key={i} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    <span className="text-sm font-medium">{service.label}</span>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs bg-success/5 text-success border-success/20">
                    {service.uptime}
                  </Badge>
                </div>
              ))}
            </div>
            
            {/* Network info */}
            <div className="mt-6 p-4 rounded-xl bg-accent/5 border border-accent/20">
              <div className="flex items-center gap-2 mb-3">
                <Link2 className="h-4 w-4 text-accent" />
                <span className="text-sm font-semibold text-accent">Blockchain Network</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Network</p>
                  <p className="font-mono font-medium">Private Ethereum</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Latest Block</p>
                  <p className="font-mono font-medium">#1,234,892</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Transactions Today</p>
                  <p className="font-mono font-medium">147</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contract Version</p>
                  <p className="font-mono font-medium">v2.1.0</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
