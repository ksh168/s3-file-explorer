import { Card } from "@/components/ui/card";
import { S3File } from "@shared/schema";
import { FolderIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface FolderCardProps {
  folder: S3File;
  onClick: (folder: S3File) => void;
  itemCount?: number;
}

export function FolderCard({ folder, onClick, itemCount }: FolderCardProps) {
  const folderName = folder.key.split("/").filter(Boolean).pop() || folder.key;
  
  return (
    <Card 
      className={cn(
        "bg-white rounded-lg shadow-sm p-3 flex items-center space-x-3",
        "hover:shadow transition-shadow cursor-pointer",
        "transform hover:-translate-y-1 transition-transform duration-200"
      )}
      onClick={() => onClick(folder)}
    >
      <FolderIcon className="text-neutral-400 h-6 w-6" />
      <div className="overflow-hidden">
        <p className="text-neutral-700 truncate font-medium">{folderName}</p>
        {itemCount !== undefined && (
          <p className="text-xs text-neutral-500">{itemCount} items</p>
        )}
      </div>
    </Card>
  );
}
