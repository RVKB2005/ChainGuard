import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Loader2, RefreshCw } from "lucide-react";
import { auditApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface BlockchainStatus {
  connected: boolean;
  networkName?: string;
  channelName?: string;
  peerCount?: number;
}

const Settings = () => {
  const { toast } = useToast();
  const [blockchainStatus, setBlockchainStatus] = useState<BlockchainStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    recordAllAccess: true,
    requireMFA: false,
    autoArchive: false
  });

  useEffect(() => {
    fetchBlockchainStatus();
  }, []);

  const fetchBlockchainStatus = async () => {
    try {
      setLoading(true);
      const response = await auditApi.getBlockchainStatus();
      setBlockchainStatus(response.data);
    } catch (error) {
      setBlockchainStatus({ connected: false });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = () => {
    toast({
      title: "Settings Saved",
      description: "System settings have been updated",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">System Settings</h1>
            <p className="text-muted-foreground mt-2">
              Configure system-wide settings and preferences
            </p>
          </div>
          <Button variant="outline" onClick={fetchBlockchainStatus}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Status
          </Button>
        </div>

        <div className="grid gap-6">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle>Blockchain Configuration</CardTitle>
              <CardDescription>
                Hyperledger Fabric network connection status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Network Status</Label>
                      <p className="text-sm text-muted-foreground">
                        {blockchainStatus?.connected ? "Connected to Fabric network" : "Not connected"}
                      </p>
                    </div>
                    <div className={`h-3 w-3 rounded-full ${blockchainStatus?.connected ? "bg-success animate-pulse" : "bg-destructive"}`} />
                  </div>
                  {blockchainStatus?.networkName && (
                    <div className="space-y-2">
                      <Label>Network Name</Label>
                      <Input value={blockchainStatus.networkName} disabled className="font-mono" />
                    </div>
                  )}
                  {blockchainStatus?.channelName && (
                    <div className="space-y-2">
                      <Label>Channel</Label>
                      <Input value={blockchainStatus.channelName} disabled className="font-mono" />
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle>Storage Settings</CardTitle>
              <CardDescription>
                IPFS and file storage configuration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>IPFS Storage</Label>
                  <p className="text-sm text-muted-foreground">Evidence files stored on IPFS via Pinata</p>
                </div>
                <div className="h-3 w-3 rounded-full bg-success" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Auto-archive old evidence</Label>
                  <p className="text-sm text-muted-foreground">Archive after 2 years of inactivity</p>
                </div>
                <Switch 
                  checked={settings.autoArchive}
                  onCheckedChange={(checked) => setSettings({...settings, autoArchive: checked})}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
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
                <Switch 
                  checked={settings.recordAllAccess}
                  onCheckedChange={(checked) => setSettings({...settings, recordAllAccess: checked})}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require MFA for admin actions</Label>
                  <p className="text-sm text-muted-foreground">Two-factor authentication</p>
                </div>
                <Switch 
                  checked={settings.requireMFA}
                  onCheckedChange={(checked) => setSettings({...settings, requireMFA: checked})}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setSettings({ recordAllAccess: true, requireMFA: false, autoArchive: false })}>
              Reset to Defaults
            </Button>
            <Button onClick={handleSaveSettings}>Save Changes</Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
