import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import BucketView from "@/pages/bucket-view";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/bucket/:id" component={BucketView} />
      <Route path="/bucket/:id/folder/*" component={BucketView} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
    </QueryClientProvider>
  );
}

export default App;
