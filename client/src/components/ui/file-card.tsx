import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { S3File } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { cn } from "@/lib/utils";
import { FilePreviewModal } from "@/components/modals/file-preview-modal";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { 
  FileIcon, 
  DownloadIcon, 
  MoreVerticalIcon, 
  EyeIcon,
  TrashIcon,
  EditIcon
} from "@/components/ui/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";

interface FileCardProps {
  file: S3File;
  bucketId: number;
  onDownload: (file: S3File) => void;
  onDelete?: (file: S3File) => Promise<void>;
  onRename?: (file: S3File, newName: string) => Promise<void>;
}

export function FileCard({ file, bucketId, onDownload, onDelete, onRename }: FileCardProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const isImage = file.type?.startsWith("image/");
  const isVideo = file.type?.startsWith("video/");
  const isPdf = file.type === "application/pdf";
  
  const fileName = file.key.split("/").pop() || file.key;
  
  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDownload(file);
  };
  
  const handlePreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPreview(true);
  };
  
  const handleDelete = async () => {
    if (!onDelete) return;
    
    try {
      await onDelete(file);
      toast({
        title: "Success",
        description: "File deleted successfully",
        variant: "default"
      });
    } catch (error) {
      console.error("Error deleting file:", error);
      toast({
        title: "Error",
        description: "Failed to delete file",
        variant: "destructive"
      });
    } finally {
      setShowDeleteDialog(false);
    }
  };
  
  const handleRename = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onRename || !newFileName.trim()) return;
    
    try {
      // Preserve the file extension by extracting it and appending it to the new name
      const originalExt = fileName.includes('.') ? fileName.substring(fileName.lastIndexOf('.')) : '';
      const newNameWithExt = newFileName.trim() + originalExt;
      
      await onRename(file, newNameWithExt);
      toast({
        title: "Success",
        description: "File renamed successfully",
        variant: "default"
      });
      setIsRenaming(false);
    } catch (error) {
      console.error("Error renaming file:", error);
      toast({
        title: "Error",
        description: "Failed to rename file",
        variant: "destructive"
      });
    }
  };
  
  useEffect(() => {
    if (isRenaming && inputRef.current) {
      const fileNameWithoutExt = fileName.includes('.') 
        ? fileName.substring(0, fileName.lastIndexOf('.'))
        : fileName;
      setNewFileName(fileNameWithoutExt);
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isRenaming, fileName]);
  
  const renderThumbnail = () => {
    if (isImage) {
      return (
        <div className="h-32 bg-neutral-200 overflow-hidden">
          <img 
            src={`/api/buckets/${bucketId}/files/thumbnail?key=${encodeURIComponent(file.key)}`}
            alt={fileName}
            className="w-full h-full object-cover"
            onError={(e) => (e.currentTarget.src = "")}
          />
        </div>
      );
    } else if (isVideo) {
      return (
        <div className="h-32 bg-neutral-200 overflow-hidden relative">
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
            <span className="text-white text-4xl">
              <FileIcon type="video" />
            </span>
          </div>
        </div>
      );
    } else if (isPdf) {
      return (
        <div className="h-32 bg-neutral-200 flex items-center justify-center">
          <FileIcon type="pdf" size="xl" />
        </div>
      );
    } else {
      return (
        <div className="h-32 bg-neutral-200 flex items-center justify-center">
          <FileIcon type="generic" size="xl" />
        </div>
      );
    }
  };

  return (
    <>
      <Card 
        className="rounded-lg shadow-sm overflow-hidden hover:shadow transition-shadow cursor-pointer transform hover:-translate-y-1 transition-transform duration-200" 
        onClick={() => setShowPreview(true)}
      >
        {renderThumbnail()}
        <div className="p-3">
          <p className="text-neutral-700 text-sm font-medium truncate">{fileName}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-neutral-500">{file.size ? formatFileSize(file.size) : ""}</span>
            <div className="flex space-x-1">
              <button 
                className="text-neutral-400 hover:text-primary" 
                onClick={handlePreview}
                title="Preview"
              >
                <EyeIcon className="h-4 w-4" />
              </button>
              <button 
                className="text-neutral-400 hover:text-primary" 
                onClick={handleDownload}
                title="Download"
              >
                <DownloadIcon className="h-4 w-4" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="text-neutral-400 hover:text-neutral-700"
                    title="More options"
                  >
                    <MoreVerticalIcon className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {onRename && (
                    <DropdownMenuItem onClick={(e) => {
                      e.stopPropagation();
                      const fileNameWithoutExt = fileName.includes('.') 
                        ? fileName.substring(0, fileName.lastIndexOf('.'))
                        : fileName;
                      setNewFileName(fileNameWithoutExt);
                      setIsRenaming(true);
                    }}>
                      <EditIcon className="h-4 w-4 mr-2" />
                      <span>Rename</span>
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem onClick={(e) => {
                      e.stopPropagation();
                      setShowDeleteDialog(true);
                    }}>
                      <TrashIcon className="h-4 w-4 mr-2" />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </Card>
      
      {/* Preview Modal */}
      {showPreview && (
        <FilePreviewModal 
          file={file}
          bucketId={bucketId}
          isOpen={showPreview}
          onOpenChange={setShowPreview}
          onDownload={onDownload}
        />
      )}
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the file "{fileName}".
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Rename Dialog */}
      <AlertDialog open={isRenaming} onOpenChange={setIsRenaming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rename File</AlertDialogTitle>
            <AlertDialogDescription>
              Enter a new name for the file.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form onSubmit={handleRename}>
            <div className="py-4">
              <Input
                ref={inputRef}
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                className="w-full"
                onClick={(e) => e.stopPropagation()}
              />
              {fileName.includes('.') && (
                <span className="text-sm text-neutral-500 mt-1 inline-block">
                  .{fileName.split('.').pop()}
                </span>
              )}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={(e) => e.stopPropagation()}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                Rename
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
