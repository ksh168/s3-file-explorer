import { useState, useEffect } from "react";
import { FileCard } from "@/components/ui/file-card";
import { FolderCard } from "@/components/ui/folder-card";
import { S3File } from "@shared/schema";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircleIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteFile, renameFile } from "@/lib/s3";
import { useLocation } from "wouter";

interface FileBrowserProps {
  bucketId: number;
  prefix?: string;
  view: "grid" | "list";
  searchQuery?: string;
}

export function FileBrowser({ bucketId, prefix = "", view, searchQuery }: FileBrowserProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [folders, setFolders] = useState<S3File[]>([]);
  const [files, setFiles] = useState<S3File[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  const queryKey = searchQuery
    ? [`/api/buckets/${bucketId}/search`, searchQuery]
    : [`/api/buckets/${bucketId}/files`, prefix]; // Ensure prefix is included here

  const { data, isLoading, error, refetch } = useQuery<S3File[]>({
    queryKey: queryKey,
    queryFn: async () => {
      if (searchQuery) {
        // Use search endpoint with maxResults parameter
        const res = await fetch(`/api/buckets/${bucketId}/search?query=${encodeURIComponent(searchQuery)}&maxResults=1000`);
        if (!res.ok) {
          throw new Error(`Failed to search files: ${res.statusText}`);
        }
        return await res.json();
      } else {
        // Use listing endpoint
        const res = await fetch(`/api/buckets/${bucketId}/files?prefix=${encodeURIComponent(prefix)}`);
        if (!res.ok) {
          throw new Error(`Failed to fetch files: ${res.statusText}`);
        }
        return await res.json();
      }
    },
  });

  useEffect(() => {
    if (data) {
      const folderItems: S3File[] = data.filter(item => item.isFolder);
      const fileItems: S3File[] = data.filter(item => !item.isFolder);

      setFolders(folderItems);
      setFiles(fileItems);
    }
  }, [data]);

  useEffect(() => {
    refetch(); // Refetch whenever prefix changes
  }, [prefix, refetch]);

  useEffect(() => {
    if (data && searchQuery) {
      if (data.length === 0) {
        setSearchMessage(`No files found matching "${searchQuery}"`);
      } else if (data.length === 1000) {
        setSearchMessage(`Found ${data.length}+ files matching "${searchQuery}" (showing first 1000)`);
      } else {
        setSearchMessage(`Found ${data.length} files matching "${searchQuery}"`);
      }
    } else {
      setSearchMessage(null);
    }
  }, [data, searchQuery]);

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
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to download file: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };
  
  const [, setLocation] = useLocation();
  
  const handleFolderClick = async (folder: S3File) => {
    const folderKey = folder.key.endsWith("/") ? folder.key.slice(0, -1) : folder.key; // Remove trailing slash before encoding
    try {
      setLocation(`/bucket/${bucketId}/folder/${encodeURIComponent(folderKey)}/`); // Add unencoded trailing slash
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to open folder: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  const handleDeleteFile = async (file: S3File) => {
    if (window.confirm(`Are you sure you want to delete "${file.key.split('/').pop() || file.key}"?`)) {
      try {
        setIsDeleting(true);
        await deleteFile(bucketId, file.key);
        
        // Invalidate query cache to refresh file list
        queryClient.invalidateQueries({ queryKey });
        
        toast({
          title: "Success",
          description: `Deleted ${file.key.split('/').pop() || file.key}`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to delete file: ${error instanceof Error ? error.message : "Unknown error"}`,
          variant: "destructive",
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleRenameFile = async (file: S3File, newName: string) => {
    try {
      setIsRenaming(true);
      
      // Extract the directory portion of the key
      const dirPath = file.key.substring(0, file.key.lastIndexOf('/') + 1);
      const newKey = dirPath + newName;
      
      await renameFile(bucketId, file.key, newKey);
      
      // Invalidate query cache to refresh file list
      queryClient.invalidateQueries({ queryKey });
      
      toast({
        title: "Success",
        description: `Renamed to ${newName}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to rename file: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsRenaming(false);
    }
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
      {/* Search Results Message */}
      {searchMessage && (
        <div className="mb-4 p-2 bg-white rounded border border-neutral-200">
          <p className="text-sm text-neutral-600">{searchMessage}</p>
        </div>
      )}
      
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
                onDelete={handleDeleteFile}
                onRename={handleRenameFile}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
