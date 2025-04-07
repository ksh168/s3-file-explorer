import { useState } from "react";
import { Bucket } from "@shared/schema";
import { Link } from "wouter";
import { MoreVerticalIcon, SettingsIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { EditBucketModal } from "@/components/modals/edit-bucket-modal";

interface BucketItemProps {
  bucket: Bucket;
  isActive: boolean;
  onSelect: (bucket: Bucket) => void;
}

export function BucketItem({ bucket, isActive, onSelect }: BucketItemProps) {
  const [open, setOpen] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { toast } = useToast();
  
  const providerDisplayNames: Record<string, string> = {
    aws: "AWS S3",
    digitalocean: "DigitalOcean Spaces",
    wasabi: "Wasabi",
    backblaze: "Backblaze B2",
    minio: "MinIO",
    other: "S3-Compatible",
  };
  
  const providerName = providerDisplayNames[bucket.provider] || "S3-Compatible";
  
  const deleteBucketMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/buckets/${bucket.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/buckets"] });
      toast({
        title: "Bucket deleted",
        description: `Bucket "${bucket.name}" was deleted successfully.`
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting bucket",
        description: `Failed to delete bucket: ${error.message}`,
        variant: "destructive"
      });
    }
  });
  
  const handleClick = (e: React.MouseEvent) => {
    // Only call onSelect if we're not clicking the dropdown menu
    if (!(e.target as HTMLElement).closest('.bucket-dropdown-menu')) {
      onSelect(bucket);
    }
  };
  
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete the bucket "${bucket.name}"?`)) {
      deleteBucketMutation.mutate();
    }
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowEditModal(true);
  };

  return (
    <>
      <div 
        className={cn(
          "border-l-4 py-3 px-4 cursor-pointer",
          isActive 
            ? "border-primary bg-blue-50" 
            : "border-transparent hover:bg-neutral-100"
        )}
        onClick={handleClick}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className={cn(
              "font-medium",
              isActive ? "text-primary" : "text-neutral-700"
            )}>{bucket.name}</h3>
            <p className="text-xs text-neutral-500">{providerName} • {bucket.region || 'us-east-1'}</p>
          </div>
          <div className="flex space-x-1 bucket-dropdown-menu">
            <DropdownMenu open={open} onOpenChange={setOpen}>
              <DropdownMenuTrigger asChild>
                <button 
                  className="text-neutral-400 hover:text-neutral-700"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVerticalIcon className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  className="cursor-pointer"
                  onClick={handleEdit}
                >
                  Edit Bucket
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="cursor-pointer text-red-600"
                  onClick={handleDelete}
                >
                  Delete Bucket
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
      
      <EditBucketModal 
        isOpen={showEditModal}
        onOpenChange={setShowEditModal}
        bucket={bucket}
      />
    </>
  );
}
