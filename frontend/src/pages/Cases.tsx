import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FolderOpen, Plus, Loader2, Search, Eye, Edit, FileText, ChevronRight, AlertTriangle } from "lucide-react";
import { caseApi, userApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getRolePermissions } from "@/lib/auth";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface CaseItem {
  id: string;
  case_number: string;
  fir_number?: string;
  title: string;
  description?: string;
  status: string;
  created_by_name?: string;
  investigator_name?: string;
  evidence_count?: number;
  created_at: string;
}

interface CaseStats {
  open_cases: number;
  closed_cases: number;
  in_court_cases: number;
  total_cases: number;
}

interface UserOption {
  id: string;
  name: string;
  role: string;
}

const Cases = () => {
  const { toast } = useToast();
  const { user, userRole } = useAuth();
  const permissions = getRolePermissions(userRole!);
  const navigate = useNavigate();
  
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [stats, setStats] = useState<CaseStats>({ open_cases: 0, closed_cases: 0, in_court_cases: 0, total_cases: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [investigators, setInvestigators] = useState<UserOption[]>([]);
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);

  // Check if user has permission to view cases
  if (!permissions.canViewCases) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="animate-fade-in-up">
            <h1 className="text-3xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground mt-2">
              You do not have permission to view cases
            </p>
          </div>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <AlertTriangle className="h-12 w-12 mb-4 text-warning" />
                <h3 className="text-lg font-semibold mb-2">Case Access Restricted</h3>
                <p className="text-center max-w-md mb-4">
                  {userRole === 'ADMIN' 
                    ? "System administrators cannot access case data per security policy."
                    : "Only authorized law enforcement and legal personnel can access case information."
                  }
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/dashboard')}
                  className="mt-2"
                >
                  Return to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const [formData, setFormData] = useState({
    case_number: "",
    fir_number: "",
    title: "",
    description: "",
    assigned_investigator: ""
  });

  const [editFormData, setEditFormData] = useState({
    title: "",
    description: "",
    status: "",
    assigned_investigator: ""
  });

  useEffect(() => {
    fetchCases();
    fetchStats();
    fetchInvestigators();
  }, [statusFilter]);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (searchQuery) params.search = searchQuery;
      
      const response = await caseApi.getAll(params);
      setCases(response.data.cases || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch cases",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await caseApi.getStats();
      setStats(response.data.cases || response.data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchInvestigators = async () => {
    try {
      const response = await userApi.getByRole("INVESTIGATOR");
      setInvestigators(response.data || []);
    } catch (error) {
      // Fallback to all users
      try {
        const response = await userApi.getAll();
        setInvestigators(response.data.users || response.data || []);
      } catch (e) {
        console.error("Failed to fetch investigators:", e);
      }
    }
  };

  const handleSearch = () => {
    fetchCases();
  };

  const handleCreate = async () => {
    if (!formData.case_number || !formData.title) {
      toast({
        title: "Missing Fields",
        description: "Case number and title are required",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      await caseApi.create(formData);
      toast({
        title: "Case Created",
        description: "New case has been created successfully",
      });
      setDialogOpen(false);
      setFormData({ case_number: "", fir_number: "", title: "", description: "", assigned_investigator: "" });
      fetchCases();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error.response?.data?.error || "Failed to create case",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (caseItem: CaseItem) => {
    setSelectedCase(caseItem);
    setEditFormData({
      title: caseItem.title,
      description: caseItem.description || "",
      status: caseItem.status,
      assigned_investigator: ""
    });
    setEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedCase) return;

    try {
      setSubmitting(true);
      await caseApi.update(selectedCase.id, editFormData);
      toast({
        title: "Case Updated",
        description: "Case has been updated successfully",
      });
      setEditDialogOpen(false);
      setSelectedCase(null);
      fetchCases();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.response?.data?.error || "Failed to update case",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCases = cases.filter(item => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.case_number?.toLowerCase().includes(query) ||
      item.fir_number?.toLowerCase().includes(query) ||
      item.title?.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { className: string }> = {
      OPEN: { className: "bg-success/10 text-success border-0" },
      CLOSED: { className: "bg-muted text-muted-foreground border-0" },
      IN_COURT: { className: "bg-warning/10 text-warning border-0" },
    };
    return configs[status] || configs.OPEN;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Case Management</h1>
            <p className="text-muted-foreground mt-1">
              {userRole === 'INVESTIGATOR'
                ? "Manage your assigned investigation cases"
                : userRole === 'CUSTODIAN'
                ? "View cases for evidence custody management"
                : userRole === 'FORENSIC'
                ? "View cases with evidence assigned for analysis"
                : userRole === 'PROSECUTOR'
                ? "Review cases for legal proceedings"
                : userRole === 'AUDITOR'
                ? "Audit cases for compliance verification"
                : "Create and manage investigation cases"
              }
            </p>
          </div>
          {permissions.canManageCases && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-primary glow-primary hover:opacity-90">
                  <Plus className="mr-2 h-4 w-4" />
                  New Case
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create New Case</DialogTitle>
                  <DialogDescription>
                    Enter the details for the new investigation case
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Case Number *</Label>
                      <Input
                        placeholder="e.g., CASE-2024-001"
                        value={formData.case_number}
                        onChange={(e) => setFormData({...formData, case_number: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>FIR Number</Label>
                      <Input
                        placeholder="e.g., FIR/2024/123"
                        value={formData.fir_number}
                        onChange={(e) => setFormData({...formData, fir_number: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Title *</Label>
                    <Input
                      placeholder="Case title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      placeholder="Case description..."
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Assigned Investigator</Label>
                    <Select 
                      value={formData.assigned_investigator} 
                      onValueChange={(value) => setFormData({...formData, assigned_investigator: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select investigator" />
                      </SelectTrigger>
                      <SelectContent>
                        {investigators.map((inv) => (
                          <SelectItem key={inv.id} value={inv.id}>
                            {inv.name} ({inv.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreate} disabled={submitting}>
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Case
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Total Cases</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">{stats.total_cases}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Open Cases</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{stats.open_cases}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">In Court</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-warning">{stats.in_court_cases}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Closed Cases</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-muted-foreground">{stats.closed_cases}</div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="p-4 bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by case number, FIR, or title..." 
                className="pl-10 h-11 bg-background/50 border-border/50 focus:border-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px] h-11">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_COURT">In Court</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleSearch} className="h-11">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        {/* Cases Table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden animate-fade-in-up">
          <CardHeader>
            <CardTitle>Cases</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FolderOpen className="h-12 w-12 mb-4 opacity-50" />
                <p>No cases found</p>
                <Button 
                  variant="link" 
                  onClick={() => setDialogOpen(true)}
                  className="mt-2"
                >
                  Create a new case
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead className="text-muted-foreground font-semibold">Case Number</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">FIR Number</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Title</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Investigator</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Evidence</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Created</TableHead>
                      <TableHead className="text-muted-foreground font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCases.map((item, index) => (
                      <TableRow 
                        key={item.id} 
                        className="border-border/30 hover:bg-muted/30 cursor-pointer group transition-colors"
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <TableCell className="font-mono font-medium text-primary">
                          {item.case_number}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {item.fir_number || '-'}
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <span className="truncate block">{item.title}</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("text-xs", getStatusConfig(item.status).className)}>
                            {item.status.replace(/_/g, " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {item.investigator_name || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{item.evidence_count || 0}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(item.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/cases/${item.id}`);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View Case
                            </Button>
                            {permissions.canManageCases && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEdit(item);
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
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

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit Case</DialogTitle>
              <DialogDescription>
                Update case details for {selectedCase?.case_number}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  placeholder="Case title"
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({...editFormData, title: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Case description..."
                  rows={3}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({...editFormData, description: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select 
                  value={editFormData.status} 
                  onValueChange={(value) => setEditFormData({...editFormData, status: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="IN_COURT">In Court</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assigned Investigator</Label>
                <Select 
                  value={editFormData.assigned_investigator} 
                  onValueChange={(value) => setEditFormData({...editFormData, assigned_investigator: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select investigator" />
                  </SelectTrigger>
                  <SelectContent>
                    {investigators.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.name} ({inv.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdate} disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Case
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Cases;
