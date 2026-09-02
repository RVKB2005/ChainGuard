import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FlaskConical, Upload, Loader2, Eye, FileText, X } from "lucide-react";
import { analysisApi, evidenceApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Analysis {
  id: string;
  evidence_id: string;
  evidence_description?: string;
  analyst_id: string;
  analyst_name?: string;
  tools_used: string;
  methodology?: string;
  findings: string;
  conclusion?: string;
  report_file?: string;
  created_at: string;
}

interface EvidenceOption {
  id: string;
  description: string;
  evidence_type: string;
}

const Analysis = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [assignedEvidence, setAssignedEvidence] = useState<EvidenceOption[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState({
    evidenceId: "",
    toolsUsed: "",
    methodology: "",
    findings: "",
    conclusion: ""
  });

  useEffect(() => {
    fetchAnalyses();
    fetchAssignedEvidence();
  }, []);

  const fetchAnalyses = async () => {
    try {
      setLoading(true);
      const response = await analysisApi.getAll();
      setAnalyses(response.data.analyses || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch analyses",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignedEvidence = async () => {
    try {
      const response = await analysisApi.getAssignedEvidence();
      setAssignedEvidence(response.data || []);
    } catch (error) {
      // Fallback to all evidence with WITH_LAB status
      try {
        const response = await evidenceApi.getAll({ status: 'WITH_LAB' });
        setAssignedEvidence(response.data.evidence || response.data || []);
      } catch (e) {
        console.error("Failed to fetch evidence:", e);
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.evidenceId || !formData.toolsUsed || !formData.findings) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const submitData = new FormData();
      submitData.append('evidence_id', formData.evidenceId);
      submitData.append('tools_used', formData.toolsUsed);
      submitData.append('methodology', formData.methodology);
      submitData.append('findings', formData.findings);
      submitData.append('conclusion', formData.conclusion);
      
      if (selectedFile) {
        submitData.append('report', selectedFile);
      }

      await analysisApi.submit(submitData);
      
      toast({
        title: "Analysis Submitted",
        description: "Forensic analysis report has been submitted successfully",
      });
      
      setDialogOpen(false);
      setFormData({ evidenceId: "", toolsUsed: "", methodology: "", findings: "", conclusion: "" });
      setSelectedFile(null);
      fetchAnalyses();
    } catch (error: any) {
      toast({
        title: "Submission Failed",
        description: error.response?.data?.error || "Failed to submit analysis",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold">Forensic Analysis</h1>
            <p className="text-muted-foreground mt-2">
              View and upload forensic analysis reports
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary glow-primary hover:opacity-90">
                <Upload className="mr-2 h-4 w-4" />
                Upload Analysis
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Submit Forensic Analysis</DialogTitle>
                <DialogDescription>
                  Upload your forensic analysis report for the assigned evidence
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                <div className="space-y-2">
                  <Label>Evidence *</Label>
                  <Select 
                    value={formData.evidenceId} 
                    onValueChange={(value) => setFormData({...formData, evidenceId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select evidence" />
                    </SelectTrigger>
                    <SelectContent>
                      {assignedEvidence.map((ev) => (
                        <SelectItem key={ev.id} value={ev.id}>
                          {ev.description} ({ev.evidence_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Tools Used *</Label>
                  <Input
                    placeholder="e.g., FTK Imager, EnCase, Autopsy"
                    value={formData.toolsUsed}
                    onChange={(e) => setFormData({...formData, toolsUsed: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Methodology</Label>
                  <Textarea
                    placeholder="Describe the forensic methodology used..."
                    rows={3}
                    value={formData.methodology}
                    onChange={(e) => setFormData({...formData, methodology: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Findings *</Label>
                  <Textarea
                    placeholder="Detailed findings from the analysis..."
                    rows={4}
                    value={formData.findings}
                    onChange={(e) => setFormData({...formData, findings: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Conclusion</Label>
                  <Textarea
                    placeholder="Summary and conclusion..."
                    rows={3}
                    value={formData.conclusion}
                    onChange={(e) => setFormData({...formData, conclusion: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Report File (PDF)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      Select File
                    </Button>
                    {selectedFile && (
                      <div className="flex items-center gap-2 text-sm">
                        <span>{selectedFile.name}</span>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setSelectedFile(null)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={submitting}>
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit Analysis
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <CardHeader>
            <CardTitle>Analysis Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : analyses.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FlaskConical className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No analysis reports found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Analysis ID</TableHead>
                    <TableHead>Evidence</TableHead>
                    <TableHead>Analyst</TableHead>
                    <TableHead>Tools Used</TableHead>
                    <TableHead>Findings Summary</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analyses.map((item) => (
                    <TableRow key={item.id} className="border-border/30">
                      <TableCell className="font-mono text-sm">
                        {item.id.substring(0, 8)}...
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {item.evidence_description || item.evidence_id.substring(0, 8)}...
                      </TableCell>
                      <TableCell>{item.analyst_name || 'Unknown'}</TableCell>
                      <TableCell>{item.tools_used}</TableCell>
                      <TableCell className="max-w-xs truncate">{item.findings}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(item.created_at)}
                      </TableCell>
                      <TableCell>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => navigate(`/evidence/${item.evidence_id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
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

export default Analysis;
