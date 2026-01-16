import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Clock, CheckCircle2, TrendingUp, Plus, Video, Image, FileAudio, File, Link2, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

const UploaderDashboard = () => {
  const navigate = useNavigate();

  const stats = [
    {
      title: "My Submissions",
      value: "14",
      description: "Total evidence uploaded",
      icon: Upload,
      trend: "+3",
      trendLabel: "this week",
      color: "primary",
    },
    {
      title: "Pending Acceptance",
      value: "3",
      description: "Awaiting custodian",
      icon: Clock,
      trend: "2",
      trendLabel: "from yesterday",
      color: "warning",
    },
    {
      title: "Verified & Stored",
      value: "11",
      description: "Chain verified",
      icon: CheckCircle2,
      trend: "100%",
      trendLabel: "hash integrity",
      color: "success",
    },
  ];

  const recentSubmissions = [
    { 
      id: "EV-2024-0892", 
      name: "CCTV Footage - Main Entrance", 
      case: "Case #2024-FIR-1234", 
      type: "VIDEO", 
      size: "2.4 GB", 
      status: "pending",
      hash: "a1b2c3d4e5f6...",
      uploadedAt: "12 min ago"
    },
    { 
      id: "EV-2024-0891", 
      name: "Crime Scene Photos (Set A)", 
      case: "Case #2024-FIR-1233", 
      type: "IMAGE", 
      size: "156 MB", 
      status: "accepted",
      hash: "f6e5d4c3b2a1...",
      uploadedAt: "2 hours ago"
    },
    { 
      id: "EV-2024-0890", 
      name: "Witness Audio Recording", 
      case: "Case #2024-FIR-1232", 
      type: "AUDIO", 
      size: "45 MB", 
      status: "accepted",
      hash: "9a8b7c6d5e4f...",
      uploadedAt: "Yesterday"
    },
    { 
      id: "EV-2024-0889", 
      name: "Seized Document Scans", 
      case: "Case #2024-FIR-1231", 
      type: "DOCUMENT", 
      size: "24 MB", 
      status: "accepted",
      hash: "3c4d5e6f7a8b...",
      uploadedAt: "2 days ago"
    },
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "VIDEO": return Video;
      case "IMAGE": return Image;
      case "AUDIO": return FileAudio;
      default: return File;
    }
  };

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; glow: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)]" },
      warning: { bg: "bg-warning/10", text: "text-warning", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--warning)/0.4)]" },
      success: { bg: "bg-success/10", text: "text-success", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--success)/0.4)]" },
    };
    return colors[color] || colors.primary;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Upload className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Evidence Reporter</h2>
            <p className="text-muted-foreground">
              Upload and track your evidence submissions
            </p>
          </div>
        </div>
        <Button 
          onClick={() => navigate("/evidence/new")} 
          size="lg"
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-all duration-300 shadow-lg hover:shadow-xl w-full sm:w-auto"
        >
          <Plus className="mr-2 h-5 w-5" />
          Submit New Evidence
        </Button>
      </div>

      {/* Info banner */}
      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3 animate-fade-in">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <Link2 className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Blockchain-Verified Evidence</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every file you upload is hashed using SHA-256 and recorded on the blockchain. This establishes origin authenticity and proves who collected the evidence first.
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

      {/* Recent Submissions */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Recent Submissions
              </CardTitle>
              <CardDescription>Your evidence uploads with blockchain verification</CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {recentSubmissions.length} items
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentSubmissions.map((item, i) => {
              const TypeIcon = getTypeIcon(item.type);
              return (
                <div 
                  key={i} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 group gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                      item.status === "pending" ? "bg-warning/10" : "bg-success/10"
                    )}>
                      <TypeIcon className={cn(
                        "h-6 w-6",
                        item.status === "pending" ? "text-warning" : "text-success"
                      )} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs shrink-0">
                          {item.id}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {item.type}
                        </Badge>
                        <Badge 
                          className={cn(
                            "text-xs capitalize",
                            item.status === "pending" 
                              ? "bg-warning/10 text-warning border-warning/20" 
                              : "bg-success/10 text-success border-success/20"
                          )}
                        >
                          {item.status === "pending" ? "Pending Acceptance" : "In Storage"}
                        </Badge>
                      </div>
                      <p className="font-medium text-sm group-hover:text-primary transition-colors truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.case} • {item.size}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Hash className="h-3 w-3 text-muted-foreground" />
                        <code className="text-[10px] text-muted-foreground font-mono">{item.hash}</code>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <span className="text-xs text-muted-foreground">{item.uploadedAt}</span>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="text-xs"
                      onClick={() => navigate(`/evidence/${item.id}`)}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UploaderDashboard;
