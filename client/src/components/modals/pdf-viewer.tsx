import { useEffect } from "react";

interface PDFViewerProps {
  fileUrl: string;
  onLoad: () => void;
}

export function PDFViewer({ fileUrl, onLoad }: PDFViewerProps) {
  useEffect(() => {
    // Signal that PDF is loaded
    onLoad();
  }, [onLoad]);

  return (
    <div className="w-full h-[60vh]">
      <iframe 
        src={`${fileUrl}#toolbar=0`}
        className="w-full h-full"
        title="PDF Viewer"
      />
    </div>
  );
}