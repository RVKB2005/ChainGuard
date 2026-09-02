import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Scale, FolderOpen, FileCheck, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { caseApi, certificateApi } from "@/lib/api";

interface CaseItem {
  id: string;
  case_number: string;
  title: string;
  status: string;
  evidence_count?: number;
  created_at: string;
}

const ProsecutorDashboard = () => {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [caseStats, setCaseStats] = useState({ open: 0, in_court: 0, closed: 0, total_evidence: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [casesRes, certsRes, statsRes] = await Promise.all([
        caseApi.getAll({ limit: 10 }).catch(() => ({ data: { cases: [] } })),
        certificateApi.getAll({ limit: 5 }).catch(() => ({ data: { certificates: [] } })),
        caseApi.getStats().catch(() => ({ data: { cases: { open_cases: 0, in_court_cases: 0, closed_cases: 0 } } }))
      ]);
      
      const cases = casesRes.data?.cases || [];
      setCases(cases.slice(0, 5));
      setCertificates(certsRes.data?.certificates || []);
      
      // Calculate total evidence across all cases
      const totalEvidence = cases.reduce((sum: number, c: any) => sum + (c.evidence_count || 0), 0);
      
      setCaseStats({
        open: parseInt(statsRes.data?.cases?.open_cases || '0'),
        in_court: parseInt(statsRes.data?.cases?.in_court_cases || '0'),
        closed: parseInt(statsRes.data?.cases?.closed_cases || '0'),
        total_evidence: totalEvidence
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { title: "Active Cases", value: caseStats.open, description: "Open investigations", icon: FolderOpen, color: "primary" },
    { title: "In Court", value: caseStats.in_court, description: "Cases in proceedings", icon: Scale, color: "warning" },
    { title: "Total Evidence", value: caseStats.total_evidence, description: "Across all cases", icon: FileText, color: "accent" },
    { title: "Certificates", value: certificates.length, description: "65B certificates generated", icon: FileCheck, color: "success" },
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
    return configs[status] || "bg-muted text-muted-foreground";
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
            <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
              <Scale className="h-5 w-5 text-warning" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Prosecution Dashboard</h2>
              <p className="text-muted-foreground">Manage cases and generate court documents</p>
            </div>
          </div>
          <Button onClick={() => navigate('/certificates')} className="bg-gradient-primary">
            <FileCheck className="mr-2 h-4 w-4" />
            View Certificates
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Cases</CardTitle>
            <CardDescription>Cases with evidence for prosecution</CardDescription>
          </CardHeader>
          <CardContent>
            {cases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No cases found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cases.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/cases/${item.id}`)}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono text-xs">{item.case_number}</Badge>
                        <Badge className={cn("border-0 text-xs", getStatusBadge(item.status))}>{item.status.replace(/_/g, " ")}</Badge>
                      </div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{item.evidence_count || 0} evidence items • {formatDate(item.created_at)}</p>
                    </div>
                    <Button size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/cases/${item.id}`); }}>
                      View Case
                    </Button>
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
            <CardTitle>Recent Certificates</CardTitle>
            <CardDescription>Section 65B certificates generated</CardDescription>
          </CardHeader>
          <CardContent>
            {certificates.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No certificates generated yet</p>
                <Button variant="link" onClick={() => navigate('/cases')}>Browse cases to generate certificates</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {certificates.map((cert) => (
                  <div key={cert.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono text-xs">{cert.certificate_number}</Badge>
                      </div>
                      <p className="text-sm">Evidence: {cert.evidence_number || cert.evidence_id?.substring(0, 8)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{cert.certifier_name} • {formatDate(cert.generated_at)}</p>
                    </div>
                    <Button size="sm" onClick={() => navigate('/certificates')}>View</Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProsecutorDashboard;
