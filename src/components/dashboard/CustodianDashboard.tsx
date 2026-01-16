import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Clock, FileText, ArrowRightLeft, TrendingUp, CheckCircle2, FlaskConical, XCircle, FileCheck, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";

const CustodianDashboard = () => {
  const stats = [
    {
      title: "Pending Accept",
      value: "8",
      description: "Require your action",
      icon: Clock,
      trend: "3",
      trendLabel: "urgent",
      color: "warning",
    },
    {
      title: "In Secure Storage",
      value: "342",
      description: "Under your custody",
      icon: ShieldCheck,
      trend: "+12",
      trendLabel: "this week",
      color: "success",
    },
    {
      title: "Active Transfers",
      value: "5",
      description: "In transit",
      icon: ArrowRightLeft,
      trend: "2",
      trendLabel: "outgoing",
      color: "accent",
    },
    {
      title: "With Forensic Lab",
      value: "12",
      description: "Under analysis",
      icon: FlaskConical,
      trend: "4",
      trendLabel: "pending return",
      color: "primary",
    },
  ];

  const pendingItems = [
    { 
      id: "EV-2024-0892", 
      name: "CCTV Footage - Main Entrance", 
      uploader: "Officer J. Singh", 
      case: "FIR #2024-1234",
      time: "12 min ago", 
      priority: "high",
      size: "2.4 GB",
      type: "VIDEO"
    },
    { 
      id: "EV-2024-0891", 
      name: "Crime Scene Photos (Set A)", 
      uploader: "SI M. Sharma", 
      case: "FIR #2024-1233",
      time: "2 hours ago", 
      priority: "normal",
      size: "156 MB",
      type: "IMAGE"
    },
    { 
      id: "EV-2024-0890", 
      name: "Witness Audio Recording", 
      uploader: "Constable K. Patel", 
      case: "FIR #2024-1232",
      time: "3 hours ago", 
      priority: "normal",
      size: "45 MB",
      type: "AUDIO"
    },
  ];

  const storageActions = [
    { label: "Accept into custody", description: "Verify hash and take custody", icon: CheckCircle2, color: "success" },
    { label: "Reject submission", description: "Return with comments", icon: XCircle, color: "destructive" },
    { label: "Generate 65B Certificate", description: "Court-compliant document", icon: FileCheck, color: "primary" },
    { label: "Initiate Transfer", description: "To lab or investigator", icon: ArrowRightLeft, color: "accent" },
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
          <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 text-success" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Evidence Custodian</h2>
            <p className="text-muted-foreground">
              Manage secure custody and controlled transfers
            </p>
          </div>
        </div>
      </div>

      {/* Role responsibility banner */}
      <div className="p-4 rounded-xl bg-success/5 border border-success/20 flex items-start gap-3 animate-fade-in">
        <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center shrink-0 mt-0.5">
          <Link2 className="h-4 w-4 text-success" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Smart Contract Protection</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every custody acceptance and transfer is recorded immutably on blockchain. You can generate Section 65B certificates for court submission directly from this dashboard.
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
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pending Acceptance - Takes 2 columns */}
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-warning" />
                  Pending Acceptance
                </CardTitle>
                <CardDescription>Evidence awaiting your custody confirmation</CardDescription>
              </div>
              <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">
                {pendingItems.length} pending
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingItems.map((item, i) => (
                <div 
                  key={i} 
                  className="flex flex-col lg:flex-row lg:items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 group gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                      item.priority === "high" ? "bg-destructive/10" : "bg-warning/10"
                    )}>
                      <FileText className={cn(
                        "h-6 w-6",
                        item.priority === "high" ? "text-destructive" : "text-warning"
                      )} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs">
                          {item.id}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {item.type}
                        </Badge>
                        {item.priority === "high" && (
                          <Badge className="bg-destructive/10 text-destructive border-0 text-xs">
                            High Priority
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium text-sm group-hover:text-primary transition-colors">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.case} • {item.size} • Uploaded by {item.uploader}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="border-destructive/30 text-destructive hover:bg-destructive/10"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                    <Button 
                      size="sm" 
                      className="bg-gradient-to-r from-success to-accent text-white hover:opacity-90"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Accept
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions - Takes 1 column */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success" />
              Custody Actions
            </CardTitle>
            <CardDescription>Available operations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {storageActions.map((action, i) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={i}
                    variant="outline"
                    className={cn(
                      "w-full justify-start h-auto py-3 px-4 hover:bg-muted/50 group",
                      action.color === "success" && "border-success/30 hover:border-success/50",
                      action.color === "destructive" && "border-destructive/30 hover:border-destructive/50",
                      action.color === "primary" && "border-primary/30 hover:border-primary/50",
                      action.color === "accent" && "border-accent/30 hover:border-accent/50"
                    )}
                  >
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center mr-3 transition-transform group-hover:scale-110",
                      action.color === "success" && "bg-success/10",
                      action.color === "destructive" && "bg-destructive/10",
                      action.color === "primary" && "bg-primary/10",
                      action.color === "accent" && "bg-accent/10"
                    )}>
                      <Icon className={cn(
                        "h-4 w-4",
                        action.color === "success" && "text-success",
                        action.color === "destructive" && "text-destructive",
                        action.color === "primary" && "text-primary",
                        action.color === "accent" && "text-accent"
                      )} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium">{action.label}</p>
                      <p className="text-[10px] text-muted-foreground">{action.description}</p>
                    </div>
                  </Button>
                );
              })}
            </div>

            {/* 65B Certificate highlight */}
            <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <FileCheck className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">Section 65B Ready</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Generate court-compliant certificates with file hash, blockchain transaction ID, timestamps, and system details automatically filled in.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CustodianDashboard;
