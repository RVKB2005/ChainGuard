import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileCheck, Download, Loader2, Eye, ExternalLink, Shield } from "lucide-react";
import { certificateApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Certificate {
  id: string;
  evidence_id: string;
  evidence_number?: string;
  evidence_description?: string;
  certificate_number: string;
  certifier_name: string;
  certifier_designation: string;
  organization: string;
  generated_by_name?: string;
  case_number?: string;
  pdf_ipfs_hash: string;
  blockchain_tx_hash?: string;
  generated_at: string;
  download_url?: string;
}

const Certificates = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    fetchCertificates();
  }, [page]);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const response = await certificateApi.getAll({ page, limit });
      setCertificates(response.data.certificates || response.data || []);
      setTotal(response.data.total || 0);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch certificates",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (cert: Certificate) => {
    try {
      setDownloading(cert.id);
      const response = await certificateApi.download(cert.id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Section65B_Certificate_${cert.certificate_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Download Started",
        description: "Certificate PDF is being downloaded",
      });
    } catch (error: any) {
      toast({
        title: "Download Failed",
        description: error.response?.data?.error || "Failed to download certificate",
        variant: "destructive",
      });
    } finally {
      setDownloading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Section 65B Certificates</h1>
            <p className="text-muted-foreground mt-1">
              View and download generated certificates for court proceedings
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-success/10 border border-success/20">
            <Shield className="h-4 w-4 text-success" />
            <span className="text-sm text-success font-medium">Court Compliant</span>
          </div>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden animate-fade-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-primary" />
              Generated Certificates
              {total > 0 && (
                <Badge variant="secondary" className="ml-2">{total} total</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : certificates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileCheck className="h-12 w-12 mb-4 opacity-50" />
                <p>No certificates generated yet</p>
                <p className="text-sm mt-1">Generate certificates from the Evidence Detail page</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/50 hover:bg-transparent">
                        <TableHead className="text-muted-foreground font-semibold">Certificate #</TableHead>
                        <TableHead className="text-muted-foreground font-semibold">Evidence</TableHead>
                        <TableHead className="text-muted-foreground font-semibold">Case</TableHead>
                        <TableHead className="text-muted-foreground font-semibold">Certifier</TableHead>
                        <TableHead className="text-muted-foreground font-semibold">Organization</TableHead>
                        <TableHead className="text-muted-foreground font-semibold">Generated</TableHead>
                        <TableHead className="text-muted-foreground font-semibold text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {certificates.map((cert, index) => (
                        <TableRow 
                          key={cert.id} 
                          className="border-border/30 hover:bg-muted/30 group transition-colors"
                          style={{ animationDelay: `${index * 0.05}s` }}
                        >
                          <TableCell className="font-mono font-medium text-primary">
                            {cert.certificate_number}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-mono text-sm">{cert.evidence_number || cert.evidence_id.substring(0, 8)}...</span>
                              {cert.evidence_description && (
                                <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                                  {cert.evidence_description}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {cert.case_number || '-'}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm">{cert.certifier_name}</span>
                              <span className="text-xs text-muted-foreground">{cert.certifier_designation}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{cert.organization}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(cert.generated_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate(`/evidence/${cert.evidence_id}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownload(cert)}
                                disabled={downloading === cert.id}
                              >
                                {downloading === cert.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                              </Button>
                              {cert.blockchain_tx_hash && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => window.open(`https://explorer.example.com/tx/${cert.blockchain_tx_hash}`, '_blank')}
                                  title="View on blockchain"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                    <p className="text-sm text-muted-foreground">
                      Page {page} of {totalPages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Certificates;
