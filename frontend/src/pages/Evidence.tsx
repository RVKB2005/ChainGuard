import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { FileText } from "lucide-react";

const Evidence = () => {
  const navigate = useNavigate();

  // Redirect all users to case management since evidence is now case-centric
  useEffect(() => {
    navigate('/cases');
  }, [navigate]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <FileText className="h-12 w-12 mb-4 opacity-50" />
          <h3 className="text-lg font-semibold mb-2">Redirecting to Case Management</h3>
          <p className="text-center max-w-md">
            Evidence is now organized by cases. Redirecting you to Case Management...
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Evidence;