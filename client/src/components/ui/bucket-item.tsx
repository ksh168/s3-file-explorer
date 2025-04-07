import { Bucket } from "@shared/schema";
import { Link } from "wouter";
import { MoreVerticalIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface BucketItemProps {
  bucket: Bucket;
  isActive: boolean;
  onSelect: (bucket: Bucket) => void;
}

export function BucketItem({ bucket, isActive, onSelect }: BucketItemProps) {
  const providerDisplayNames: Record<string, string> = {
    aws: "AWS S3",
    digitalocean: "DigitalOcean Spaces",
    backblaze: "Backblaze B2",
    minio: "MinIO",
    other: "S3-Compatible",
  };
  
  const providerName = providerDisplayNames[bucket.provider] || "S3-Compatible";

  return (
    <div 
      className={cn(
        "border-l-4 py-3 px-4 cursor-pointer",
        isActive 
          ? "border-primary bg-blue-50" 
          : "border-transparent hover:bg-neutral-100"
      )}
      onClick={() => onSelect(bucket)}
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className={cn(
            "font-medium",
            isActive ? "text-primary" : "text-neutral-700"
          )}>{bucket.name}</h3>
          <p className="text-xs text-neutral-500">{providerName} • {bucket.region}</p>
        </div>
        <div className="flex space-x-1">
          <button className="text-neutral-400 hover:text-neutral-700">
            <MoreVerticalIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
