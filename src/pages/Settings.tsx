import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

const Settings = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure system-wide settings and preferences
          </p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Blockchain Configuration</CardTitle>
              <CardDescription>
                Configure blockchain network and node settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>RPC Endpoint</Label>
                <Input defaultValue="http://localhost:8545" disabled />
              </div>
              <div className="space-y-2">
                <Label>Contract Address</Label>
                <Input defaultValue="0x..." disabled className="font-mono" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Node Status</Label>
                  <p className="text-sm text-muted-foreground">Connected</p>
                </div>
                <div className="h-3 w-3 rounded-full bg-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Storage Settings</CardTitle>
              <CardDescription>
                Configure file storage and retention policies
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Storage Endpoint</Label>
                <Input defaultValue="s3://evidence-files" disabled />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Auto-archive old evidence</Label>
                  <p className="text-sm text-muted-foreground">After 2 years of inactivity</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Configure security and audit settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Record all access on blockchain</Label>
                  <p className="text-sm text-muted-foreground">Log every evidence view/download</p>
                </div>
                <Switch />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require MFA for admin actions</Label>
                  <p className="text-sm text-muted-foreground">Two-factor authentication</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button variant="outline">Reset to Defaults</Button>
            <Button>Save Changes</Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
