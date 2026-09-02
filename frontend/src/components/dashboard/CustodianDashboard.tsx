import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, FolderOpen, CheckCircle2, XCircle, ShieldCheck, Loader2, Key } from "lucide-react";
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

interface AccessRequest {
  id: string;
  evidence_id: string;
  evidence_number?: string;
  requester_name?: string;
  reason: string;
  created_at: string;
}

const CustodianDashboard = () => {
  const navigate = useNavigate();
  const [recentCases, setRecentCases] = useState<CaseWithEvidence[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [stats, setStats] = useState({ total_cases: 0, total_evidence: 0, pending_requests: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [casesRes, requestsRes] = await Promise.all([
        caseApi.getAll({ limit: 10 }).catch(() => ({ data: { cases: [] } })),
        accessRequestApi.getPending().catch(() => ({ data: { requests: [] } }))
      ]);
      
      const cases = casesRes.data?.cases || [];
      const requests = requestsRes.data?.requests || [];
      
      setRecentCases(cases.slice(0, 5));
      setAccessRequests(requests.slice(0, 5));
      
      // Calculate total evidence across all cases
      const totalEvidence = cases.reduce((sum: number, c: any) => sum + (c.evidence_count || 0), 0);
      
      setStats({
        total_cases: cases.length,
        total_evidence: totalEvidence,
        pending_requests: requests.length
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const stats_cards = [
    { title: "Active Cases", value: stats.total_cases, description: "Cases with evidence", icon: FolderOpen, color: "primary" },
    { title: "Total Evidence", value: stats.total_evidence, description: "Items under custody", icon: Package, color: "accent" },
    { title: "Access Requests", value: stats.pending_requests, description: "Pending approval", icon: Key, color: "warning" },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      accent: { bg: "bg-accent/10", text: "text-accent" },
      warning: { bg: "bg-warning/10", text: "text-warning" },
      success: { bg: "bg-success/10", text: "text-success" },
      destructive: { bg: "bg-destructive/10", text: "text-destructive" },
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
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Evidence Custody Management</h2>
              <p className="text-muted-foreground">Manage evidence custody and access requests</p>
            </div>
          </div>
          <Button onClick={() => navigate('/access-requests')} className="bg-gradient-primary">
            <Key className="mr-2 h-4 w-4" />
            Access Requests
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
            <CardDescription>Cases containing evidence under your custody</CardDescription>
          </CardHeader>
          <CardContent>
            {recentCases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No cases with evidence</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentCases.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono text-xs">{item.case_number}</Badge>
                        <Badge className={cn("border-0 text-xs", getStatusBadge(item.status))}>{item.status.replace(/_/g, " ")}</Badge>
                      </div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{item.evidence_count || 0} evidence items • {formatTimeAgo(item.created_at)}</p>
                    </div>
                    <Button size="sm" onClick={() => navigate(`/cases/${item.id}`)}>Manage</Button>
                  </div>
                ))}
              </div>
            )}
            {recentCases.length > 0 && (
              <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/cases')}>
                View All Cases
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Pending Access Requests</CardTitle>
            <CardDescription>Evidence access requests awaiting approval</CardDescription>
          </CardHeader>
          <CardContent>
            {accessRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-success" />
                <p>No pending access requests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {accessRequests.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono text-xs">{item.evidence_number || item.evidence_id.substring(0, 8)}</Badge>
                        <Badge className="bg-warning/10 text-warning border-0 text-xs">Pending</Badge>
                      </div>
                      <p className="text-sm">{item.reason}</p>
                      <p className="text-xs text-muted-foreground mt-1">From {item.requester_name || 'Unknown'} • {formatTimeAgo(item.requested_at)}</p>
                    </div>
                    <Button size="sm" onClick={() => navigate('/access-requests')}>Review</Button>
                  </div>
                ))}
              </div>
            )}
            {accessRequests.length > 0 && (
              <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/access-requests')}>
                View All Requests
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CustodianDashboard;
