import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { S3File } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { DownloadIcon, CloseIcon, FileIcon } from "@/components/ui/icons";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import { PDFViewer } from "./pdf-viewer";
import { VideoPlayer } from "./video-player";

interface FilePreviewModalProps {
  file: S3File;
  bucketId: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onDownload: (file: S3File) => void;
}

export function FilePreviewModal({ 
  file, 
  bucketId, 
  isOpen, 
  onOpenChange, 
  onDownload 
}: FilePreviewModalProps) {
  const [loading, setLoading] = useState(true);

  const fileName = file.key.split("/").pop() || file.key;
  const fileType = file.type || "application/octet-stream";
  const isImage = fileType.startsWith("image/");
  const isVideo = fileType.startsWith("video/");
  const isPdf = fileType === "application/pdf";
  
  const fileUrl = `/api/buckets/${bucketId}/files/download?key=${encodeURIComponent(file.key)}`;
  
  const handleDownload = () => {
    onDownload(file);
  };
  
  const renderPreview = () => {
    if (isImage) {
      return (
        <img 
          src={fileUrl}
          alt={fileName}
          className="max-w-full max-h-[60vh] object-contain"
          onLoad={() => setLoading(false)}
          onError={() => setLoading(false)}
        />
      );
    } else if (isPdf) {
      return <PDFViewer fileUrl={fileUrl} onLoad={() => setLoading(false)} />;
    } else if (isVideo) {
      return <VideoPlayer fileUrl={fileUrl} onLoad={() => setLoading(false)} />;
    } else {
      return (
        <div className="bg-white p-6 rounded-lg shadow-sm max-w-lg mx-auto text-center">
          <FileIcon type="generic" size="xl" />
          <h4 className="mt-3 font-medium">File Preview</h4>
          <p className="text-sm text-neutral-500 mt-1">
            Preview not available for this file type
          </p>
          <Button 
            className="mt-4"
            onClick={handleDownload}
          >
            Download to View
          </Button>
        </div>
      );
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-lg font-semibold">{fileName}</DialogTitle>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDownload}
              title="Download"
            >
              <DownloadIcon className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              title="Close"
            >
              <CloseIcon className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-neutral-100 rounded-md">
          {loading && <div className="animate-pulse">Loading...</div>}
          {renderPreview()}
        </div>
        
        <Separator />
        
        <div className="px-6 py-3 bg-white">
          <div className="flex flex-wrap gap-4">
            <div>
              <span className="text-xs text-neutral-500">Type</span>
              <p className="text-sm font-medium">{fileType}</p>
            </div>
            {file.size && (
              <div>
                <span className="text-xs text-neutral-500">Size</span>
                <p className="text-sm font-medium">{formatFileSize(file.size)}</p>
              </div>
            )}
            {file.lastModified && (
              <div>
                <span className="text-xs text-neutral-500">Last Modified</span>
                <p className="text-sm font-medium">{format(file.lastModified, 'MMM d, yyyy')}</p>
              </div>
            )}
            <div>
              <span className="text-xs text-neutral-500">Path</span>
              <p className="text-sm font-medium">{file.key}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


