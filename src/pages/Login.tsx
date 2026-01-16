import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Lock, UserPlus, Fingerprint, ChevronRight, Sparkles, Link2, FileCheck, Scale, Users, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { UserRole } from "@/types";
import { loginSchema, signupSchema } from "@/lib/validation";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("UPLOADER");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signIn, signUp } = useAuth();

  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      toast({
        title: "Validation Error",
        description: result.error.errors[0].message,
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const { error } = await signIn(result.data.email, result.data.password);
    
    if (error) {
      toast({
        title: "Login Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Login Successful",
        description: "Welcome back to ChainGuard",
      });
      navigate("/dashboard");
    }
    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const result = signupSchema.safeParse({ email, password, name, role });
    if (!result.success) {
      toast({
        title: "Validation Error",
        description: result.error.errors[0].message,
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const { error } = await signUp(result.data.email, result.data.password, result.data.name, result.data.role);
    
    if (error) {
      toast({
        title: "Signup Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Account Created",
        description: "Your account has been created successfully",
      });
      navigate("/dashboard");
    }
    setIsLoading(false);
  };

  const roleDescriptions: Record<UserRole, { title: string; desc: string }> = {
    UPLOADER: { title: "Evidence Reporter", desc: "Police Officer / Field Investigator" },
    CUSTODIAN: { title: "Evidence Custodian", desc: "Evidence Storage Officer" },
    INVESTIGATOR: { title: "Case Supervisor", desc: "Senior Police Official" },
    FORENSIC: { title: "Forensic Analyst", desc: "Digital Forensics Expert" },
    PROSECUTOR: { title: "Prosecutor", desc: "Public Prosecutor / Legal Officer" },
    AUDITOR: { title: "External Auditor", desc: "Oversight Authority" },
    ADMIN: { title: "System Administrator", desc: "Technical Admin / IT Authority" },
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-background">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-radial from-primary/8 via-transparent to-transparent blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-radial from-accent/8 via-transparent to-transparent blur-3xl" />
        
        {/* Grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(hsl(var(--primary)) 1px, transparent 1px),
                              linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }}
        />

        {/* Floating blockchain nodes */}
        <div className="absolute top-20 left-[10%] w-3 h-3 rounded-full bg-primary/30 float animate-pulse" />
        <div className="absolute top-40 left-[25%] w-2 h-2 rounded-full bg-accent/40 float" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-32 left-[15%] w-4 h-4 rounded-full bg-success/20 float" style={{ animationDelay: '2s' }} />
        <div className="absolute top-60 right-[60%] w-2 h-2 rounded-full bg-primary/20 float" style={{ animationDelay: '0.5s' }} />
      </div>

      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-[55%] relative items-center justify-center p-12">
        <div className="relative z-10 max-w-xl animate-fade-in-up">
          {/* Logo and brand */}
          <div className="flex items-center gap-4 mb-10">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-primary flex items-center justify-center glow-primary shadow-2xl">
                <Shield className="h-10 w-10 text-primary-foreground" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-success flex items-center justify-center shadow-lg">
                <Link2 className="h-3 w-3 text-success-foreground" />
              </div>
            </div>
          </div>

          {/* Main headline */}
          <div className="space-y-6 mb-10">
            <h2 className="text-3xl font-bold text-foreground leading-tight">
              Immutable Evidence Management
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Secure, transparent, and tamper-proof chain of custody for digital evidence. 
              Every action is cryptographically verified and permanently recorded.
            </p>
          </div>

          {/* Three feature cards */}
          <div className="grid gap-4">
            <div className="flex items-center gap-4 p-4 rounded-xl glass hover-lift group cursor-default transition-all duration-300">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-all duration-300">
                <Fingerprint className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Biometric Security</h3>
                <p className="text-sm text-muted-foreground">Multi-factor authentication</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl glass hover-lift group cursor-default transition-all duration-300">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-success/10 group-hover:bg-success/20 transition-all duration-300">
                <Link2 className="h-6 w-6 text-success" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Blockchain Verified</h3>
                <p className="text-sm text-muted-foreground">Immutable audit trail</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl glass hover-lift group cursor-default transition-all duration-300">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-accent/10 group-hover:bg-accent/20 transition-all duration-300">
                <Lock className="h-6 w-6 text-accent" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">End-to-End Encryption</h3>
                <p className="text-sm text-muted-foreground">Military-grade protection</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - Auth forms */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-card/30">
        <div className="w-full max-w-md animate-scale-in">
          {/* Mobile logo */}
          <div className="flex flex-col items-center mb-8 lg:hidden">
            <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center glow-primary mb-4">
              <Shield className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold text-gradient-primary">ChainGuard</h1>
            <p className="text-xs text-muted-foreground tracking-widest uppercase mt-1">Blockchain Evidence Custody</p>
          </div>

          <Card className="glass-strong border-border/50 shadow-2xl">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl font-bold">
                {activeTab === "login" ? "Secure Access" : "Register Account"}
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {activeTab === "login" 
                  ? "Access the evidence management portal" 
                  : "Create your authorized account"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-muted/50">
                  <TabsTrigger 
                    value="login" 
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger 
                    value="signup"
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all"
                  >
                    Sign Up
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="animate-fade-in">
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-sm font-medium">Official Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="your.email@agency.gov.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-11 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-sm font-medium">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="h-11 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 bg-gradient-primary hover:opacity-90 glow-primary transition-all font-semibold text-base" 
                      disabled={isLoading}
                    >
                      <Lock className="mr-2 h-4 w-4" />
                      {isLoading ? "Authenticating..." : "Access Portal"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup" className="animate-fade-in">
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name" className="text-sm font-medium">Full Name</Label>
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="As per official records"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="h-11 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-sm font-medium">Official Email</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="your.email@agency.gov.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-11 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-sm font-medium">Password</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-11 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-role" className="text-sm font-medium">Assigned Role</Label>
                      <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
                        <SelectTrigger id="signup-role" className="h-11 bg-background/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="glass-strong bg-popover">
                          {Object.entries(roleDescriptions).map(([key, value]) => (
                            <SelectItem key={key} value={key} className="py-3">
                              <div className="flex flex-col">
                                <span className="font-medium">{value.title}</span>
                                <span className="text-xs text-muted-foreground">{value.desc}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 bg-gradient-primary hover:opacity-90 glow-primary transition-all font-semibold text-base" 
                      disabled={isLoading}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      {isLoading ? "Creating Account..." : "Register Account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Security badges */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-primary" />
                <span>Blockchain Secured</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
              <div className="flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-success" />
                <span>Immutable Records</span>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground/60 text-center">
              Section 65B (Indian Evidence Act) Compliant System
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
