import { useState, useEffect } from "react";
import { FileCard } from "@/components/ui/file-card";
import { FolderCard } from "@/components/ui/folder-card";
import { S3File } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircleIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

interface FileBrowserProps {
  bucketId: number;
  prefix?: string;
  view: "grid" | "list";
  searchQuery?: string;
}

export function FileBrowser({ bucketId, prefix = "", view, searchQuery }: FileBrowserProps) {
  const { toast } = useToast();
  const [folders, setFolders] = useState<S3File[]>([]);
  const [files, setFiles] = useState<S3File[]>([]);
  
  const queryKey = searchQuery
    ? [`/api/buckets/${bucketId}/search`, searchQuery]
    : [`/api/buckets/${bucketId}/files`, prefix];
  
  const { data, isLoading, error } = useQuery<S3File[]>({
    queryKey: queryKey,
  });
  
  useEffect(() => {
    if (data) {
      // Separate folders and files
      const folderItems: S3File[] = data.filter(item => item.isFolder);
      const fileItems: S3File[] = data.filter(item => !item.isFolder);
      
      setFolders(folderItems);
      setFiles(fileItems);
    }
  }, [data]);
  
  const handleDownload = async (file: S3File) => {
    try {
      const response = await fetch(
        `/api/buckets/${bucketId}/files/download?key=${encodeURIComponent(file.key)}`,
        { method: "GET" }
      );
      
      if (!response.ok) {
        throw new Error(`Failed to download: ${response.statusText}`);
      }
      
      // Create a blob from the response
      const blob = await response.blob();
      
      // Create a temporary link and trigger download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = file.key.split("/").pop() || file.key;
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Success",
        description: `Downloaded ${file.key.split("/").pop() || file.key}`,
        variant: "success",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to download file: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };
  
  const handleFolderClick = (folder: S3File) => {
    const folderKey = folder.key;
    window.location.href = `/bucket/${bucketId}/folder/${encodeURIComponent(folderKey)}`;
  };
  
  if (isLoading) {
    return (
      <div className="p-6">
        <h3 className="text-sm font-medium text-neutral-500 mb-3">Loading...</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertDescription>
            Error loading files: {error instanceof Error ? error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="flex-1 overflow-auto p-6 bg-neutral-100">
      {/* Folders Section */}
      {folders.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-medium text-neutral-500 mb-3">Folders</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {folders.map((folder) => (
              <FolderCard
                key={folder.key}
                folder={folder}
                onClick={handleFolderClick}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Files Section */}
      <div>
        <h3 className="text-sm font-medium text-neutral-500 mb-3">Files</h3>
        {files.length === 0 ? (
          <div className="text-center p-8 text-neutral-500">
            No files found in this location
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {files.map((file) => (
              <FileCard
                key={file.key}
                file={file}
                bucketId={bucketId}
                onDownload={handleDownload}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
