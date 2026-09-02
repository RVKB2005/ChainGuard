import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FlaskConical, FolderOpen, Clock, CheckCircle2, Loader2, Key, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { caseApi, accessRequestApi } from "@/lib/api";

interface CaseWithEvidence {
  id: string;
  case_number: string;
  title: string;
  status: string;
  evidence_count?: number;
  created_at: string;
}

const ForensicDashboard = () => {
  const navigate = useNavigate();
  const [availableCases, setAvailableCases] = useState<CaseWithEvidence[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [stats, setStats] = useState({ total_cases: 0, accessible_evidence: 0, pending_requests: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [casesRes, requestsRes] = await Promise.all([
        caseApi.getAll({ limit: 10 }).catch((error) => {
          console.error('Cases API error:', error);
          return { data: { cases: [] } };
        }),
        accessRequestApi.getMyRequests().catch((error) => {
          console.error('Access requests API error:', error);
          return { data: { requests: [] } };
        })
      ]);
      
      const cases = casesRes.data?.cases || [];
      const requests = requestsRes.data?.requests || [];
      
      setAvailableCases(cases.slice(0, 5));
      setMyRequests(requests.slice(0, 5));
      
      // Calculate accessible evidence (approved requests)
      const accessibleEvidence = requests.filter((r: any) => r.status === 'APPROVED').length;
      const pendingRequests = requests.filter((r: any) => r.status === 'PENDING').length;
      
      setStats({
        total_cases: cases.length,
        accessible_evidence: accessibleEvidence,
        pending_requests: pendingRequests
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setError("Failed to load dashboard data. Please try refreshing the page.");
    } finally {
      setLoading(false);
    }
  };

  const stats_cards = [
    { title: "Available Cases", value: stats.total_cases, description: "Cases with evidence", icon: FolderOpen, color: "primary" },
    { title: "Accessible Evidence", value: stats.accessible_evidence, description: "Approved for analysis", icon: CheckCircle2, color: "success" },
    { title: "Pending Requests", value: stats.pending_requests, description: "Awaiting approval", icon: Clock, color: "warning" },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      warning: { bg: "bg-warning/10", text: "text-warning" },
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
    if (!dateString) return 'Unknown';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid date';
      
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 60) return `${diffMins} min ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} hours ago`;
      return `${Math.floor(diffHours / 24)} days ago`;
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-destructive mb-4">
          <AlertTriangle className="h-12 w-12 mx-auto mb-2" />
          <p className="text-lg font-semibold">Error Loading Dashboard</p>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
        <Button onClick={fetchData} variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <FlaskConical className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Forensic Analysis</h2>
              <p className="text-muted-foreground">Request access to evidence and perform analysis</p>
            </div>
          </div>
          <Button onClick={() => navigate('/access-requests')} className="bg-gradient-primary">
            <Key className="mr-2 h-4 w-4" />
            My Requests
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats_cards.map((stat) => {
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Cases with Evidence</CardTitle>
            <CardDescription>Cases containing evidence for potential analysis</CardDescription>
          </CardHeader>
          <CardContent>
            {availableCases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No cases available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableCases.map((item) => {
                  if (!item || !item.id) return null;
                  return (
                    <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="font-mono text-xs">{item.case_number || 'N/A'}</Badge>
                          <Badge className={cn("border-0 text-xs", getStatusBadge(item.status || 'OPEN'))}>{(item.status || 'OPEN').replace(/_/g, " ")}</Badge>
                        </div>
                        <p className="text-sm font-medium">{item.title || 'Untitled Case'}</p>
                        <p className="text-xs text-muted-foreground mt-1">{item.evidence_count || 0} evidence items • {formatTimeAgo(item.created_at)}</p>
                      </div>
                      <Button size="sm" onClick={() => navigate(`/cases/${item.id}`)}>View Evidence</Button>
                    </div>
                  );
                })}
              </div>
            )}
            {availableCases.length > 0 && (
              <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/cases')}>
                View All Cases
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>My Access Requests</CardTitle>
            <CardDescription>Evidence access requests and their status</CardDescription>
          </CardHeader>
          <CardContent>
            {myRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Key className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No access requests yet</p>
                <Button variant="link" onClick={() => navigate('/cases')}>Browse cases to request access</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {myRequests.map((item) => {
                  if (!item || !item.id) return null;
                  return (
                    <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="font-mono text-xs">{item.evidence_number || item.evidence_id?.substring(0, 8) || 'N/A'}</Badge>
                          <Badge className={cn("border-0 text-xs", 
                            item.status === 'APPROVED' ? "bg-success/10 text-success" :
                            item.status === 'DENIED' ? "bg-destructive/10 text-destructive" :
                            "bg-warning/10 text-warning"
                          )}>{item.status || 'PENDING'}</Badge>
                        </div>
                        <p className="text-sm">{item.reason || 'No reason provided'}</p>
                        <p className="text-xs text-muted-foreground mt-1">{formatTimeAgo(item.requested_at)}</p>
                      </div>
                      {item.status === 'APPROVED' && (
                        <Button size="sm" onClick={() => navigate(`/evidence/${item.evidence_id}`)}>Analyze</Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForensicDashboard;
