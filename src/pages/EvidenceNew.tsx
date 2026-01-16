import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileText } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { evidenceSchema } from "@/lib/validation";

const EvidenceNew = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    caseId: "",
    evidenceType: "",
    collectedBy: "",
    collectedAt: "",
    sourceMethod: "",
    location: "",
    description: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const result = evidenceSchema.safeParse(formData);
    if (!result.success) {
      toast({
        title: "Validation Error",
        description: result.error.errors[0].message,
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }
    
    // TODO: Implement evidence upload with validated data
    setTimeout(() => {
      toast({
        title: "Evidence Submitted",
        description: "Evidence has been registered successfully",
      });
      setIsLoading(false);
    }, 1000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Submit New Evidence</h1>
          <p className="text-muted-foreground mt-2">
            Upload and register digital evidence with complete metadata
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Evidence Upload Wizard</CardTitle>
            <CardDescription>
              Step 1: Upload files and provide required metadata
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* File Upload */}
              <div className="space-y-2">
                <Label>Evidence Files</Label>
                <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Drag and drop files here, or click to browse
                  </p>
                  <Input type="file" className="hidden" id="file-upload" multiple />
                  <Button type="button" variant="outline" size="sm">
                    Select Files
                  </Button>
                </div>
              </div>

              {/* Case Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="case">Case Number *</Label>
                  <Select required value={formData.caseId} onValueChange={(value) => setFormData({...formData, caseId: value})}>
                    <SelectTrigger id="case">
                      <SelectValue placeholder="Select or create case" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">+ Create New Case</SelectItem>
                      <SelectItem value="case-001">CASE-001-2025</SelectItem>
                      <SelectItem value="case-002">CASE-002-2025</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Evidence Type *</Label>
                  <Select required value={formData.evidenceType} onValueChange={(value) => setFormData({...formData, evidenceType: value})}>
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
                    required
                    value={formData.collectedBy}
                    onChange={(e) => setFormData({...formData, collectedBy: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collected-at">Collection Date/Time *</Label>
                  <Input
                    id="collected-at"
                    type="datetime-local"
                    required
                    value={formData.collectedAt}
                    onChange={(e) => setFormData({...formData, collectedAt: e.target.value})}
                  />
                </div>
              </div>

              {/* Source and Location */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="source">Source/Method *</Label>
                  <Input
                    id="source"
                    placeholder="e.g., CCTV export, phone extraction"
                    required
                    value={formData.sourceMethod}
                    onChange={(e) => setFormData({...formData, sourceMethod: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="Collection location (optional)"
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
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={isLoading}>
                  <FileText className="mr-2 h-4 w-4" />
                  {isLoading ? "Submitting..." : "Submit Evidence"}
                </Button>
                <Button type="button" variant="outline">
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
