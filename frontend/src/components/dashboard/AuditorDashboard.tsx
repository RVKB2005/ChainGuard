import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Shield, Activity, AlertTriangle, CheckCircle2, Loader2, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { auditApi, caseApi } from "@/lib/api";

interface AuditEvent {
  id: string;
  action: string;
  user_name?: string;
  resource_type: string;
  resource_id?: string;
  created_at: string;
}

interface ComplianceMetric {
  label: string;
  score: number;
  status: string;
}

const AuditorDashboard = () => {
  const navigate = useNavigate();
  const [recentEvents, setRecentEvents] = useState<AuditEvent[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [compliance, setCompliance] = useState<any>(null);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [eventsRes, casesRes, summaryRes, complianceRes, anomaliesRes] = await Promise.all([
        auditApi.getLogs({ limit: 5 }).catch(() => ({ data: { logs: [] } })),
        caseApi.getAll({ limit: 5 }).catch(() => ({ data: { cases: [] } })),
        auditApi.getSummary(30).catch(() => ({ data: {} })),
        auditApi.getCompliance().catch(() => ({ data: null })),
        auditApi.getAnomalies().catch(() => ({ data: { anomalies: [] } }))
      ]);
      setRecentEvents(eventsRes.data?.logs || []);
      setCases(casesRes.data?.cases || []);
      setSummary(summaryRes.data);
      setCompliance(complianceRes.data);
      setAnomalies(anomaliesRes.data?.anomalies || anomaliesRes.data || []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { title: "Total Cases", value: cases.length, description: "Cases in system", icon: FolderOpen, color: "primary" },
    { title: "Total Events (30d)", value: summary?.total_actions || 0, description: "Audit log entries", icon: Activity, color: "accent" },
    { title: "Active Users", value: summary?.unique_users || 0, description: "Users with activity", icon: Shield, color: "success" },
    { title: "Anomalies", value: anomalies.length, description: "Flagged activities", icon: AlertTriangle, color: anomalies.length > 0 ? "warning" : "success" },
  ];

  const complianceMetrics: ComplianceMetric[] = compliance ? [
    { label: "Evidence Registration", score: parseFloat(compliance.evidence_registration?.compliance_rate || '100'), status: "compliant" },
    { label: "Custody Transfers", score: parseFloat(compliance.custody_transfers?.compliance_rate || '100'), status: "compliant" },
    { label: "Certificates", score: parseFloat(compliance.certificates?.compliance_rate || '100'), status: "compliant" },
  ] : [];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      accent: { bg: "bg-accent/10", text: "text-accent" },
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
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${Math.floor(diffHours / 24)} days ago`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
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
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <Shield className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Audit Dashboard</h2>
              <p className="text-muted-foreground">Monitor system compliance and case activity</p>
            </div>
          </div>
          <Button onClick={() => navigate('/audit')} className="bg-gradient-primary">
            <Activity className="mr-2 h-4 w-4" />
            Full Audit Log
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Cases</CardTitle>
            <CardDescription>Cases for audit review</CardDescription>
          </CardHeader>
          <CardContent>
            {cases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No cases found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cases.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/cases/${item.id}`)}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono text-xs">{item.case_number}</Badge>
                        <Badge className={cn("border-0 text-xs", getStatusBadge(item.status))}>{item.status?.replace(/_/g, " ")}</Badge>
                      </div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.evidence_count || 0} evidence • {formatDate(item.created_at)}</p>
                    </div>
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

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest audit log entries</CardDescription>
          </CardHeader>
          <CardContent>
            {recentEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No recent activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentEvents.map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{event.action?.replace(/_/g, " ")}</p>
                      <p className="text-xs text-muted-foreground">{event.user_name || 'System'} • {event.resource_type}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatTimeAgo(event.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Compliance Status</CardTitle>
            <CardDescription>Blockchain recording compliance</CardDescription>
          </CardHeader>
          <CardContent>
            {complianceMetrics.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No compliance data available</p>
              </div>
            ) : (
              <div className="space-y-4">
                {complianceMetrics.map((metric) => (
                  <div key={metric.label} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{metric.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{metric.score.toFixed(1)}%</span>
                        {metric.score >= 95 ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-warning" />
                        )}
                      </div>
                    </div>
                    <Progress value={metric.score} className="h-2" />
                  </div>
                ))}
                {compliance?.overall_compliance_score && (
                  <div className="pt-4 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Overall Compliance</span>
                      <Badge className={cn(
                        "text-xs",
                        parseFloat(compliance.overall_compliance_score) >= 95 
                          ? "bg-success/10 text-success" 
                          : "bg-warning/10 text-warning"
                      )}>
                        {parseFloat(compliance.overall_compliance_score).toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuditorDashboard;
