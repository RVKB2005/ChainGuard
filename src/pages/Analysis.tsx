import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FlaskConical, Upload } from "lucide-react";

const Analysis = () => {
  const mockAnalysis = [
    {
      id: "AN-001",
      evidenceId: "EV-2025-001",
      analyst: "Dr. Williams",
      toolsUsed: "FTK Imager, EnCase",
      summary: "Digital forensic analysis completed",
      completedAt: "2025-01-17",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Forensic Analysis</h1>
            <p className="text-muted-foreground mt-2">
              View and upload forensic analysis reports
            </p>
          </div>
          <Button>
            <Upload className="mr-2 h-4 w-4" />
            Upload Analysis
          </Button>
        </div>

        <Card className="p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Analysis ID</TableHead>
                <TableHead>Evidence ID</TableHead>
                <TableHead>Analyst</TableHead>
                <TableHead>Tools Used</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAnalysis.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono">{item.id}</TableCell>
                  <TableCell className="font-mono">{item.evidenceId}</TableCell>
                  <TableCell>{item.analyst}</TableCell>
                  <TableCell>{item.toolsUsed}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.summary}</TableCell>
                  <TableCell>{item.completedAt}</TableCell>
                  <TableCell>
                    <Badge variant="default">
                      <FlaskConical className="mr-1 h-3 w-3" />
                      Complete
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Analysis;
