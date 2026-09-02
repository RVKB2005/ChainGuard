import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, FolderOpen, FileText, Image, Video, FileAudio, File, Eye, Key, Lock, Loader2, Plus, AlertCircle, Download } from "lucide-react";
import { caseApi, evidenceApi, accessRequestApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getRolePermissions } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface CaseData {
  id: string;
  case_number: string;
  fir_number?: string;
  title: string;
  description?: string;
  status: string;
  created_by_name?: string;
  investigator_name?: string;
  created_at: string;
  updated_at: string;
}

interface EvidenceItem {
  id: string;
  evidence_number: string;
  evidence_type: string;
  description: string;
  status: string;
  uploaded_by_name?: string;
  current_custodian_name?: string;
  created_at: string;
  file_name?: string;
  has_access?: boolean;
  access_type?: string;
}

const CaseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, userRole } = useAuth();
  const permissions = getRolePermissions(userRole!);
  
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);
  const [requestReason, setRequestReason] = useState("");
  const [requestJustification, setRequestJustification] = useState("");
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchCaseData();
      fetchCaseEvidence();
    }
  }, [id]);

  const fetchCaseData = async () => {
    try {
      setLoading(true);
      const response = await caseApi.getById(id!);
      setCaseData(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch case details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCaseEvidence = async () => {
    try {
      setEvidenceLoading(true);
      const response = await evidenceApi.getAll({ case_id: id });
      
      // Check access for each evidence item based on role
      const evidenceWithAccess = await Promise.all(
        (response.data.evidence || response.data || []).map(async (item: EvidenceItem) => {
          // CUSTODIAN has access to all evidence
          if (userRole === 'CUSTODIAN') {
            return {
              ...item,
              has_access: true,
              access_type: 'custodian'
            };
          }
          
          // PROSECUTOR and AUDITOR have full access
          if (userRole === 'PROSECUTOR' || userRole === 'AUDITOR') {
            return {
              ...item,
              has_access: true,
              access_type: 'role_based'
            };
          }
          
          // UPLOADER has access to their own evidence
          if (userRole === 'UPLOADER') {
            // Check if this user uploaded this evidence by comparing with uploaded_by_name
            // Since we have the user info, we can check if they uploaded it
            return {
              ...item,
              has_access: item.uploaded_by_name === user?.name,
              access_type: item.uploaded_by_name === user?.name ? 'uploader' : 'none'
            };
          }
          
          // For INVESTIGATOR and FORENSIC, check access via API
          try {
            const accessResponse = await accessRequestApi.checkAccess(item.id);
            return {
              ...item,
              has_access: accessResponse.data.has_access,
              access_type: accessResponse.data.access_type
            };
          } catch {
            return {
              ...item,
              has_access: false,
              access_type: 'none'
            };
          }
        })
      );
      
      setEvidence(evidenceWithAccess);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch case evidence",
        variant: "destructive",
      });
    } finally {
      setEvidenceLoading(false);
    }
  };

  const handleEvidenceAccess = async (evidenceItem: EvidenceItem) => {
    if (evidenceItem.has_access) {
      // User has access, navigate to evidence detail
      navigate(`/evidence/${evidenceItem.id}`);
    } else if (evidenceItem.access_type === 'pending') {
      toast({
        title: "Access Request Pending",
        description: "Your access request is awaiting approval from the evidence custodian.",
      });
    } else {
      // No access, show request dialog
      setSelectedEvidence(evidenceItem);
      setRequestDialogOpen(true);
    }
  };

  const handleAccessRequest = async () => {
    if (!selectedEvidence || !requestReason.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide a reason for requesting access",
        variant: "destructive",
      });
      return;
    }

    try {
      setRequesting(true);
      await accessRequestApi.request({
        evidence_id: selectedEvidence.id,
        reason: requestReason,
        justification: requestJustification
      });

      toast({
        title: "Access Request Submitted",
        description: "Your request has been sent to the evidence custodian for approval",
      });

      setRequestDialogOpen(false);
      setRequestReason("");
      setRequestJustification("");
      setSelectedEvidence(null);
      
      // Refresh evidence list to update access status
      fetchCaseEvidence();
    } catch (error: any) {
      toast({
        title: "Request Failed",
        description: error.response?.data?.error || "Failed to submit access request",
        variant: "destructive",
      });
    } finally {
      setRequesting(false);
    }
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, typeof FileText> = {
      VIDEO: Video,
      IMAGE: Image,
      AUDIO: FileAudio,
      DOCUMENT: FileText,
      OTHER: File,
    };
    const Icon = icons[type] || File;
    return <Icon className="h-4 w-4" />;
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { className: string }> = {
      IN_STORAGE: { className: "bg-success/10 text-success border-0" },
      IN_TRANSFER: { className: "bg-primary/10 text-primary border-0" },
      WITH_LAB: { className: "bg-accent/10 text-accent border-0" },
      PRESENTED: { className: "bg-muted text-muted-foreground border-0" },
    };
    return configs[status] || configs.IN_STORAGE;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!caseData) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96">
          <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Case not found</p>
          <Button variant="link" onClick={() => navigate('/cases')}>
            Back to Cases
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 animate-fade-in-up">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/cases')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{caseData.case_number}</h1>
              <p className="text-muted-foreground mt-1">{caseData.title}</p>
            </div>
          </div>
          <Badge className={cn("text-sm", getStatusConfig(caseData.status).className)}>
            {caseData.status.replace(/_/g, " ")}
          </Badge>
        </div>

        {/* Case Details and Evidence */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              Case Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="mb-6">
                <TabsTrigger value="details">Case Details</TabsTrigger>
                <TabsTrigger value="evidence">Evidence ({evidence.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-4">Basic Information</h3>
                    <dl className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Case Number:</dt>
                        <dd className="font-medium font-mono">{caseData.case_number}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">FIR Number:</dt>
                        <dd className="font-medium font-mono">{caseData.fir_number || 'Not specified'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Status:</dt>
                        <dd className="font-medium">{caseData.status.replace(/_/g, " ")}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Created:</dt>
                        <dd className="font-medium">{formatDate(caseData.created_at)}</dd>
                      </div>
                    </dl>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-4">Personnel</h3>
                    <dl className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Created By:</dt>
                        <dd className="font-medium">{caseData.created_by_name || 'Unknown'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Investigator:</dt>
                        <dd className="font-medium">{caseData.investigator_name || 'Not assigned'}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
                {caseData.description && (
                  <div>
                    <h3 className="font-semibold mb-2">Description</h3>
                    <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg">
                      {caseData.description}
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="evidence" className="space-y-4">
                {evidenceLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : evidence.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <FileText className="h-12 w-12 mb-4 opacity-50" />
                    <p>No evidence found for this case</p>
                    {permissions.canUpload && (
                      <Button 
                        variant="link" 
                        onClick={() => navigate('/evidence/new')}
                        className="mt-2"
                      >
                        Upload evidence for this case
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/50 hover:bg-transparent">
                          <TableHead className="text-muted-foreground font-semibold">Evidence ID</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Type</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Description</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Custodian</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Uploaded</TableHead>
                          <TableHead className="text-muted-foreground font-semibold text-right">Access</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {evidence.map((item, index) => {
                          const statusConfig = getStatusConfig(item.status);
                          return (
                            <TableRow 
                              key={item.id} 
                              className="border-border/30 hover:bg-muted/30 transition-colors"
                              style={{ animationDelay: `${index * 0.05}s` }}
                            >
                              <TableCell className="font-mono font-medium text-primary">
                                {item.evidence_number}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center">
                                    {getTypeIcon(item.evidence_type)}
                                  </div>
                                  <span className="text-sm">{item.evidence_type}</span>
                                </div>
                              </TableCell>
                              <TableCell className="max-w-xs">
                                <span className="truncate block">{item.description}</span>
                              </TableCell>
                              <TableCell>
                                <Badge className={cn("text-xs", statusConfig.className)}>
                                  {item.status.replace(/_/g, " ")}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm">
                                {item.current_custodian_name || 'Unassigned'}
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {formatDate(item.created_at)}
                              </TableCell>
                              <TableCell className="text-right">
                                {item.has_access ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate(`/evidence/${item.id}`)}
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                ) : item.access_type === 'pending' ? (
                                  <Badge variant="outline" className="text-xs">
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Pending
                                  </Badge>
                                ) : ['INVESTIGATOR', 'FORENSIC'].includes(userRole!) ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEvidenceAccess(item)}
                                  >
                                    <Key className="h-4 w-4 mr-1" />
                                    Request
                                  </Button>
                                ) : (
                                  <Badge variant="outline" className="text-xs">
                                    <Lock className="h-3 w-3 mr-1" />
                                    No Access
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Access Request Dialog */}
        <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Request Evidence Access</DialogTitle>
              <DialogDescription>
                Request access to view this evidence from the evidence custodian.
              </DialogDescription>
            </DialogHeader>
            
            {selectedEvidence && (
              <div className="space-y-4">
                <div className="bg-muted/30 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Evidence Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Evidence ID:</strong> {selectedEvidence.evidence_number}</div>
                    <div><strong>Type:</strong> {selectedEvidence.evidence_type}</div>
                    <div><strong>Description:</strong> {selectedEvidence.description}</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Reason for Access *</Label>
                  <Textarea 
                    placeholder="Explain why you need access to this evidence..."
                    value={requestReason} 
                    onChange={(e) => setRequestReason(e.target.value)}
                    rows={3}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Additional Justification</Label>
                  <Textarea 
                    placeholder="Provide any additional context or justification..."
                    value={requestJustification} 
                    onChange={(e) => setRequestJustification(e.target.value)}
                    rows={2}
                  />
                </div>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setRequestDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAccessRequest}
                disabled={requesting || !requestReason.trim()}
              >
                {requesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default CaseDetail;