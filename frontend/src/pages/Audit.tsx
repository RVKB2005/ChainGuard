import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Download, Search, Loader2, RefreshCw, Shield, AlertTriangle, CheckCircle, XCircle, Activity } from "lucide-react";
import { auditApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AuditLog {
  id: string;
  user_id: string;
  user_name?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: string;
  ip_address?: string;
  created_at: string;
}

interface AuditSummary {
  total_actions: number;
  unique_users: number;
  evidence_actions: number;
  transfer_actions: number;
}

interface ComplianceData {
  evidence_registration: {
    total: number;
    blockchain_recorded: number;
    ipfs_stored: number;
    compliance_rate: string;
  };
  custody_transfers: {
    total: number;
    blockchain_recorded: number;
    compliance_rate: string;
  };
  certificates: {
    total: number;
    blockchain_recorded: number;
    compliance_rate: string;
  };
  access_logging: {
    total_accesses_30d: number;
    unique_users: number;
  };
  overall_compliance_score: string;
}

interface Anomaly {
  type: string;
  severity: string;
  description: string;
  user_id?: string;
  user_name?: string;
  timestamp: string;
  details?: any;
}

const Audit = () => {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [compliance, setCompliance] = useState<ComplianceData | null>(null);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingCompliance, setLoadingCompliance] = useState(false);
  const [loadingAnomalies, setLoadingAnomalies] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activeTab, setActiveTab] = useState("logs");

  useEffect(() => {
    fetchLogs();
    fetchSummary();
  }, [actionFilter, startDate, endDate]);

  useEffect(() => {
    if (activeTab === "compliance") {
      fetchCompliance();
    } else if (activeTab === "anomalies") {
      fetchAnomalies();
    }
  }, [activeTab]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (actionFilter !== "all") params.action = actionFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      
      const response = await auditApi.getLogs(params);
      setLogs(response.data.logs || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch audit logs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await auditApi.getSummary(30);
      setSummary(response.data);
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  };

  const fetchCompliance = async () => {
    try {
      setLoadingCompliance(true);
      const response = await auditApi.getCompliance();
      setCompliance(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch compliance data",
        variant: "destructive",
      });
    } finally {
      setLoadingCompliance(false);
    }
  };

  const fetchAnomalies = async () => {
    try {
      setLoadingAnomalies(true);
      const response = await auditApi.getAnomalies();
      setAnomalies(response.data.anomalies || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch anomalies",
        variant: "destructive",
      });
    } finally {
      setLoadingAnomalies(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const params: any = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      
      const response = await auditApi.exportLogs(params);
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export Complete",
        description: "Audit logs have been exported to CSV",
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error.response?.data?.error || "Failed to export logs",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.user_name?.toLowerCase().includes(query) ||
      log.action?.toLowerCase().includes(query) ||
      log.resource_id?.toLowerCase().includes(query) ||
      log.details?.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionBadge = (action: string) => {
    const actionColors: Record<string, string> = {
      EVIDENCE_UPLOADED: "bg-success/10 text-success",
      EVIDENCE_ACCEPTED: "bg-success/10 text-success",
      EVIDENCE_REJECTED: "bg-destructive/10 text-destructive",
      TRANSFER_REQUESTED: "bg-primary/10 text-primary",
      TRANSFER_APPROVED: "bg-success/10 text-success",
      TRANSFER_REJECTED: "bg-destructive/10 text-destructive",
      LOGIN: "bg-muted text-muted-foreground",
      LOGOUT: "bg-muted text-muted-foreground",
    };
    return actionColors[action] || "bg-muted text-muted-foreground";
  };

  const getSeverityBadge = (severity: string) => {
    const colors: Record<string, string> = {
      HIGH: "bg-destructive/10 text-destructive",
      MEDIUM: "bg-warning/10 text-warning",
      LOW: "bg-muted text-muted-foreground",
    };
    return colors[severity] || colors.LOW;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold">Audit & Compliance</h1>
            <p className="text-muted-foreground mt-2">
              Complete audit trail, compliance reports, and anomaly detection
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { fetchLogs(); fetchSummary(); }}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={exporting}>
              {exporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Export CSV
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Total Actions (30d)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{summary.total_actions}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Active Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{summary.unique_users}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Evidence Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{summary.evidence_actions}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Transfer Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-accent">{summary.transfer_actions}</div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="animate-fade-in-up">
          <TabsList className="mb-4">
            <TabsTrigger value="logs">Activity Logs</TabsTrigger>
            <TabsTrigger value="compliance">Compliance Report</TabsTrigger>
            <TabsTrigger value="anomalies">Anomaly Detection</TabsTrigger>
          </TabsList>

          {/* Activity Logs Tab */}
          <TabsContent value="logs">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Activity Logs</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search logs..." 
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Action Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="EVIDENCE_UPLOADED">Evidence Uploaded</SelectItem>
                      <SelectItem value="EVIDENCE_ACCEPTED">Evidence Accepted</SelectItem>
                      <SelectItem value="EVIDENCE_REJECTED">Evidence Rejected</SelectItem>
                      <SelectItem value="TRANSFER_REQUESTED">Transfer Requested</SelectItem>
                      <SelectItem value="TRANSFER_APPROVED">Transfer Approved</SelectItem>
                      <SelectItem value="LOGIN">Login</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input 
                    type="date" 
                    className="w-auto" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <Input 
                    type="date" 
                    className="w-auto"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>

                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : filteredLogs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No audit logs found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/50">
                        <TableHead>Timestamp</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Resource</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead>IP Address</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLogs.map((log) => (
                        <TableRow key={log.id} className="border-border/30">
                          <TableCell className="font-mono text-sm">
                            {formatDate(log.created_at)}
                          </TableCell>
                          <TableCell>{log.user_name || 'System'}</TableCell>
                          <TableCell>
                            <Badge className={getActionBadge(log.action)}>
                              {log.action.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {log.resource_type}
                              {log.resource_id && (
                                <span className="font-mono text-muted-foreground ml-1">
                                  ({log.resource_id.substring(0, 8)}...)
                                </span>
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-muted-foreground">
                            {log.details || '-'}
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            {log.ip_address || '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Compliance Report Tab */}
          <TabsContent value="compliance">
            {loadingCompliance ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : compliance ? (
              <div className="space-y-6">
                {/* Overall Score */}
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-primary" />
                      Overall Compliance Score
                    </CardTitle>
                    <CardDescription>
                      Blockchain recording compliance across all operations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <div className="text-5xl font-bold text-primary">
                        {parseFloat(compliance.overall_compliance_score).toFixed(1)}%
                      </div>
                      <div className="flex-1">
                        <Progress 
                          value={parseFloat(compliance.overall_compliance_score)} 
                          className="h-4"
                        />
                      </div>
                      {parseFloat(compliance.overall_compliance_score) >= 95 ? (
                        <CheckCircle className="h-8 w-8 text-success" />
                      ) : parseFloat(compliance.overall_compliance_score) >= 80 ? (
                        <AlertTriangle className="h-8 w-8 text-warning" />
                      ) : (
                        <XCircle className="h-8 w-8 text-destructive" />
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Compliance Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                      <CardTitle className="text-base">Evidence Registration</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Total Evidence</span>
                        <span className="font-bold">{compliance.evidence_registration.total}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Blockchain Recorded</span>
                        <span className="font-bold text-success">{compliance.evidence_registration.blockchain_recorded}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">IPFS Stored</span>
                        <span className="font-bold text-primary">{compliance.evidence_registration.ipfs_stored}</span>
                      </div>
                      <div className="pt-2 border-t border-border/50">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Compliance Rate</span>
                          <Badge className={cn(
                            parseFloat(compliance.evidence_registration.compliance_rate) >= 95 
                              ? "bg-success/10 text-success" 
                              : "bg-warning/10 text-warning"
                          )}>
                            {compliance.evidence_registration.compliance_rate}%
                          </Badge>
                        </div>
                        <Progress 
                          value={parseFloat(compliance.evidence_registration.compliance_rate)} 
                          className="h-2 mt-2"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                      <CardTitle className="text-base">Custody Transfers</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Total Transfers</span>
                        <span className="font-bold">{compliance.custody_transfers.total}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Blockchain Recorded</span>
                        <span className="font-bold text-success">{compliance.custody_transfers.blockchain_recorded}</span>
                      </div>
                      <div className="pt-2 border-t border-border/50 mt-8">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Compliance Rate</span>
                          <Badge className={cn(
                            parseFloat(compliance.custody_transfers.compliance_rate) >= 95 
                              ? "bg-success/10 text-success" 
                              : "bg-warning/10 text-warning"
                          )}>
                            {compliance.custody_transfers.compliance_rate}%
                          </Badge>
                        </div>
                        <Progress 
                          value={parseFloat(compliance.custody_transfers.compliance_rate)} 
                          className="h-2 mt-2"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                      <CardTitle className="text-base">65B Certificates</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Total Certificates</span>
                        <span className="font-bold">{compliance.certificates.total}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Blockchain Recorded</span>
                        <span className="font-bold text-success">{compliance.certificates.blockchain_recorded}</span>
                      </div>
                      <div className="pt-2 border-t border-border/50 mt-8">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Compliance Rate</span>
                          <Badge className={cn(
                            parseFloat(compliance.certificates.compliance_rate) >= 95 
                              ? "bg-success/10 text-success" 
                              : "bg-warning/10 text-warning"
                          )}>
                            {compliance.certificates.compliance_rate}%
                          </Badge>
                        </div>
                        <Progress 
                          value={parseFloat(compliance.certificates.compliance_rate)} 
                          className="h-2 mt-2"
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Access Logging */}
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Access Logging (Last 30 Days)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="text-center">
                        <div className="text-4xl font-bold text-primary">{compliance.access_logging.total_accesses_30d}</div>
                        <div className="text-sm text-muted-foreground mt-1">Total Evidence Accesses</div>
                      </div>
                      <div className="text-center">
                        <div className="text-4xl font-bold text-accent">{compliance.access_logging.unique_users}</div>
                        <div className="text-sm text-muted-foreground mt-1">Unique Users</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No compliance data available</p>
              </div>
            )}
          </TabsContent>

          {/* Anomaly Detection Tab */}
          <TabsContent value="anomalies">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  Anomaly Detection
                </CardTitle>
                <CardDescription>
                  Suspicious activities and potential security concerns
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingAnomalies ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : anomalies.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-success" />
                    <p className="text-lg font-medium text-success">No Anomalies Detected</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      All system activities appear normal
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {anomalies.map((anomaly, index) => (
                      <Card 
                        key={index} 
                        className={cn(
                          "border-l-4",
                          anomaly.severity === "HIGH" && "border-l-destructive bg-destructive/5",
                          anomaly.severity === "MEDIUM" && "border-l-warning bg-warning/5",
                          anomaly.severity === "LOW" && "border-l-muted bg-muted/5"
                        )}
                      >
                        <CardContent className="py-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge className={getSeverityBadge(anomaly.severity)}>
                                  {anomaly.severity}
                                </Badge>
                                <span className="font-medium">{anomaly.type.replace(/_/g, " ")}</span>
                              </div>
                              <p className="text-sm text-muted-foreground">{anomaly.description}</p>
                              {anomaly.user_name && (
                                <p className="text-sm mt-2">
                                  <span className="text-muted-foreground">User:</span>{" "}
                                  <span className="font-medium">{anomaly.user_name}</span>
                                </p>
                              )}
                            </div>
                            <div className="text-right text-sm text-muted-foreground">
                              {formatDate(anomaly.timestamp)}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Audit;
