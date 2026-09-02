import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Upload, FolderOpen, Clock, CheckCircle2, Loader2, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { caseApi, evidenceApi } from "@/lib/api";

interface RecentCase {
  id: string;
  case_number: string;
  title: string;
  status: string;
  evidence_count?: number;
  created_at: string;
}

const UploaderDashboard = () => {
  const navigate = useNavigate();
  const [recentCases, setRecentCases] = useState<RecentCase[]>([]);
  const [stats, setStats] = useState({ total_cases: 0, my_evidence: 0, recent_uploads: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [casesResponse, evidenceResponse] = await Promise.all([
        caseApi.getAll({ limit: 10 }),
        evidenceApi.getAll({ limit: 50 })
      ]);
      
      const cases = casesResponse.data?.cases || [];
      const evidence = evidenceResponse.data?.evidence || [];
      
      setRecentCases(cases.slice(0, 5));
      
      // Calculate stats based on cases and evidence
      const recentUploads = evidence.filter((e: any) => {
        const uploadDate = new Date(e.created_at);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return uploadDate >= weekAgo;
      }).length;
      
      setStats({
        total_cases: cases.length,
        my_evidence: evidence.length,
        recent_uploads: recentUploads
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: "Active Cases", value: stats.total_cases, description: "Cases with evidence", icon: FolderOpen, color: "primary" },
    { title: "My Evidence", value: stats.my_evidence, description: "Total evidence uploaded", icon: FileText, color: "accent" },
    { title: "Recent Uploads", value: stats.recent_uploads, description: "This week", icon: Upload, color: "success" },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      accent: { bg: "bg-accent/10", text: "text-accent" },
      success: { bg: "bg-success/10", text: "text-success" },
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
              <h2 className="text-3xl font-bold tracking-tight">Case Evidence Management</h2>
              <p className="text-muted-foreground">Upload evidence to cases and track submissions</p>
            </div>
          </div>
          <Button onClick={() => navigate('/evidence/new')} className="bg-gradient-primary">
            <Upload className="mr-2 h-4 w-4" />
            Upload Evidence
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {statCards.map((stat) => {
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
          <CardTitle>Recent Cases</CardTitle>
          <CardDescription>Cases where you can upload evidence</CardDescription>
        </CardHeader>
        <CardContent>
          {recentCases.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No cases available</p>
              <Button variant="link" onClick={() => navigate('/cases')}>View all cases</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentCases.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/cases/${item.id}`)}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="font-mono text-xs">{item.case_number}</Badge>
                      <Badge className={cn("border-0 text-xs", getStatusBadge(item.status))}>{item.status.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.evidence_count || 0} evidence items • {formatTimeAgo(item.created_at)}</p>
                  </div>
                  <Button size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/cases/${item.id}`); }}>
                    View Case
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UploaderDashboard;
