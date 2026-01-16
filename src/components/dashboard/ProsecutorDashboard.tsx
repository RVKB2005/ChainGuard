import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, ShieldCheck, Download, TrendingUp, Briefcase, Eye, Scale, FileCheck, Link2, CheckCircle2, Hash, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

const ProsecutorDashboard = () => {
  const stats = [
    {
      title: "Active Cases",
      value: "12",
      description: "With digital evidence",
      icon: Briefcase,
      trend: "+2",
      trendLabel: "new this week",
      color: "primary",
    },
    {
      title: "Verified Evidence",
      value: "87",
      description: "Chain intact",
      icon: ShieldCheck,
      trend: "100%",
      trendLabel: "blockchain verified",
      color: "success",
    },
    {
      title: "65B Certificates",
      value: "34",
      description: "Generated this month",
      icon: FileCheck,
      trend: "+12",
      trendLabel: "from last month",
      color: "accent",
    },
  ];

  const recentCases = [
    { 
      id: "CASE-2024-FIR-1234", 
      title: "Cyber Fraud Investigation", 
      items: 8, 
      updated: "Today", 
      status: "active",
      certificates: 3,
      verified: true
    },
    { 
      id: "CASE-2024-FIR-1233", 
      title: "Data Theft Corporate Espionage", 
      items: 12, 
      updated: "Yesterday", 
      status: "active",
      certificates: 5,
      verified: true
    },
    { 
      id: "CASE-2024-FIR-1232", 
      title: "Online Harassment Case", 
      items: 5, 
      updated: "2 days ago", 
      status: "court",
      certificates: 5,
      verified: true
    },
    { 
      id: "CASE-2024-FIR-1231", 
      title: "Financial Fraud via Banking Apps", 
      items: 15, 
      updated: "3 days ago", 
      status: "active",
      certificates: 8,
      verified: true
    },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; glow: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)]" },
      accent: { bg: "bg-accent/10", text: "text-accent", glow: "group-hover:shadow-[0_0_30px_-5px_hsl(var(--accent)/0.4)]" },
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
            <Scale className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Prosecutor Dashboard</h2>
            <p className="text-muted-foreground">
              Legal validation and court presentation
            </p>
          </div>
        </div>
      </div>

      {/* USP Banner - Section 65B */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-success/10 via-success/5 to-primary/10 border border-success/30 flex items-start gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center shrink-0">
          <FileCheck className="h-6 w-6 text-success" />
        </div>
        <div className="flex-1">
          <p className="text-lg font-semibold text-foreground">Section 65B Certificate Generation</p>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
            ChainGuard automatically generates court-compliant Section 65B certificates for electronic evidence in Indian courts. 
            Download evidence files with their 65B certificate and full blockchain-backed chain-of-custody reports.
          </p>
          <div className="flex items-center gap-4 mt-3">
            <Badge className="bg-success/20 text-success border-0">Auto-filled hash</Badge>
            <Badge className="bg-success/20 text-success border-0">Blockchain TX ID</Badge>
            <Badge className="bg-success/20 text-success border-0">Timestamps</Badge>
            <Badge className="bg-success/20 text-success border-0">System details</Badge>
          </div>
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

      {/* Cases with Evidence */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                Cases with Digital Evidence
              </CardTitle>
              <CardDescription>Verify evidence and download court-ready documents</CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {recentCases.length} active cases
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentCases.map((item, i) => (
              <div 
                key={i} 
                className="p-5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 group"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 shrink-0">
                      <Briefcase className="h-6 w-6 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs">
                          {item.id}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {item.items} evidence items
                        </Badge>
                        {item.status === "court" && (
                          <Badge className="bg-accent/10 text-accent border-0 text-xs">
                            In Court
                          </Badge>
                        )}
                        {item.verified && (
                          <Badge className="bg-success/10 text-success border-0 text-xs">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium text-base group-hover:text-primary transition-colors">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Last updated {item.updated} • {item.certificates} certificates generated
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="border-primary/30 hover:bg-primary/10 hover:text-primary"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View Evidence
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="border-success/30 hover:bg-success/10 hover:text-success"
                    >
                      <FileCheck className="h-4 w-4 mr-1" />
                      65B Certificates
                    </Button>
                    <Button 
                      size="sm"
                      className="bg-gradient-to-r from-primary to-accent text-white hover:opacity-90"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download All
                    </Button>
                  </div>
                </div>

                {/* Quick verification info */}
                <div className="mt-4 pt-4 border-t border-border/50">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Link2 className="h-3.5 w-3.5 text-success" />
                      <span className="text-muted-foreground">Blockchain:</span>
                      <code className="font-mono text-success">Verified</code>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">All hashes:</span>
                      <code className="font-mono text-foreground">Intact</code>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">Chain of Custody:</span>
                      <code className="font-mono text-foreground">Unbroken</code>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Court presentation quick guide */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-accent" />
            Court Presentation Guide
          </CardTitle>
          <CardDescription>Steps for presenting digital evidence</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            {[
              { step: "1", title: "Verify Hash", desc: "Independently verify SHA-256 hash matches blockchain record" },
              { step: "2", title: "Review CoC", desc: "Download complete chain-of-custody report with all events" },
              { step: "3", title: "Get 65B Cert", desc: "Generate Section 65B certificate with all required details" },
              { step: "4", title: "Present", desc: "Submit evidence with cryptographic proof to court" },
            ].map((item, i) => (
              <div key={i} className="p-4 rounded-xl bg-muted/30 text-center">
                <div className="w-8 h-8 rounded-full bg-accent/20 text-accent font-bold text-sm flex items-center justify-center mx-auto mb-2">
                  {item.step}
                </div>
                <p className="font-medium text-sm mb-1">{item.title}</p>
                <p className="text-[11px] text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProsecutorDashboard;
