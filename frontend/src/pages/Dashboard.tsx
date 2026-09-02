import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import UploaderDashboard from "@/components/dashboard/UploaderDashboard";
import CustodianDashboard from "@/components/dashboard/CustodianDashboard";
import InvestigatorDashboard from "@/components/dashboard/InvestigatorDashboard";
import ForensicDashboard from "@/components/dashboard/ForensicDashboard";
import ProsecutorDashboard from "@/components/dashboard/ProsecutorDashboard";
import AuditorDashboard from "@/components/dashboard/AuditorDashboard";
import { Skeleton } from "@/components/ui/skeleton";

const Dashboard = () => {
  const { userRole, loading } = useAuth();

  // Show loading state while fetching user role
  if (loading || !userRole) {
    return (
      <DashboardLayout>
        <div className="space-y-6 p-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </DashboardLayout>
    );
  }

  const renderDashboard = () => {
    switch (userRole) {
      case "ADMIN":
        return <AdminDashboard />;
      case "UPLOADER":
        return <UploaderDashboard />;
      case "CUSTODIAN":
        return <CustodianDashboard />;
      case "INVESTIGATOR":
        return <InvestigatorDashboard />;
      case "FORENSIC":
        return <ForensicDashboard />;
      case "PROSECUTOR":
        return <ProsecutorDashboard />;
      case "AUDITOR":
        return <AuditorDashboard />;
      default:
        return <UploaderDashboard />;
    }
  };

  return (
    <DashboardLayout>
      {renderDashboard()}
    </DashboardLayout>
  );
};

export default Dashboard;
