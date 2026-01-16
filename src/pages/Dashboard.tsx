import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import UploaderDashboard from "@/components/dashboard/UploaderDashboard";
import CustodianDashboard from "@/components/dashboard/CustodianDashboard";
import ForensicDashboard from "@/components/dashboard/ForensicDashboard";
import ProsecutorDashboard from "@/components/dashboard/ProsecutorDashboard";
import AuditorDashboard from "@/components/dashboard/AuditorDashboard";

const Dashboard = () => {
  const { userRole } = useAuth();

  if (!userRole) {
    return null;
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
        return <CustodianDashboard />;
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
