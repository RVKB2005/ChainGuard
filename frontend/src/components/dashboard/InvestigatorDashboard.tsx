import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FolderOpen, Eye, Users, Clock, CheckCircle2, Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { caseApi } from "@/lib/api";

interface CaseItem {
  id: string;
  case_number: string;
  title: string;
  evidence_count: number;
  status: string;
  created_at: string;
}

const InvestigatorDashboard = () => {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [caseStats, setCaseStats] = useState({ 
    total_cases: 0, 
    open_cases: 0, 
    in_court_cases: 0, 
    total_evidence: 0 
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [casesRes, statsRes] = await Promise.all([
        caseApi.getAll({ limit: 10 }).catch(() => ({ data: { cases: [] } })),
        caseApi.getStats().catch(() => ({ data: { cases: {} } }))
      ]);
      
      const cases = casesRes.data?.cases || [];
      setCases(cases.slice(0, 5));
      
      // Calculate evidence statistics
      const totalEvidence = cases.reduce((sum: number, c: any) => sum + (c.evidence_count || 0), 0);
      
      const stats = statsRes.data?.cases || {};
      setCaseStats({
        total_cases: parseInt(stats.total_cases || '0'),
        open_cases: parseInt(stats.open_cases || '0'),
        in_court_cases: parseInt(stats.in_court_cases || '0'),
        total_evidence: totalEvidence
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { title: "Total Cases", value: caseStats.total_cases, description: "All investigation cases", icon: FolderOpen, color: "primary" },
    { title: "Open Cases", value: caseStats.open_cases, description: "Active investigations", icon: Eye, color: "success" },
    { title: "In Court", value: caseStats.in_court_cases, description: "Legal proceedings", icon: Users, color: "warning" },
    { title: "Total Evidence", value: caseStats.total_evidence, description: "Across all cases", icon: CheckCircle2, color: "accent" },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      warning: { bg: "bg-warning/10", text: "text-warning" },
      success: { bg: "bg-success/10", text: "text-success" },
      accent: { bg: "bg-accent/10", text: "text-accent" },
    };
    return colors[color] || colors.primary;
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, string> = {
      OPEN: "bg-success/10 text-success",
      IN_COURT: "bg-warning/10 text-warning",
      CLOSED: "bg-muted text-muted-foreground",
    };
    return configs[status] || "bg-success/10 text-success";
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <FolderOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Case Investigation</h2>
              <p className="text-muted-foreground">Manage investigation cases and monitor evidence</p>
            </div>
          </div>
          <Button onClick={() => navigate('/cases')} className="bg-gradient-primary">
            <Plus className="mr-2 h-4 w-4" />
            New Case
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const colorClasses = getColorClasses(stat.color);
          return (
            <Card key={stat.title} className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", colorClasses.bg)}>
                  <Icon className={cn("h-5 w-5", colorClasses.text)} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle>Active Cases</CardTitle>
          <CardDescription>Cases under your supervision</CardDescription>
        </CardHeader>
        <CardContent>
          {cases.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FolderOpen className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
              <p>No active cases assigned</p>
              <Button variant="link" onClick={() => navigate('/cases')}>Create a new case</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {cases.map((caseItem) => (
                <div key={caseItem.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="font-mono text-xs">{caseItem.case_number}</Badge>
                      <Badge className={cn("border-0 text-xs", getStatusBadge(caseItem.status))}>{caseItem.status.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-sm font-medium">{caseItem.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {caseItem.evidence_count || 0} evidence items • Created {formatTimeAgo(caseItem.created_at)}
                    </p>
                  </div>
                  <Button size="sm" onClick={() => navigate(`/cases/${caseItem.id}`)}>View Case</Button>
                </div>
              ))}
            </div>
          )}
          {cases.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/cases')}>
              View All Cases
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InvestigatorDashboard;