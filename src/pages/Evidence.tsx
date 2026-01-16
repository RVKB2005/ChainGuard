import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Filter, Eye, FileText, Image, Video, FileAudio, File, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const Evidence = () => {
  const navigate = useNavigate();

  const mockEvidence = [
    {
      id: "EV-2025-001",
      caseNumber: "CASE-001-2025",
      type: "VIDEO",
      description: "CCTV footage from Main Street",
      status: "IN_STORAGE",
      uploadedBy: "Officer Smith",
      uploadedAt: "2025-01-15",
    },
    {
      id: "EV-2025-002",
      caseNumber: "CASE-001-2025",
      type: "IMAGE",
      description: "Crime scene photographs",
      status: "PENDING_ACCEPTANCE",
      uploadedBy: "Detective Jones",
      uploadedAt: "2025-01-16",
    },
    {
      id: "EV-2025-003",
      caseNumber: "CASE-002-2025",
      type: "DOCUMENT",
      description: "Financial records and statements",
      status: "WITH_LAB",
      uploadedBy: "Agent Williams",
      uploadedAt: "2025-01-14",
    },
    {
      id: "EV-2025-004",
      caseNumber: "CASE-002-2025",
      type: "AUDIO",
      description: "Recorded phone conversation",
      status: "IN_TRANSFER",
      uploadedBy: "Officer Chen",
      uploadedAt: "2025-01-13",
    },
  ];

  const getTypeIcon = (type: string) => {
    const icons: Record<string, typeof FileText> = {
      VIDEO: Video,
      IMAGE: Image,
      AUDIO: FileAudio,
      DOCUMENT: FileText,
      OTHER: File,
    };
    const Icon = icons[type] || File;
    return <Icon className="h-4 w-4" />;
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; className: string }> = {
      PENDING_ACCEPTANCE: { variant: "outline", className: "border-warning/50 text-warning bg-warning/10" },
      IN_STORAGE: { variant: "default", className: "bg-success/10 text-success border-0" },
      IN_TRANSFER: { variant: "secondary", className: "bg-primary/10 text-primary border-0" },
      WITH_LAB: { variant: "secondary", className: "bg-accent/10 text-accent border-0" },
      PRESENTED: { variant: "default", className: "bg-muted text-muted-foreground border-0" },
    };
    return configs[status] || configs.PENDING_ACCEPTANCE;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Evidence Registry</h1>
            <p className="text-muted-foreground mt-1">
              View and manage all registered evidence items
            </p>
          </div>
          <Button className="bg-gradient-primary glow-primary hover:opacity-90">
            <FileText className="mr-2 h-4 w-4" />
            Export Report
          </Button>
        </div>

        {/* Search and filters */}
        <Card className="p-4 bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by evidence ID, case number, or description..." 
                className="pl-10 h-11 bg-background/50 border-border/50 focus:border-primary"
              />
            </div>
            <Button variant="outline" className="h-11 border-border/50 hover:bg-muted/50">
              <Filter className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </div>
        </Card>

        {/* Evidence table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead className="text-muted-foreground font-semibold">Evidence ID</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Case</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Type</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Description</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Uploaded By</TableHead>
                  <TableHead className="text-muted-foreground font-semibold">Date</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockEvidence.map((item, index) => {
                  const statusConfig = getStatusConfig(item.status);
                  return (
                    <TableRow 
                      key={item.id} 
                      className="border-border/30 hover:bg-muted/30 cursor-pointer group transition-colors"
                      onClick={() => navigate(`/evidence/${item.id}`)}
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <TableCell className="font-mono font-medium text-primary">{item.id}</TableCell>
                      <TableCell className="font-mono text-sm">{item.caseNumber}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center">
                            {getTypeIcon(item.type)}
                          </div>
                          <span className="text-sm">{item.type}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <span className="truncate block">{item.description}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn("text-xs", statusConfig.className)}>
                          {item.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{item.uploadedBy}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.uploadedAt}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/evidence/${item.id}`);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Evidence;
