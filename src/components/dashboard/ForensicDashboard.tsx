import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FlaskConical, FileText, CheckCircle2, Clock, TrendingUp, Play, Microscope, Upload, Link2, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

const ForensicDashboard = () => {
  const stats = [
    {
      title: "Assigned to Me",
      value: "7",
      description: "Pending analysis",
      icon: Clock,
      trend: "2",
      trendLabel: "high priority",
      color: "warning",
    },
    {
      title: "Analysis In Progress",
      value: "3",
      description: "Active work",
      icon: FlaskConical,
      trend: "1",
      trendLabel: "near completion",
      color: "accent",
    },
    {
      title: "Reports Submitted",
      value: "45",
      description: "This quarter",
      icon: CheckCircle2,
      trend: "+8",
      trendLabel: "this month",
      color: "success",
    },
  ];

  const assignedEvidence = [
    { 
      id: "EV-2024-0875", 
      name: "Seized Hard Drive (500GB)", 
      case: "Case #2024-FIR-1220", 
      priority: "high", 
      type: "Hard Drive",
      assignedBy: "Case Supervisor R. Kumar",
      assignedAt: "Today",
      hash: "a1b2c3d4e5f6..."
    },
    { 
      id: "EV-2024-0871", 
      name: "Mobile Device - Samsung S21", 
      case: "Case #2024-FIR-1218", 
      priority: "normal", 
      type: "Mobile Device",
      assignedBy: "Case Supervisor M. Rao",
      assignedAt: "Yesterday",
      hash: "f6e5d4c3b2a1..."
    },
    { 
      id: "EV-2024-0868", 
      name: "Network Traffic Logs", 
      case: "Case #2024-FIR-1215", 
      priority: "normal", 
      type: "Network Logs",
      assignedBy: "Case Supervisor S. Iyer",
      assignedAt: "2 days ago",
      hash: "9a8b7c6d5e4f..."
    },
    { 
      id: "EV-2024-0865", 
      name: "Email Archive (PST)", 
      case: "Case #2024-FIR-1212", 
      priority: "low", 
      type: "Email Archive",
      assignedBy: "Case Supervisor A. Nair",
      assignedAt: "3 days ago",
      hash: "3c4d5e6f7a8b..."
    },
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-destructive/10 text-destructive border-destructive/20";
      case "normal": return "bg-warning/10 text-warning border-warning/20";
      case "low": return "bg-muted text-muted-foreground border-muted";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="animate-fade-in-up">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <FlaskConical className="h-5 w-5 text-accent" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Forensic Analyst</h2>
            <p className="text-muted-foreground">
              Evidence analysis and report submission
            </p>
          </div>
        </div>
      </div>

      {/* Role responsibility banner */}
      <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 flex items-start gap-3 animate-fade-in">
        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
          <Link2 className="h-4 w-4 text-accent" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Immutable Access Logging</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every time you access evidence, it's logged on the blockchain. Your forensic reports are hashed and stored immutably, ensuring complete transparency.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-3 stagger-children">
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

      {/* Assigned Evidence */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Microscope className="h-5 w-5 text-accent" />
                Assigned Evidence
              </CardTitle>
              <CardDescription>Items awaiting your forensic analysis</CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {assignedEvidence.length} items
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {assignedEvidence.map((item, i) => (
              <div 
                key={i} 
                className="flex flex-col lg:flex-row lg:items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 group gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                    item.priority === "high" ? "bg-destructive/10" : "bg-accent/10"
                  )}>
                    <FlaskConical className={cn(
                      "h-6 w-6",
                      item.priority === "high" ? "text-destructive" : "text-accent"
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
                      <Badge className={cn("text-xs capitalize", getPriorityColor(item.priority))}>
                        {item.priority} priority
                      </Badge>
                    </div>
                    <p className="font-medium text-sm group-hover:text-primary transition-colors">
                      {item.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {item.case} • Assigned by {item.assignedBy}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Hash className="h-3 w-3 text-muted-foreground" />
                      <code className="text-[10px] text-muted-foreground font-mono">{item.hash}</code>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{item.assignedAt}</span>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="border-accent/30 hover:bg-accent/10 hover:text-accent transition-all"
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Start Analysis
                  </Button>
                  <Button 
                    size="sm"
                    className="bg-gradient-to-r from-accent to-primary text-white hover:opacity-90"
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    Submit Report
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tools and Guidelines */}
      <div className="grid gap-6 md:grid-cols-2 stagger-children">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Analysis Tools</CardTitle>
            <CardDescription>Approved forensic software</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {["EnCase", "FTK", "Autopsy", "Cellebrite", "Wireshark", "Volatility"].map((tool, i) => (
                <div key={i} className="p-2 rounded-lg bg-muted/30 text-center">
                  <span className="text-xs font-medium">{tool}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Report Guidelines</CardTitle>
            <CardDescription>Required for submission</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                <span>Complete methodology description</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                <span>Tools used with version numbers</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                <span>Hash verification at each step</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                <span>Findings with supporting evidence</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForensicDashboard;
