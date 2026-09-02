import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { UserPlus, Search, Loader2, Edit, UserX, RefreshCw, Users as UsersIcon } from "lucide-react";
import { userApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  designation?: string;
  badge_number?: string;
  agency_id?: string;
  is_active: boolean;
  created_at: string;
}

interface UserStats {
  by_role: { role: string; count: number; active_count: number }[];
  totals: { total: number; active: number; new_this_week: number };
}

const Users = () => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Create user dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "UPLOADER" as UserRole,
    designation: "",
    badge_number: ""
  });
  
  // Edit user dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({
    name: "",
    designation: "",
    badge_number: "",
    role: "" as UserRole,
    is_active: true
  });

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [roleFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (roleFilter !== "all") params.role = roleFilter;
      if (searchQuery) params.search = searchQuery;
      
      const response = await userApi.getAll(params);
      setUsers(response.data.users || response.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await userApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setCreating(true);
      await userApi.create({
        name: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        designation: newUser.designation,
        badge_number: newUser.badge_number
      });
      
      toast({
        title: "User Created",
        description: "New user has been created successfully",
      });
      
      setCreateDialogOpen(false);
      setNewUser({ name: "", email: "", password: "", role: "UPLOADER", designation: "", badge_number: "" });
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error.response?.data?.error || "Failed to create user",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setEditFormData({
      name: user.name,
      designation: user.designation || "",
      badge_number: user.badge_number || "",
      role: user.role,
      is_active: user.is_active
    });
    setEditDialogOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    try {
      setEditing(true);
      await userApi.update(editingUser.id, editFormData);
      
      toast({
        title: "User Updated",
        description: "User has been updated successfully",
      });
      
      setEditDialogOpen(false);
      setEditingUser(null);
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.response?.data?.error || "Failed to update user",
        variant: "destructive",
      });
    } finally {
      setEditing(false);
    }
  };

  const handleDeactivateUser = async (userId: string) => {
    if (userId === currentUser?.id) {
      toast({
        title: "Cannot Deactivate",
        description: "You cannot deactivate your own account",
        variant: "destructive",
      });
      return;
    }

    try {
      await userApi.deactivate(userId);
      toast({
        title: "User Deactivated",
        description: "User has been deactivated successfully",
      });
      fetchUsers();
      fetchStats();
    } catch (error: any) {
      toast({
        title: "Deactivation Failed",
        description: error.response?.data?.error || "Failed to deactivate user",
        variant: "destructive",
      });
    }
  };

  const filteredUsers = users.filter(user => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.designation?.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getRoleBadgeClass = (role: string) => {
    const classes: Record<string, string> = {
      ADMIN: "bg-destructive/10 text-destructive",
      CUSTODIAN: "bg-primary/10 text-primary",
      INVESTIGATOR: "bg-warning/10 text-warning",
      FORENSIC: "bg-accent/10 text-accent",
      PROSECUTOR: "bg-success/10 text-success",
      AUDITOR: "bg-muted text-muted-foreground",
      UPLOADER: "bg-secondary text-secondary-foreground",
    };
    return classes[role] || "bg-muted text-muted-foreground";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in-up">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage system users and their permissions
            </p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary glow-primary hover:opacity-90">
                <UserPlus className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New User</DialogTitle>
                <DialogDescription>
                  Add a new user to the system
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input
                      placeholder="Full name"
                      value={newUser.name}
                      onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      placeholder="email@example.com"
                      value={newUser.email}
                      onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Password *</Label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={newUser.password}
                      onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role *</Label>
                    <Select 
                      value={newUser.role} 
                      onValueChange={(value) => setNewUser({...newUser, role: value as UserRole})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">Administrator</SelectItem>
                        <SelectItem value="UPLOADER">Evidence Reporter</SelectItem>
                        <SelectItem value="CUSTODIAN">Evidence Custodian</SelectItem>
                        <SelectItem value="INVESTIGATOR">Case Supervisor</SelectItem>
                        <SelectItem value="FORENSIC">Forensic Analyst</SelectItem>
                        <SelectItem value="PROSECUTOR">Prosecutor</SelectItem>
                        <SelectItem value="AUDITOR">External Auditor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Designation</Label>
                    <Input
                      placeholder="Job title"
                      value={newUser.designation}
                      onChange={(e) => setNewUser({...newUser, designation: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Badge Number</Label>
                    <Input
                      placeholder="Badge/ID number"
                      value={newUser.badge_number}
                      onChange={(e) => setNewUser({...newUser, badge_number: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateUser} disabled={creating}>
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create User
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Total Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{stats.totals.total}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Active Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-success">{stats.totals.active}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">New This Week</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-accent">{stats.totals.new_this_week}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">Inactive</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-muted-foreground">
                  {stats.totals.total - stats.totals.active}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search and Filters */}
        <Card className="p-4 bg-card/50 backdrop-blur-sm border-border/50 animate-fade-in">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name, email, or designation..." 
                className="pl-10 h-11 bg-background/50 border-border/50 focus:border-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[180px] h-11">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="ADMIN">Administrator</SelectItem>
                <SelectItem value="UPLOADER">Evidence Reporter</SelectItem>
                <SelectItem value="CUSTODIAN">Evidence Custodian</SelectItem>
                <SelectItem value="INVESTIGATOR">Case Supervisor</SelectItem>
                <SelectItem value="FORENSIC">Forensic Analyst</SelectItem>
                <SelectItem value="PROSECUTOR">Prosecutor</SelectItem>
                <SelectItem value="AUDITOR">External Auditor</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { fetchUsers(); fetchStats(); }} className="h-11">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden animate-fade-in-up">
          <CardHeader>
            <CardTitle>Users</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <UsersIcon className="h-12 w-12 mb-4 opacity-50" />
                <p>No users found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead className="text-muted-foreground font-semibold">Name</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Email</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Role</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Designation</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Badge #</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
                      <TableHead className="text-muted-foreground font-semibold">Created</TableHead>
                      <TableHead className="text-muted-foreground font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user, index) => (
                      <TableRow 
                        key={user.id} 
                        className="border-border/30 hover:bg-muted/30 group transition-colors"
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell className="text-sm">{user.email}</TableCell>
                        <TableCell>
                          <Badge className={cn("text-xs", getRoleBadgeClass(user.role))}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{user.designation || '-'}</TableCell>
                        <TableCell className="font-mono text-sm">{user.badge_number || '-'}</TableCell>
                        <TableCell>
                          <Badge className={user.is_active ? "bg-success/10 text-success border-0" : "bg-destructive/10 text-destructive border-0"}>
                            {user.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(user.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleEditUser(user)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {user.is_active && user.id !== currentUser?.id && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                                onClick={() => handleDeactivateUser(user.id)}
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit User Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                Update user details for {editingUser?.email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  placeholder="Full name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Designation</Label>
                  <Input
                    placeholder="Job title"
                    value={editFormData.designation}
                    onChange={(e) => setEditFormData({...editFormData, designation: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Badge Number</Label>
                  <Input
                    placeholder="Badge/ID number"
                    value={editFormData.badge_number}
                    onChange={(e) => setEditFormData({...editFormData, badge_number: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select 
                    value={editFormData.role} 
                    onValueChange={(value) => setEditFormData({...editFormData, role: value as UserRole})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                      <SelectItem value="UPLOADER">Evidence Reporter</SelectItem>
                      <SelectItem value="CUSTODIAN">Evidence Custodian</SelectItem>
                      <SelectItem value="INVESTIGATOR">Case Supervisor</SelectItem>
                      <SelectItem value="FORENSIC">Forensic Analyst</SelectItem>
                      <SelectItem value="PROSECUTOR">Prosecutor</SelectItem>
                      <SelectItem value="AUDITOR">External Auditor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select 
                    value={editFormData.is_active ? "active" : "inactive"} 
                    onValueChange={(value) => setEditFormData({...editFormData, is_active: value === "active"})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateUser} disabled={editing}>
                {editing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Users;
