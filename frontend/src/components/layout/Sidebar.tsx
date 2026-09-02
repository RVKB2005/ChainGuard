import { NavLink } from "@/components/NavLink";
import { UserRole } from "@/types";
import { getRolePermissions } from "@/lib/auth";
import { 
  LayoutDashboard, 
  Upload, 
  FileText, 
  Users, 
  History,
  Settings,
  ShieldCheck,
  FlaskConical,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  Scale,
  FolderOpen,
  Key
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface SidebarProps {
  userRole: UserRole;
}

const Sidebar = ({ userRole }: SidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const permissions = getRolePermissions(userRole);

  const navItems = [
    {
      label: "Dashboard",
      to: "/dashboard",
      icon: LayoutDashboard,
      show: true,
      badge: null,
    },
    {
      label: "Submit Evidence",
      to: "/evidence/new",
      icon: Upload,
      show: permissions.canUpload,
      badge: null,
    },
    {
      label: "Case Management",
      to: "/cases",
      icon: FolderOpen,
      show: permissions.canViewCases,
      badge: null,
    },
    {
      label: "Access Requests",
      to: "/access-requests",
      icon: Key,
      show: permissions.canAccept,
      badge: null,
    },
    {
      label: "Custody Transfers",
      to: "/transfers",
      icon: ShieldCheck,
      show: permissions.canTransfer,
      badge: null,
    },
    {
      label: "Forensic Analysis",
      to: "/analysis",
      icon: FlaskConical,
      show: permissions.canAnalyze,
      badge: null,
    },
    {
      label: "65B Certificates",
      to: "/certificates",
      icon: FileCheck,
      show: permissions.canGenerateCertificate || permissions.canVerify,
      badge: null,
    },
    {
      label: "Audit Trail",
      to: "/audit",
      icon: History,
      show: permissions.canAudit,
      badge: null,
    },
    {
      label: "User Management",
      to: "/users",
      icon: Users,
      show: permissions.canManageUsers,
      badge: null,
    },
    {
      label: "System Settings",
      to: "/settings",
      icon: Settings,
      show: permissions.canManageSystem,
      badge: null,
    },
  ];

  const visibleItems = navItems.filter((item) => item.show);

  return (
    <TooltipProvider delayDuration={0}>
      <aside 
        className={cn(
          "relative border-r border-border bg-card transition-all duration-300 ease-in-out flex flex-col shadow-sm",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {/* Section label */}
        {!collapsed && (
          <div className="px-4 pt-4 pb-2">
            <p className="text-[10px] font-semibold text-muted-foreground tracking-widest uppercase">Navigation</p>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 flex flex-col gap-1 p-3 stagger-children">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            
            const linkContent = (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/dashboard"}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "text-muted-foreground hover:text-foreground",
                  "hover:bg-muted group relative overflow-hidden",
                  collapsed && "justify-center px-2"
                )}
                activeClassName="bg-primary/10 text-primary shadow-sm"
              >
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <Icon className={cn(
                  "h-5 w-5 shrink-0 transition-transform group-hover:scale-110",
                  "relative z-10"
                )} />
                
                {!collapsed && (
                  <>
                    <span className="relative z-10 truncate flex-1">{item.label}</span>
                    {item.badge && (
                      <Badge className="relative z-10 bg-warning/20 text-warning border-0 text-xs h-5 min-w-5 flex items-center justify-center">
                        {item.badge}
                      </Badge>
                    )}
                  </>
                )}
                
                {/* Active indicator */}
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full opacity-0 group-[.bg-primary\\/10]:opacity-100 transition-opacity" />
              </NavLink>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.to}>
                  <TooltipTrigger asChild>
                    {linkContent}
                  </TooltipTrigger>
                  <TooltipContent side="right" className="font-medium flex items-center gap-2">
                    {item.label}
                    {item.badge && (
                      <Badge className="bg-warning/20 text-warning border-0 text-xs">{item.badge}</Badge>
                    )}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkContent;
          })}
        </nav>

        {/* Quick actions for specific roles */}
        {!collapsed && (userRole === "CUSTODIAN" || userRole === "PROSECUTOR") && (
          <div className="p-3 border-t border-border">
            <div className="p-3 rounded-xl bg-success/5 border border-success/20">
              <div className="flex items-center gap-2 mb-2">
                <FileCheck className="h-4 w-4 text-success" />
                <span className="text-xs font-semibold text-success">Section 65B</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Generate court-compliant certificates from the Evidence Registry
              </p>
            </div>
          </div>
        )}

        {/* Collapse toggle */}
        <div className="p-3 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              "w-full justify-center text-muted-foreground hover:text-foreground hover:bg-muted",
              !collapsed && "justify-start"
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 mr-2" />
                <span className="text-xs">Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
};

export default Sidebar;
