import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { History, AlertTriangle, FileText, Download, TrendingUp, ShieldCheck, Activity, CheckCircle2, Link2, Eye, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const AuditorDashboard = () => {
  const stats = [
    {
      title: "Total Events",
      value: "4,523",
      description: "Last 30 days",
      icon: History,
      trend: "+324",
      trendLabel: "from last month",
      color: "primary",
    },
    {
      title: "Anomalies Detected",
      value: "3",
      description: "Flagged for review",
      icon: AlertTriangle,
      trend: "2",
      trendLabel: "require attention",
      color: "warning",
    },
    {
      title: "Custody Transfers",
      value: "156",
      description: "This month",
      icon: FileText,
      trend: "+18%",
      trendLabel: "activity increase",
      color: "accent",
    },
    {
      title: "Compliance Score",
      value: "98.7%",
      description: "Policy adherence",
      icon: ShieldCheck,
      trend: "A+",
      trendLabel: "rating",
      color: "success",
    },
  ];

  const recentEvents = [
    { id: "EV-2024-0892", action: "Custody transfer completed", actor: "Custodian J. Sharma", time: "12 min ago", block: "#1,234,892", type: "transfer" },
    { id: "EV-2024-0891", action: "Forensic analysis uploaded", actor: "Analyst M. Patel", time: "45 min ago", block: "#1,234,891", type: "analysis" },
    { id: "EV-2024-0890", action: "New evidence registered", actor: "Reporter K. Singh", time: "1 hour ago", block: "#1,234,890", type: "register" },
    { id: "EV-2024-0889", action: "65B Certificate generated", actor: "Prosecutor L. Rao", time: "2 hours ago", block: "#1,234,889", type: "certificate" },
    { id: "EV-2024-0888", action: "Custody accepted", actor: "Custodian J. Sharma", time: "3 hours ago", block: "#1,234,888", type: "accept" },
  ];

  const flaggedItems = [
    { 
      id: "EV-2024-0875", 
      issue: "Rapid sequential transfers", 
      detail: "3 custody transfers in 2 hours - unusual pattern", 
      severity: "medium",
      detectedAt: "2 hours ago"
    },
    { 
      id: "EV-2024-0862", 
      issue: "Unusual access time", 
      detail: "Evidence accessed at 3:42 AM outside normal hours", 
      severity: "low",
      detectedAt: "Yesterday"
    },
    { 
      id: "EV-2024-0855", 
      issue: "Multiple failed access attempts", 
      detail: "5 failed access attempts before successful login", 
      severity: "medium",
      detectedAt: "2 days ago"
    },
  ];

  const complianceMetrics = [
    { label: "Evidence Registration", score: 100, status: "compliant" },
    { label: "Custody Transfers", score: 98, status: "compliant" },
    { label: "Access Logging", score: 100, status: "compliant" },
    { label: "Hash Verification", score: 100, status: "compliant" },
    { label: "65B Certificates", score: 95, status: "compliant" },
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
            <Eye className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">External Auditor</h2>
            <p className="text-muted-foreground">
              Audit and compliance verification
            </p>
          </div>
        </div>
      </div>

      {/* Role info banner */}
      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3 animate-fade-in">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <Link2 className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Full Read-Only Audit Access</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            You have complete visibility into all blockchain records and system activity. You cannot alter any data - this separation ensures transparency and builds institutional trust.
          </p>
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

      {/* Main content grid */}
      <div className="grid gap-6 lg:grid-cols-5 stagger-children">
        {/* Blockchain Audit Log - Takes 3 columns */}
        <Card className="lg:col-span-3 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Blockchain Audit Trail
                </CardTitle>
                <CardDescription>Immutable chain of custody events</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-success mr-1.5 animate-pulse" />
                  Live
                </Badge>
                <Button size="sm" variant="outline" className="gap-1">
                  <Download className="h-3 w-3" />
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentEvents.map((event, i) => (
                <div 
                  key={i} 
                  className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors group"
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-success/10 shrink-0">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="outline" className="font-mono text-xs shrink-0">
                        {event.id}
                      </Badge>
                      <span className="text-sm font-medium">{event.action}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      By {event.actor}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <Badge className="bg-accent/10 text-accent border-0 text-[10px] font-mono">
                        Block {event.block}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {event.time}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="shrink-0">
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Compliance & Anomalies - Takes 2 columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Compliance Metrics */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-5 w-5 text-success" />
                Compliance Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {complianceMetrics.map((metric, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{metric.label}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-success rounded-full transition-all"
                          style={{ width: `${metric.score}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono font-medium w-10">{metric.score}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Flagged Items */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  Anomalies Detected
                </CardTitle>
                <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20 text-xs">
                  {flaggedItems.length} items
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {flaggedItems.map((item, i) => (
                  <div 
                    key={i} 
                    className="p-3 rounded-xl bg-warning/5 border border-warning/20 hover:bg-warning/10 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {item.id}
                      </Badge>
                      <Badge 
                        className={cn(
                          "text-[10px] capitalize",
                          item.severity === "medium" 
                            ? "bg-warning/10 text-warning border-warning/20" 
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {item.severity}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium">{item.issue}</p>
                    <p className="text-[11px] text-muted-foreground mt-1">{item.detail}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] text-muted-foreground">{item.detectedAt}</span>
                      <Button size="sm" variant="ghost" className="h-7 text-xs">
                        Investigate
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AuditorDashboard;
