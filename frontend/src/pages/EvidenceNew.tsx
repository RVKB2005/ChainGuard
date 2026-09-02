import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileText, X, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getRolePermissions } from "@/lib/auth";
import { evidenceApi, caseApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface CaseOption {
  id: string;
  case_number: string;
  title: string;
}

const EvidenceNew = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { userRole } = useAuth();
  const permissions = getRolePermissions(userRole!);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [cases, setCases] = useState<CaseOption[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const [formData, setFormData] = useState({
    caseId: "",
    evidenceType: "",
    collectedBy: "",
    collectedAt: "",
    sourceMethod: "",
    location: "",
    description: ""
  });

  // Check if user has permission to upload evidence
  if (!permissions.canUpload) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="animate-fade-in-up">
            <h1 className="text-3xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground mt-2">
              You do not have permission to upload evidence
            </p>
          </div>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <AlertTriangle className="h-12 w-12 mb-4 text-warning" />
                <h3 className="text-lg font-semibold mb-2">Upload Restricted</h3>
                <p className="text-center max-w-md mb-4">
                  {userRole === 'ADMIN' 
                    ? "System administrators cannot upload evidence per security policy."
                    : userRole === 'CUSTODIAN'
                    ? "Evidence custodians manage existing evidence but cannot upload new items."
                    : userRole === 'INVESTIGATOR'
                    ? "Case supervisors monitor evidence but cannot upload new items."
                    : userRole === 'FORENSIC'
                    ? "Forensic analysts work with assigned evidence but cannot upload new items."
                    : userRole === 'PROSECUTOR'
                    ? "Prosecutors verify evidence but cannot upload new items."
                    : userRole === 'AUDITOR'
                    ? "Auditors review evidence but cannot upload new items."
                    : "Only Evidence Reporters (Police Officers/Field Investigators) can upload new evidence."
                  }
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
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      const response = await caseApi.getAll();
      setCases(response.data.cases || response.data || []);
    } catch (error) {
      console.error("Failed to fetch cases:", error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedFiles.length === 0) {
      toast({
        title: "No Files Selected",
        description: "Please select at least one file to upload",
        variant: "destructive",
      });
      return;
    }

    if (!formData.caseId || !formData.evidenceType || !formData.description) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setUploadProgress(0);

    try {
      // Upload each file as separate evidence
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const uploadData = new FormData();
        
        uploadData.append('file', file);
        uploadData.append('case_id', formData.caseId);
        uploadData.append('evidence_type', formData.evidenceType);
        uploadData.append('description', formData.description);
        uploadData.append('collected_by', formData.collectedBy);
        uploadData.append('collected_at', formData.collectedAt);
        uploadData.append('source_method', formData.sourceMethod);
        uploadData.append('location', formData.location);

        await evidenceApi.upload(uploadData);
        setUploadProgress(((i + 1) / selectedFiles.length) * 100);
      }

      toast({
        title: "Evidence Submitted",
        description: `${selectedFiles.length} evidence file(s) registered successfully and automatically taken into custody`,
      });
      
      navigate('/cases');
    } catch (error: any) {
      toast({
        title: "Upload Failed",
        description: error.response?.data?.error || "Failed to upload evidence",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="animate-fade-in-up">
          <h1 className="text-3xl font-bold">Submit New Evidence</h1>
          <p className="text-muted-foreground mt-2">
            Upload and register digital evidence with complete metadata
          </p>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <CardHeader>
            <CardTitle>Evidence Upload</CardTitle>
            <CardDescription>
              Upload files and provide required metadata for chain of custody
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* File Upload */}
              <div className="space-y-2">
                <Label>Evidence Files *</Label>
                <div 
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer",
                    "hover:border-primary/50 hover:bg-muted/30",
                    selectedFiles.length > 0 && "border-primary/30 bg-primary/5"
                  )}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Drag and drop files here, or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supports: Images, Videos, Audio, Documents (Max 100MB per file)
                  </p>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    className="hidden" 
                    multiple 
                    onChange={handleFileSelect}
                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                  />
                </div>

                {/* Selected Files List */}
                {selectedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-sm font-medium">{file.name}</p>
                            <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(index);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Case Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="case">Case *</Label>
                  <Select 
                    value={formData.caseId} 
                    onValueChange={(value) => setFormData({...formData, caseId: value})}
                  >
                    <SelectTrigger id="case">
                      <SelectValue placeholder="Select case" />
                    </SelectTrigger>
                    <SelectContent>
                      {cases.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.case_number} - {c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Evidence Type *</Label>
                  <Select 
                    value={formData.evidenceType} 
                    onValueChange={(value) => setFormData({...formData, evidenceType: value})}
                  >
                    <SelectTrigger id="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VIDEO">Video</SelectItem>
                      <SelectItem value="IMAGE">Image</SelectItem>
                      <SelectItem value="AUDIO">Audio</SelectItem>
                      <SelectItem value="DOCUMENT">Document</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Collection Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="collected-by">Collected By *</Label>
                  <Input
                    id="collected-by"
                    placeholder="Officer name or agency"
                    value={formData.collectedBy}
                    onChange={(e) => setFormData({...formData, collectedBy: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collected-at">Collection Date/Time</Label>
                  <Input
                    id="collected-at"
                    type="datetime-local"
                    value={formData.collectedAt}
                    onChange={(e) => setFormData({...formData, collectedAt: e.target.value})}
                  />
                </div>
              </div>

              {/* Source and Location */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="source">Source/Method</Label>
                  <Input
                    id="source"
                    placeholder="e.g., CCTV export, phone extraction"
                    value={formData.sourceMethod}
                    onChange={(e) => setFormData({...formData, sourceMethod: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="Collection location"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Detailed description of the evidence..."
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              {/* Upload Progress */}
              {isLoading && uploadProgress > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Uploading...</span>
                    <span>{Math.round(uploadProgress)}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="bg-gradient-primary glow-primary hover:opacity-90"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Submit Evidence
                    </>
                  )}
                </Button>
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => navigate('/evidence')}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EvidenceNew;
