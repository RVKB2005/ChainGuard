import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Search } from "lucide-react";

const Audit = () => {
  const mockAuditLogs = [
    {
      id: "1",
      timestamp: "2025-01-16 10:30:00",
      user: "Officer Smith",
      action: "EVIDENCE_REGISTERED",
      evidenceId: "EV-2025-001",
      details: "New evidence uploaded",
    },
    {
      id: "2",
      timestamp: "2025-01-16 11:00:00",
      user: "Custodian Johnson",
      action: "CUSTODY_ACCEPTED",
      evidenceId: "EV-2025-001",
      details: "Custody accepted",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Audit Log</h1>
            <p className="text-muted-foreground mt-2">
              Complete audit trail of all system activities
            </p>
          </div>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>

        <Card className="p-6">
          <div className="flex gap-3 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search audit logs..." className="pl-10" />
            </div>
            <Input type="date" className="w-auto" />
            <Input type="date" className="w-auto" />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Evidence ID</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAuditLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono">{log.timestamp}</TableCell>
                  <TableCell>{log.user}</TableCell>
                  <TableCell>
                    <span className="font-medium">{log.action.replace(/_/g, " ")}</span>
                  </TableCell>
                  <TableCell className="font-mono">{log.evidenceId}</TableCell>
                  <TableCell>{log.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Audit;
