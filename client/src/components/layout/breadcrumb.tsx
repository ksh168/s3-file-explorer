import { HomeIcon, ChevronRightIcon, UploadIcon, FolderPlusIcon, RefreshCwIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

interface BreadcrumbItem {
  label: string;
  path: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  bucketId: number;
  onUploadClick: () => void;
  onNewFolderClick: () => void;
  onRefreshClick?: () => void;
}

export function Breadcrumb({ items, bucketId, onUploadClick, onNewFolderClick, onRefreshClick }: BreadcrumbProps) {
  const [, setLocation] = useLocation();
  
  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation(`/bucket/${bucketId}`);
  };
  
  const handleItemClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setLocation(path);
  };
  
  return (
    <div className="bg-white border-b border-neutral-200 px-6 py-2 flex items-center justify-between">
      <div className="flex items-center space-x-1 text-sm">
        <a 
          href={`/bucket/${bucketId}`} 
          className="text-primary hover:underline inline-flex items-center cursor-pointer"
          onClick={handleHomeClick}
        >
          <HomeIcon className="h-3 w-3 mr-1" />
          Home
        </a>
        
        {items.map((item, index) => (
          <span key={item.path} className="flex items-center">
            <ChevronRightIcon className="h-3 w-3 text-neutral-400 mx-1" />
            {index === items.length - 1 ? (
              <span className="text-neutral-600">{item.label}</span>
            ) : (
              <a 
                href={item.path} 
                className="text-primary hover:underline cursor-pointer"
                onClick={(e) => handleItemClick(e, item.path)}
              >
                {item.label}
              </a>
            )}
          </span>
        ))}
      </div>
      
      <div className="flex items-center space-x-2">
        {onRefreshClick && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefreshClick}
            className="flex items-center"
            title="Refresh"
          >
            <RefreshCwIcon className="h-4 w-4" />
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={onUploadClick}
          className="flex items-center"
        >
          <UploadIcon className="h-4 w-4 mr-1" />
          Upload
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onNewFolderClick}
          className="flex items-center"
        >
          <FolderPlusIcon className="h-4 w-4 mr-1" />
          New Folder
        </Button>
      </div>
    </div>
  );
}
