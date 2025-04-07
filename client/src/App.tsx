import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import BucketView from "@/pages/bucket-view";
import Login from "@/pages/login";
import ChangePassword from "@/pages/change-password";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { SimpleToastProvider } from "@/components/SimpleToast";

// Protected route component that redirects to login if not authenticated
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Redirect to login if not authenticated and not loading
    if (!isAuthenticated && !isLoading) {
      setLocation("/login");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  // If loading or not authenticated, don't render the component
  if (isLoading || !isAuthenticated) {
    return <div className="flex h-screen w-full items-center justify-center">Loading...</div>;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        {() => <ProtectedRoute component={Home} />}
      </Route>
      <Route path="/bucket/:id">
        {() => <ProtectedRoute component={BucketView} />}
      </Route>
      <Route path="/bucket/:id/folder/*">
        {() => <ProtectedRoute component={BucketView} />}
      </Route>
      <Route path="/change-password">
        {() => <ProtectedRoute component={ChangePassword} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SimpleToastProvider>
        <AuthProvider>
          <Router />
        </AuthProvider>
      </SimpleToastProvider>
    </QueryClientProvider>
  );
}

export default App;
