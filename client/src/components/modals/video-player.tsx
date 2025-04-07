import { useEffect } from "react";

interface VideoPlayerProps {
  fileUrl: string;
  onLoad: () => void;
}

export function VideoPlayer({ fileUrl, onLoad }: VideoPlayerProps) {
  useEffect(() => {
    onLoad();
  }, [onLoad]);

  return (
    <video 
      controls 
      className="max-w-full max-h-[60vh]"
      onLoadedData={onLoad}
    >
      <source src={fileUrl} />
      Your browser does not support the video tag.
    </video>
  );
}