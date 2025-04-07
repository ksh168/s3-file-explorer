import { useState } from "react";
import { Bucket } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchIcon, GridIcon, ListIcon, CloudIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface HeaderProps {
  bucket?: Bucket;
  onViewChange: (view: "grid" | "list") => void;
  currentView: "grid" | "list";
  onSearch: (query: string) => void;
}

export function Header({ bucket, onViewChange, currentView, onSearch }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  
  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };
  
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };
  
  const providerDisplayNames: Record<string, string> = {
    aws: "AWS S3",
    digitalocean: "DigitalOcean Spaces",
    wasabi: "Wasabi",
    backblaze: "Backblaze B2",
    minio: "MinIO",
    other: "S3-Compatible",
  };
  
  // Get the provider name to display
  const providerName = bucket ? (providerDisplayNames[bucket.provider] || "S3-Compatible") : "";
  
  return (
    <header className="bg-white border-b border-neutral-200 py-3 px-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="font-semibold text-lg text-neutral-700">
            {bucket?.name || "Select a bucket"}
          </h2>
          {bucket && (
            <div className="text-xs bg-neutral-100 rounded px-2 py-1 text-neutral-600">
              <CloudIcon className="h-3 w-3 inline-block mr-1" />
              {providerName}
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Input
              type="text"
              placeholder="Search files..."
              className="pl-8 pr-4 py-1.5 w-64"
              value={searchQuery}
              onChange={handleSearchInput}
            />
            <SearchIcon className="text-neutral-400 absolute left-2 top-2.5 h-4 w-4" />
          </form>
          
          <div className="flex border border-neutral-300 rounded-md overflow-hidden">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-9 px-2 rounded-none",
                currentView === "grid" && "bg-neutral-100"
              )}
              onClick={() => onViewChange("grid")}
            >
              <GridIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-9 px-2 rounded-none",
                currentView === "list" && "bg-neutral-100"
              )}
              onClick={() => onViewChange("list")}
            >
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}