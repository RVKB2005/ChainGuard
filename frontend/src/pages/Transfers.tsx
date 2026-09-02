import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowRight, Check, X, Loader2, RefreshCw } from "lucide-react";
import { transferApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface Transfer {
  id: string;
  evidence_id: string;
  evidence_description?: string;
  from_user_id: string;
  from_user_name?: string;
  to_user_id: string;
  to_user_name?: string;
  reason: string;
  status: string;
  created_at: string;
  responded_at?: string;
  notes?: string;
}

interface TransferStats {
  pending: number;
  approved_today: number;
  rejected_today: number;
}

const Transfers = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [stats, setStats] = useState<TransferStats>({ pending: 0, approved_today: 0, rejected_today: 0 });
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);

  useEffect(() => {
    fetchTransfers();
    fetchStats();
  }, []);

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      const response = await transferApi.getAll();
      setTransfers(response.data.transfers || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch transfers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await transferApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const handleRespond = async (transferId: string, approved: boolean) => {
    try {
      setResponding(transferId);
      await transferApi.respond(transferId, approved);
      toast({
        title: approved ? "Transfer Approved" : "Transfer Rejected",
        description: approved 
          ? "Custody transfer has been approved" 
          : "Custody transfer has been rejected",
      });
      fetchTransfers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to respond to transfer",
        variant: "destructive",
      });
    } finally {
      setResponding(null);
    }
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

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { className: string }> = {
      PENDING: { className: "border-warning/50 text-warning bg-warning/10" },
      APPROVED: { className: "bg-success/10 text-success border-0" },
      REJECTED: { className: "bg-destructive/10 text-destructive border-0" },
    };
    return configs[status] || configs.PENDING;
  };

  const canRespond = (transfer: Transfer) => {
    return transfer.status === 'PENDING' && 
      (transfer.to_user_id === user?.id || user?.role === 'ADMIN' || user?.role === 'CUSTODIAN');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold">Custody Transfers</h1>
            <p className="text-muted-foreground mt-2">
              Manage evidence custody transfer requests
            </p>
          </div>
          <Button variant="outline" onClick={() => { fetchTransfers(); fetchStats(); }}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Pending Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-warning">{stats.pending}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Approved Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{stats.approved_today}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Rejected Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-destructive">{stats.rejected_today}</div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in-up">
          <CardHeader>
            <CardTitle>Transfer Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : transfers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No transfer requests found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Transfer ID</TableHead>
                    <TableHead>Evidence</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transfers.map((transfer) => (
                    <TableRow key={transfer.id} className="border-border/30">
                      <TableCell className="font-mono text-sm">
                        {transfer.id.substring(0, 8)}...
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {transfer.evidence_description || transfer.evidence_id.substring(0, 8)}...
                      </TableCell>
                      <TableCell>{transfer.from_user_name || 'Unknown'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          {transfer.to_user_name || 'Unknown'}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{transfer.reason}</TableCell>
                      <TableCell>
                        <Badge className={cn("text-xs", getStatusConfig(transfer.status).className)}>
                          {transfer.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(transfer.created_at)}
                      </TableCell>
                      <TableCell>
                        {canRespond(transfer) ? (
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="h-8 w-8 p-0 text-success hover:text-success hover:bg-success/10"
                              onClick={() => handleRespond(transfer.id, true)}
                              disabled={responding === transfer.id}
                            >
                              {responding === transfer.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleRespond(transfer.id, false)}
                              disabled={responding === transfer.id}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Transfers;
