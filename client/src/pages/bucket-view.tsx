import { useState, useEffect } from "react";
import { useRoute, useParams } from "wouter";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { FileBrowser } from "@/components/file-browser";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Bucket } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBreadcrumbItems } from "@/lib/file-utils";
import { createFolder, uploadFile } from "@/lib/s3";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

export default function BucketView() {
  const [isRootRoute, rootParams] = useRoute("/bucket/:id");
  const [isFolderRoute, folderParams] = useRoute("/bucket/:id/folder/:path*");
  
  // Get bucket ID from either route
  const bucketId = parseInt(
    (isFolderRoute ? folderParams?.id : rootParams?.id) || "0", 
    10
  );
  
  let currentPath = "";
  
  if (isFolderRoute && folderParams?.['path*']) {
    try {
      // The path from the URL is likely to be encoded
      let rawPath = folderParams['path*'];
      
      // Debug the path we're working with
      console.log("Raw folder path from URL:", rawPath);
      
      // Try decoding once for URL decoding
      let decodedPath = rawPath;
      try {
        if (decodedPath.includes('%')) {
          decodedPath = decodeURIComponent(decodedPath);
          console.log("Decoded folder path:", decodedPath);
        }
      } catch (decodeError) {
        console.error("Error decoding URL path:", decodeError);
        // Continue with the original path if there's an error
      }
      
      currentPath = decodedPath;
      
      // Ensure path ends with a slash for S3 folder convention
      if (!currentPath.endsWith("/")) {
        currentPath += "/";
      }
      
      console.log("Using folder path:", currentPath);
    } catch (error) {
      console.error("Error processing folder path:", error);
      // If all else fails, try the raw path
      currentPath = folderParams['path*'];
      if (!currentPath.endsWith("/")) {
        currentPath += "/";
      }
    }
  }
  
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  
  // Fetch current bucket
  const { data: bucket } = useQuery<Bucket>({
    queryKey: [`/api/buckets/${bucketId}`],
    enabled: bucketId > 0,
  });
  
  // Create breadcrumb items
  const breadcrumbItems = createBreadcrumbItems(currentPath, bucketId);
  
  // Form for creating a new folder
  const folderFormSchema = z.object({
    folderName: z.string().min(1, "Folder name is required"),
  });
  
  const folderForm = useForm<z.infer<typeof folderFormSchema>>({
    resolver: zodResolver(folderFormSchema),
    defaultValues: {
      folderName: "",
    },
  });
  
  // Create folder mutation
  const createFolderMutation = useMutation({
    mutationFn: async (folderName: string) => {
      const folderPath = currentPath + folderName;
      await createFolder(bucketId, folderPath);
    },
    onSuccess: () => {
      toast({
        title: "Folder created",
        description: "New folder has been created successfully",
        variant: "default",
      });
      queryClient.invalidateQueries({ 
        queryKey: [`/api/buckets/${bucketId}/files`, currentPath]
      });
      setShowNewFolderDialog(false);
      folderForm.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create folder: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    },
  });
  
  const onCreateFolder = (data: z.infer<typeof folderFormSchema>) => {
    createFolderMutation.mutate(data.folderName);
  };
  
  // File upload logic
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  
  const uploadFileMutation = useMutation({
    mutationFn: async (files: FileList) => {
      const promises = Array.from(files).map(file => 
        uploadFile(bucketId, file, currentPath)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Files uploaded",
        description: "Files have been uploaded successfully",
        variant: "default",
      });
      queryClient.invalidateQueries({ 
        queryKey: [`/api/buckets/${bucketId}/files`, currentPath]
      });
      setShowUploadDialog(false);
      setSelectedFiles(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to upload files: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    },
  });
  
  const handleFileUpload = () => {
    if (selectedFiles && selectedFiles.length > 0) {
      uploadFileMutation.mutate(selectedFiles);
    }
  };
  
  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };
  
  const handleRefresh = () => {
    // Invalidate and refetch the files query
    queryClient.invalidateQueries({ 
      queryKey: searchQuery 
        ? [`/api/buckets/${bucketId}/search`, searchQuery]
        : [`/api/buckets/${bucketId}/files`, currentPath]
    });
    
    toast({
      title: "Refreshed",
      description: "Files and folders have been refreshed",
      variant: "default",
    });
  };
  
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 flex flex-col h-full bg-neutral-100 overflow-hidden">
        <Header 
          bucket={bucket}
          onViewChange={setViewMode}
          currentView={viewMode}
          onSearch={handleSearch}
        />
        
        <Breadcrumb 
          items={breadcrumbItems}
          bucketId={bucketId}
          onUploadClick={() => setShowUploadDialog(true)}
          onNewFolderClick={() => setShowNewFolderDialog(true)}
          onRefreshClick={handleRefresh}
        />
        
        <FileBrowser 
          bucketId={bucketId}
          prefix={currentPath}
          view={viewMode}
          searchQuery={searchQuery}
        />
      </main>
      
      {/* New Folder Dialog */}
      <Dialog open={showNewFolderDialog} onOpenChange={setShowNewFolderDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
          </DialogHeader>
          
          <Form {...folderForm}>
            <form onSubmit={folderForm.handleSubmit(onCreateFolder)} className="space-y-4">
              <FormField
                control={folderForm.control}
                name="folderName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Folder Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="my-new-folder" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNewFolderDialog(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createFolderMutation.isPending}
                >
                  {createFolderMutation.isPending ? "Creating..." : "Create Folder"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Upload Files Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Files</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="fileUpload">Select Files</Label>
              <Input
                id="fileUpload"
                type="file"
                multiple
                className="mt-1"
                onChange={(e) => setSelectedFiles(e.target.files)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {selectedFiles ? `${selectedFiles.length} file(s) selected` : "No files selected"}
              </p>
            </div>
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowUploadDialog(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleFileUpload}
                disabled={!selectedFiles || selectedFiles.length === 0 || uploadFileMutation.isPending}
              >
                {uploadFileMutation.isPending ? "Uploading..." : "Upload"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
