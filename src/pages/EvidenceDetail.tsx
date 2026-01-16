import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, CheckCircle, FileText, Hash } from "lucide-react";
import { useParams } from "react-router-dom";

const EvidenceDetail = () => {
  const { id } = useParams();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">Evidence Detail</h1>
            <p className="text-muted-foreground mt-2 font-mono">{id}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Hash className="mr-2 h-4 w-4" />
              Verify Hash
            </Button>
            <Button variant="outline">
              <FileText className="mr-2 h-4 w-4" />
              CoC Report
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>CCTV footage from Main Street</CardTitle>
                <CardDescription>Case: CASE-001-2025</CardDescription>
              </div>
              <Badge>IN STORAGE</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="overview" className="w-full">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="timeline">Chain of Custody</TabsTrigger>
                <TabsTrigger value="files">Files</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-4">Collection Details</h3>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Collected By:</dt>
                        <dd className="font-medium">Officer Smith</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Collection Date:</dt>
                        <dd className="font-medium">2025-01-15 14:30:00</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Source Method:</dt>
                        <dd className="font-medium">CCTV Export</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Location:</dt>
                        <dd className="font-medium">123 Main Street</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-4">File Information</h3>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Type:</dt>
                        <dd className="font-medium">VIDEO</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">File Size:</dt>
                        <dd className="font-medium">45.3 MB</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">MIME Type:</dt>
                        <dd className="font-medium">video/mp4</dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">SHA-256 Hash:</dt>
                        <dd className="font-mono text-xs break-all">a3f5e8b2c1d4...</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-sm text-muted-foreground">
                    CCTV footage captured from Main Street security camera showing the incident on January 15, 2025 at approximately 2:30 PM.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="timeline" className="space-y-4">
                <div className="space-y-4">
                  {/* Timeline item */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                        <CheckCircle className="h-5 w-5 text-primary-foreground" />
                      </div>
                      <div className="flex-1 w-px bg-border mt-2" />
                    </div>
                    <div className="flex-1 pb-8">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold">Evidence Registered</h4>
                        <span className="text-sm text-muted-foreground">2025-01-15 14:45</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        By Officer Smith
                      </p>
                      <div className="text-xs font-mono text-muted-foreground">
                        TX: 0x1234...5678 | Block: 12345
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                        <CheckCircle className="h-5 w-5 text-primary-foreground" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold">Custody Accepted</h4>
                        <span className="text-sm text-muted-foreground">2025-01-15 15:00</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        By Custodian Johnson
                      </p>
                      <div className="text-xs font-mono text-muted-foreground">
                        TX: 0xabcd...efgh | Block: 12346
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="files" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Evidence File</CardTitle>
                  </CardHeader>
                  <CardContent className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">video_evidence_001.mp4</p>
                      <p className="text-sm text-muted-foreground">45.3 MB • video/mp4</p>
                    </div>
                    <Button variant="outline">
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button className="w-full">Accept into Custody</Button>
                  <Button variant="outline" className="w-full">Request Transfer</Button>
                  <Button variant="outline" className="w-full">Upload Analysis</Button>
                  <Button variant="outline" className="w-full">Generate CoC PDF</Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EvidenceDetail;
