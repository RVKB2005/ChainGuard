import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Key, CheckCircle, XCircle, Clock, Loader2, Eye, AlertCircle } from "lucide-react";
import { accessRequestApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getRolePermissions } from "@/lib/auth";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface AccessRequest {
  id: string;
  evidence_id: string;
  reason: string;
  justification?: string;
  requested_at: string;
  evidence_number: string;
  evidence_description: string;
  evidence_type: string;
  requester_name: string;
  requester_role: string;
  case_number?: string;
}

const AccessRequests = () => {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const permissions = getRolePermissions(userRole!);
  const navigate = useNavigate();
  
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);
  const [responseNotes, setResponseNotes] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<AccessRequest | null>(null);
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [responseType, setResponseType] = useState<'approve' | 'deny'>('approve');

  // Check if user has permission to manage access requests
  if (!permissions.canAccept) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="animate-fade-in-up">
            <h1 className="text-3xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground mt-2">
              You do not have permission to manage access requests
            </p>
          </div>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <AlertCircle className="h-12 w-12 mb-4 text-warning" />
                <h3 className="text-lg font-semibold mb-2">Access Management Restricted</h3>
                <p className="text-center max-w-md mb-4">
                  Only Evidence Custodians can manage access requests to evidence.
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/evidence')}
                  className="mt-2"
                >
                  View Evidence Registry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await accessRequestApi.getPending();
      setRequests(response.data.requests || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch access requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (approved: boolean) => {
    if (!selectedRequest) return;

    try {
      setResponding(selectedRequest.id);
      await accessRequestApi.respond(selectedRequest.id, approved, responseNotes);
      
      toast({
        title: approved ? "Access Granted" : "Access Denied",
        description: `Access request has been ${approved ? 'approved' : 'denied'} successfully`,
      });
      
      setResponseDialogOpen(false);
      setSelectedRequest(null);
      setResponseNotes("");
      fetchRequests();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to respond to request",
        variant: "destructive",
      });
    } finally {
      setResponding(null);
    }
  };

  const openResponseDialog = (request: AccessRequest, type: 'approve' | 'deny') => {
    setSelectedRequest(request);
    setResponseType(type);
    setResponseDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      INVESTIGATOR: "bg-blue-100 text-blue-800",
      FORENSIC: "bg-purple-100 text-purple-800",
      PROSECUTOR: "bg-green-100 text-green-800",
      AUDITOR: "bg-gray-100 text-gray-800",
    };
    return colors[role] || "bg-gray-100 text-gray-800";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Access Requests</h1>
            <p className="text-muted-foreground mt-1">
              Manage evidence access requests from other roles
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">
              <Clock className="h-3 w-3 mr-1" />
              {requests.length} Pending
            </Badge>
          </div>
        </div>

        {/* Requests Table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden animate-fade-in-up">
          <CardHeader>
            <CardTitle>Pending Access Requests</CardTitle>
            <CardDescription>
              Review and approve or deny access requests to evidence
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Key className="h-12 w-12 mb-4 opacity-50" />
                <p>No pending access requests</p>
                <p className="text-sm">All access requests have been processed</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead className="text-muted-foreground font-semibold">Evidence</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Case</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Requester</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Role</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Reason</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Requested</TableHead>
                      <TableHead className="text-muted-foreground font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request, index) => (
                      <TableRow 
                        key={request.id} 
                        className="border-border/30 hover:bg-muted/30 transition-colors"
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-mono text-sm font-medium text-primary">
                              {request.evidence_number}
                            </span>
                            <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                              {request.evidence_description}
                            </span>
                            <Badge variant="outline" className="w-fit mt-1 text-xs">
                              {request.evidence_type}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {request.case_number || '-'}
                        </TableCell>
                        <TableCell className="font-medium">
                          {request.requester_name}
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("text-xs", getRoleColor(request.requester_role))}>
                            {request.requester_role}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={request.reason}>
                            {request.reason}
                          </div>
                          {request.justification && (
                            <div className="text-xs text-muted-foreground truncate mt-1" title={request.justification}>
                              {request.justification}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(request.requested_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/evidence/${request.evidence_id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              className="bg-success hover:bg-success/90 text-success-foreground"
                              onClick={() => openResponseDialog(request, 'approve')}
                              disabled={responding === request.id}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openResponseDialog(request, 'deny')}
                              disabled={responding === request.id}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Deny
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Response Dialog */}
        <Dialog open={responseDialogOpen} onOpenChange={setResponseDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {responseType === 'approve' ? 'Approve Access Request' : 'Deny Access Request'}
              </DialogTitle>
              <DialogDescription>
                {responseType === 'approve' 
                  ? 'Grant access to this evidence for the requesting user.'
                  : 'Deny access and provide a reason for the denial.'
                }
              </DialogDescription>
            </DialogHeader>
            
            {selectedRequest && (
              <div className="space-y-4">
                <div className="bg-muted/30 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Request Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Evidence:</strong> {selectedRequest.evidence_number}</div>
                    <div><strong>Requester:</strong> {selectedRequest.requester_name} ({selectedRequest.requester_role})</div>
                    <div><strong>Reason:</strong> {selectedRequest.reason}</div>
                    {selectedRequest.justification && (
                      <div><strong>Justification:</strong> {selectedRequest.justification}</div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>
                    {responseType === 'approve' ? 'Approval Notes (Optional)' : 'Reason for Denial *'}
                  </Label>
                  <Textarea 
                    placeholder={responseType === 'approve' 
                      ? "Add any notes about this approval..." 
                      : "Provide a detailed reason for denying access..."
                    }
                    value={responseNotes} 
                    onChange={(e) => setResponseNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setResponseDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                variant={responseType === 'approve' ? 'default' : 'destructive'}
                onClick={() => handleResponse(responseType === 'approve')}
                disabled={responding !== null || (responseType === 'deny' && !responseNotes.trim())}
              >
                {responding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {responseType === 'approve' ? 'Approve Access' : 'Deny Access'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AccessRequests;