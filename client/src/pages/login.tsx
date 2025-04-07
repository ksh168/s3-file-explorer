import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useSimpleToast } from "@/components/SimpleToast";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const { showToast } = useSimpleToast();
  const { login, signup } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username || !password) {
      showToast("Username and password are required", "error", "Error");
      return;
    }
    
    try {
      setLoading(true);
      
      if (isRegistering) {
        showToast("Registration has been disabled by the administrator", "error", "Registration Disabled");
      } else {
        try {
          await login(username, password);
          showToast("Login successful", "success", "Success");
        } catch (error) {
          console.log("Login error:", error);
          showToast("Incorrect username or password", "error", "Authentication Failed");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{/* isRegistering ? "Register" : */ "Login"}</CardTitle>
          <CardDescription>
            {/* isRegistering 
              ? "Create a new account to access S3 file explorer" 
              : */ "Login to access your S3 file explorer"}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">Username</label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Processing..." : /* isRegistering ? "Register" : */ "Login"}
            </Button>
            
            {/* Registration button commented out but preserved
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setIsRegistering(!isRegistering)}
              disabled={loading}
            >
              {isRegistering ? "Already have an account? Login" : "Don't have an account? Register"}
            </Button>
            */}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
} 