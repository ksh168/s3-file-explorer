import { useState } from "react";
import { BucketItem } from "@/components/ui/bucket-item";
import { Bucket } from "@shared/schema";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { AddBucketModal } from "@/components/modals/add-bucket-modal";
import { useLocation, useRoute } from "wouter";
import { SettingsIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [showAddBucketModal, setShowAddBucketModal] = useState(false);
  const [location, setLocation] = useLocation();
  
  // Extract bucket ID from route if present
  const [isBucketRoute, params] = useRoute("/bucket/:id");
  const [isFolderRoute, folderParams] = useRoute("/bucket/:id/folder/*");
  
  const activeBucketId = isBucketRoute || isFolderRoute 
    ? parseInt(params?.id || folderParams?.id || "0", 10) 
    : 0;
  
  const { data: buckets = [], isLoading } = useQuery<Bucket[]>({
    queryKey: ["/api/buckets"],
  });
  
  const setActiveBucketMutation = useMutation({
    mutationFn: async (bucketId: number) => {
      return await queryClient.fetchQuery({
        queryKey: [`/api/buckets/${bucketId}/activate`],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/buckets"] });
    },
  });
  
  const handleBucketSelect = (bucket: Bucket) => {
    setLocation(`/bucket/${bucket.id}`);
    if (!bucket.isActive) {
      setActiveBucketMutation.mutate(bucket.id);
    }
  };
  
  return (
    <>
      <aside className={cn(
        "w-64 bg-white h-full flex flex-col border-r border-neutral-200 shadow-sm", 
        className
      )}>
        <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-neutral-700">S3 File Manager</h1>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setShowAddBucketModal(true)}
            title="Add new bucket"
            className="text-primary hover:text-secondary focus:outline-none"
          >
            <span className="text-xl">+</span>
          </Button>
        </div>
        
        <div className="py-3 px-4 border-b border-neutral-200 bg-neutral-100">
          <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Connected Buckets</h2>
        </div>
        
        <div className="flex-grow overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-sm text-neutral-500">Loading buckets...</div>
          ) : buckets.length === 0 ? (
            <div className="p-4 text-sm text-neutral-500">
              No buckets connected yet. Add a bucket to get started.
            </div>
          ) : (
            buckets.map((bucket) => (
              <BucketItem 
                key={bucket.id}
                bucket={bucket}
                isActive={bucket.id === activeBucketId}
                onSelect={handleBucketSelect}
              />
            ))
          )}
        </div>
        
        <div className="p-4 border-t border-neutral-200">
          <Button 
            variant="ghost" 
            className="flex items-center text-neutral-600 hover:text-neutral-800 focus:outline-none w-full justify-start"
          >
            <SettingsIcon className="mr-2 h-5 w-5" />
            <span>Settings</span>
          </Button>
        </div>
      </aside>
      
      <AddBucketModal 
        isOpen={showAddBucketModal} 
        onOpenChange={setShowAddBucketModal} 
      />
    </>
  );
}
