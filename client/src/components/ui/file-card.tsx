import { useState } from "react";
import { Card } from "@/components/ui/card";
import { S3File } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { cn } from "@/lib/utils";
import { FilePreviewModal } from "@/components/modals/file-preview-modal";
import { FileIcon, DownloadIcon, MoreVerticalIcon, EyeIcon } from "@/components/ui/icons";

interface FileCardProps {
  file: S3File;
  bucketId: number;
  onDownload: (file: S3File) => void;
}

export function FileCard({ file, bucketId, onDownload }: FileCardProps) {
  const [showPreview, setShowPreview] = useState(false);
  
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
              <button 
                className="text-neutral-400 hover:text-neutral-700"
                title="More options"
              >
                <MoreVerticalIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>
      
      {showPreview && (
        <FilePreviewModal 
          file={file}
          bucketId={bucketId}
          isOpen={showPreview}
          onOpenChange={setShowPreview}
          onDownload={onDownload}
        />
      )}
    </>
  );
}
