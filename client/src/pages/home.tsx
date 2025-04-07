import { useEffect } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Bucket } from "@shared/schema";
import { useLocation } from "wouter";

export default function Home() {
  const [_, setLocation] = useLocation();
  
  const { data: buckets = [], isLoading } = useQuery<Bucket[]>({
    queryKey: ["/api/buckets"],
  });
  
  // If there's an active bucket, redirect to it
  useEffect(() => {
    const activeBucket = buckets.find(bucket => bucket.isActive);
    if (activeBucket) {
      setLocation(`/bucket/${activeBucket.id}`);
    }
  }, [buckets, setLocation]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 flex flex-col h-full bg-neutral-100 overflow-hidden">
        <div className="flex-1 overflow-auto p-8 flex items-center justify-center">
          <Card className="max-w-md">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <h1 className="text-2xl font-bold">Welcome to S3 File Manager</h1>
                <p className="text-gray-600">
                  {isLoading ? (
                    "Loading your buckets..."
                  ) : buckets.length === 0 ? (
                    "Get started by connecting to an S3 bucket using the sidebar."
                  ) : (
                    "Select a bucket from the sidebar to start managing your files."
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
