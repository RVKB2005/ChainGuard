import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Download, CheckCircle, FileText, Hash, Loader2, ArrowLeft, Shield, AlertCircle, Send, XCircle } from "lucide-react";
import { evidenceApi, transferApi, certificateApi, auditApi, userApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getRolePermissions } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface EvidenceData {
  id: string;
  case_id: string;
  case_number?: string;
  evidence_type: string;
  description: string;
  status: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  file_hash: string;
  ipfs_cid?: string;
  collected_by?: string;
  collected_at?: string;
  source_method?: string;
  location?: string;
  uploaded_by: string;
  uploaded_by_name?: string;
  current_custodian?: string;
  current_custodian_name?: string;
  created_at: string;
  blockchain_tx_id?: string;
}

interface CustodyEvent {
  id: string;
  action: string;
  user_name: string;
  timestamp: string;
  details?: string;
  blockchain_tx_id?: string;
  block_number?: number;
}

interface UserOption {
  id: string;
  name: string;
  role: string;
}

const EvidenceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, userRole } = useAuth();
  const permissions = getRolePermissions(userRole!);
  
  const [evidence, setEvidence] = useState<EvidenceData | null>(null);
  const [custodyHistory, setCustodyHistory] = useState<CustodyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [downloading, setDownloading] = useState(false);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferTo, setTransferTo] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<UserOption[]>([]);
  const [accepting, setAccepting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

  useEffect(() => {
    if (id) {
      fetchEvidence();
      fetchCustodyHistory();
      fetchUsers();
    }
  }, [id]);

  const fetchEvidence = async () => {
    try {
      setLoading(true);
      const response = await evidenceApi.getById(id!);
      setEvidence(response.data);
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.error || "Failed to fetch evidence", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchCustodyHistory = async () => {
    try {
      const response = await auditApi.getEvidenceHistory(id!);
      setCustodyHistory(response.data.history || response.data || []);
    } catch (error) {
      console.error("Failed to fetch custody history:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userApi.getAll();
      setAvailableUsers(response.data.users || response.data || []);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    }
  };

  const handleVerify = async () => {
    try {
      setVerifying(true);
      const response = await evidenceApi.verify(id!);
      setVerificationResult(response.data);
      toast({
        title: response.data.verified ? "Verification Successful" : "Verification Failed",
        description: response.data.verified ? "Evidence integrity verified" : "Evidence may have been tampered with",
        variant: response.data.verified ? "default" : "destructive",
      });
    } catch (error: any) {
      toast({ title: "Verification Error", description: error.response?.data?.error || "Failed to verify", variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const response = await evidenceApi.download(id!);
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = evidence?.file_name || 'evidence';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      toast({ title: "Download Failed", description: error.response?.data?.error || "Failed to download", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  const handleAccept = async () => {
    try {
      setAccepting(true);
      await evidenceApi.accept(id!);
      toast({ title: "Evidence Accepted", description: "You have accepted custody of this evidence" });
      fetchEvidence();
      fetchCustodyHistory();
    } catch (error: any) {
      toast({ title: "Accept Failed", description: error.response?.data?.error || "Failed to accept", variant: "destructive" });
    } finally {
      setAccepting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast({ title: "Reason Required", description: "Please provide a reason", variant: "destructive" });
      return;
    }
    try {
      setRejecting(true);
      await evidenceApi.reject(id!, rejectReason);
      toast({ title: "Evidence Rejected", description: "Evidence has been rejected" });
      setRejectDialogOpen(false);
      fetchEvidence();
      fetchCustodyHistory();
    } catch (error: any) {
      toast({ title: "Reject Failed", description: error.response?.data?.error || "Failed to reject", variant: "destructive" });
    } finally {
      setRejecting(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferTo || !transferReason.trim()) {
      toast({ title: "Missing Information", description: "Please select recipient and provide reason", variant: "destructive" });
      return;
    }
    try {
      setTransferring(true);
      await transferApi.request({ evidence_id: id!, to_user_id: transferTo, reason: transferReason });
      toast({ title: "Transfer Requested", description: "Custody transfer request submitted" });
      setTransferDialogOpen(false);
      setTransferTo("");
      setTransferReason("");
      fetchEvidence();
    } catch (error: any) {
      toast({ title: "Transfer Failed", description: error.response?.data?.error || "Failed to request transfer", variant: "destructive" });
    } finally {
      setTransferring(false);
    }
  };

  const handleGenerateCertificate = async () => {
    try {
      const response = await certificateApi.generate({
        evidence_id: id!,
        certifier_name: user?.name || '',
        certifier_designation: user?.designation || 'Officer',
        organization: 'Law Enforcement Agency',
        computer_details: 'ChainGuard Evidence Management System',
        period_of_operation: `${new Date().toISOString().split('T')[0]} to present`,
      });
      const certResponse = await certificateApi.download(response.data.id);
      const blob = new Blob([certResponse.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Section65B_Certificate_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({ title: "Certificate Generated", description: "Section 65B certificate downloaded" });
    } catch (error: any) {
      toast({ title: "Certificate Failed", description: error.response?.data?.error || "Failed to generate", variant: "destructive" });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return 'Unknown';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { className: string }> = {
      PENDING_ACCEPTANCE: { className: "border-warning/50 text-warning bg-warning/10" },
      IN_STORAGE: { className: "bg-success/10 text-success border-0" },
      IN_TRANSFER: { className: "bg-primary/10 text-primary border-0" },
      WITH_LAB: { className: "bg-accent/10 text-accent border-0" },
      PRESENTED: { className: "bg-muted text-muted-foreground border-0" },
      REJECTED: { className: "bg-destructive/10 text-destructive border-0" },
    };
    return configs[status] || configs.PENDING_ACCEPTANCE;
  };

  if (loading) {
    return (<DashboardLayout><div className="flex items-center justify-center h-96"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>);
  }

  if (!evidence) {
    return (<DashboardLayout><div className="flex flex-col items-center justify-center h-96"><AlertCircle className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-muted-foreground">Evidence not found</p><Button variant="link" onClick={() => navigate('/evidence')}>Back to Evidence List</Button></div></DashboardLayout>);
  }

  const canAcceptReject = evidence.status === 'PENDING_ACCEPTANCE' && permissions.canAccept;
  const canTransfer = evidence.status === 'IN_STORAGE' && permissions.canTransfer && (evidence.current_custodian === user?.id);
  const canVerify = permissions.canVerify;
  const canGenerateCertificate = permissions.canGenerateCertificate;
  const canDownload = permissions.canViewAllEvidence || 
                     (permissions.canViewOwnUploads && evidence.uploaded_by === user?.id) ||
                     (permissions.canAccessAssignedEvidence && evidence.current_custodian === user?.id);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 animate-fade-in-up">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/evidence')}><ArrowLeft className="h-5 w-5" /></Button>
            <div><h1 className="text-3xl font-bold">Evidence Detail</h1><p className="text-muted-foreground mt-1 font-mono text-sm">{evidence.id}</p></div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {canVerify && (
              <Button variant="outline" onClick={handleVerify} disabled={verifying}>
                {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Hash className="mr-2 h-4 w-4" />}
                Verify Hash
              </Button>
            )}
            {canGenerateCertificate && (
              <Button variant="outline" onClick={handleGenerateCertificate}>
                <FileText className="mr-2 h-4 w-4" />
                65B Certificate
              </Button>
            )}
            {canDownload && (
              <Button variant="outline" onClick={handleDownload} disabled={downloading}>
                {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Download
              </Button>
            )}
          </div>
        </div>

        {/* Custody Management Alert for CUSTODIAN */}
        {canAcceptReject && (
          <Card className="bg-warning/10 border-warning/30 animate-fade-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-warning">
                <AlertCircle className="h-5 w-5" />
                Custody Decision Required
              </CardTitle>
              <CardDescription>
                This evidence is pending acceptance into custody. As an Evidence Custodian, you need to review and accept or reject this evidence.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <Button 
                  className="bg-success hover:bg-success/90 text-success-foreground" 
                  onClick={handleAccept} 
                  disabled={accepting}
                >
                  {accepting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                  Accept into Custody
                </Button>
                <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="destructive">
                      <XCircle className="mr-2 h-4 w-4" />
                      Reject Evidence
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reject Evidence</DialogTitle>
                      <DialogDescription>
                        Please provide a detailed reason for rejecting this evidence. This action will be recorded in the audit trail.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Reason for Rejection *</Label>
                        <Textarea 
                          placeholder="Enter detailed reason for rejection..." 
                          value={rejectReason} 
                          onChange={(e) => setRejectReason(e.target.value)}
                          rows={4}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button variant="destructive" onClick={handleReject} disabled={rejecting || !rejectReason.trim()}>
                        {rejecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Reject Evidence
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        )}

        {verificationResult && (
          <Card className={cn("animate-fade-in", verificationResult.verified ? "bg-success/10 border-success/30" : "bg-destructive/10 border-destructive/30")}>
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                {verificationResult.verified ? <Shield className="h-6 w-6 text-success" /> : <AlertCircle className="h-6 w-6 text-destructive" />}
                <div><p className="font-semibold">{verificationResult.verified ? "Integrity Verified" : "Verification Failed"}</p><p className="text-sm text-muted-foreground">{verificationResult.verified ? "File hash matches blockchain record" : "Hash mismatch detected"}</p></div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div><CardTitle>{evidence.description}</CardTitle><CardDescription>Case: {evidence.case_number || evidence.case_id}</CardDescription></div>
              <Badge className={getStatusConfig(evidence.status).className}>{evidence.status.replace(/_/g, " ")}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="mb-6"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="timeline">Chain of Custody</TabsTrigger><TabsTrigger value="files">Files</TabsTrigger><TabsTrigger value="actions">Actions</TabsTrigger></TabsList>

              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><h3 className="font-semibold mb-4">Collection Details</h3><dl className="space-y-3 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Collected By:</dt><dd className="font-medium">{evidence.collected_by || 'Not specified'}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Collection Date:</dt><dd className="font-medium">{evidence.collected_at ? formatDate(evidence.collected_at) : 'Not specified'}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Source Method:</dt><dd className="font-medium">{evidence.source_method || 'Not specified'}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Location:</dt><dd className="font-medium">{evidence.location || 'Not specified'}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Uploaded By:</dt><dd className="font-medium">{evidence.uploaded_by_name || 'Unknown'}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Current Custodian:</dt><dd className="font-medium">{evidence.current_custodian_name || 'Pending'}</dd></div></dl></div>
                  <div><h3 className="font-semibold mb-4">File Information</h3><dl className="space-y-3 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Type:</dt><dd className="font-medium">{evidence.evidence_type}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">File Name:</dt><dd className="font-medium truncate max-w-[200px]">{evidence.file_name}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">File Size:</dt><dd className="font-medium">{formatFileSize(evidence.file_size)}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">MIME Type:</dt><dd className="font-medium">{evidence.mime_type}</dd></div><div className="flex flex-col gap-1"><dt className="text-muted-foreground">SHA-256 Hash:</dt><dd className="font-mono text-xs break-all bg-muted/50 p-2 rounded">{evidence.file_hash}</dd></div>{evidence.ipfs_cid && <div className="flex flex-col gap-1"><dt className="text-muted-foreground">IPFS CID:</dt><dd className="font-mono text-xs break-all bg-muted/50 p-2 rounded">{evidence.ipfs_cid}</dd></div>}</dl></div>
                </div>
                {evidence.blockchain_tx_id && <div><h3 className="font-semibold mb-2">Blockchain Record</h3><div className="bg-muted/30 p-4 rounded-lg"><p className="text-xs font-mono break-all">Transaction ID: {evidence.blockchain_tx_id}</p></div></div>}
              </TabsContent>

              <TabsContent value="timeline" className="space-y-4">
                {custodyHistory.length === 0 ? <div className="text-center py-8 text-muted-foreground"><p>No custody history available</p></div> : (
                  <div className="space-y-4">{custodyHistory.map((event, index) => (<div key={event.id} className="flex gap-4"><div className="flex flex-col items-center"><div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center"><CheckCircle className="h-5 w-5 text-primary-foreground" /></div>{index < custodyHistory.length - 1 && <div className="flex-1 w-px bg-border mt-2" />}</div><div className="flex-1 pb-8"><div className="flex justify-between items-start mb-1"><h4 className="font-semibold">{event.action.replace(/_/g, " ")}</h4><span className="text-sm text-muted-foreground">{formatDate(event.timestamp)}</span></div><p className="text-sm text-muted-foreground mb-2">By {event.user_name}</p>{event.details && <p className="text-sm text-muted-foreground mb-2">{event.details}</p>}{event.blockchain_tx_id && <div className="text-xs font-mono text-muted-foreground">TX: {event.blockchain_tx_id.substring(0, 16)}...{event.block_number && ` | Block: ${event.block_number}`}</div>}</div></div>))}</div>
                )}
              </TabsContent>

              <TabsContent value="files" className="space-y-4">
                <Card><CardHeader><CardTitle className="text-base">Evidence File</CardTitle></CardHeader><CardContent className="flex justify-between items-center"><div><p className="font-medium">{evidence.file_name}</p><p className="text-sm text-muted-foreground">{formatFileSize(evidence.file_size)} • {evidence.mime_type}</p></div><Button variant="outline" onClick={handleDownload} disabled={downloading}>{downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Download</Button></CardContent></Card>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4">
                {/* Role-specific action sections */}
                {canAcceptReject && (
                  <Card className="bg-warning/5 border-warning/20">
                    <CardHeader>
                      <CardTitle className="text-base text-warning">Custody Management</CardTitle>
                      <CardDescription>Accept or reject this evidence into custody</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Button 
                          className="w-full bg-success hover:bg-success/90 text-success-foreground" 
                          onClick={handleAccept} 
                          disabled={accepting}
                        >
                          {accepting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                          Accept into Custody
                        </Button>
                        <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="destructive" className="w-full">
                              <XCircle className="mr-2 h-4 w-4" />
                              Reject Evidence
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Reject Evidence</DialogTitle>
                              <DialogDescription>
                                Please provide a detailed reason for rejecting this evidence.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label>Reason for Rejection *</Label>
                                <Textarea 
                                  placeholder="Enter detailed reason..." 
                                  value={rejectReason} 
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  rows={4}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button variant="destructive" onClick={handleReject} disabled={rejecting || !rejectReason.trim()}>
                                {rejecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Reject
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {canTransfer && (
                  <Card className="bg-primary/5 border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-base text-primary">Custody Transfer</CardTitle>
                      <CardDescription>Transfer custody to another authorized user</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="w-full">
                            <Send className="mr-2 h-4 w-4" />
                            Request Transfer
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Request Custody Transfer</DialogTitle>
                            <DialogDescription>
                              Transfer custody to another authorized user.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Transfer To *</Label>
                              <Select value={transferTo} onValueChange={setTransferTo}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select recipient" />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableUsers.filter(u => u.id !== user?.id).map(u => (
                                    <SelectItem key={u.id} value={u.id}>
                                      {u.name} ({u.role})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Reason for Transfer *</Label>
                              <Textarea 
                                placeholder="Enter reason for transfer..." 
                                value={transferReason} 
                                onChange={(e) => setTransferReason(e.target.value)}
                                rows={3}
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setTransferDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button onClick={handleTransfer} disabled={transferring || !transferTo || !transferReason.trim()}>
                              {transferring && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                              Submit Request
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </CardContent>
                  </Card>
                )}

                {/* General Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Evidence Actions</CardTitle>
                    <CardDescription>Available actions for this evidence</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {canVerify && (
                        <Button variant="outline" className="w-full" onClick={handleVerify} disabled={verifying}>
                          {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Hash className="mr-2 h-4 w-4" />}
                          Verify Hash
                        </Button>
                      )}
                      {canGenerateCertificate && (
                        <Button variant="outline" className="w-full" onClick={handleGenerateCertificate}>
                          <FileText className="mr-2 h-4 w-4" />
                          Generate 65B Certificate
                        </Button>
                      )}
                      {canDownload && (
                        <Button variant="outline" className="w-full" onClick={handleDownload} disabled={downloading}>
                          {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                          Download Evidence
                        </Button>
                      )}
                      {!canDownload && !canVerify && !canGenerateCertificate && !canAcceptReject && !canTransfer && (
                        <div className="col-span-2 text-center py-8 text-muted-foreground">
                          <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No actions available for your role</p>
                          <p className="text-sm">Contact your administrator if you need access</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EvidenceDetail;
