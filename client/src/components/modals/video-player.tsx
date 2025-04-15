import { useEffect, useRef, useState } from "react";

interface VideoPlayerProps {
  fileUrl: string;
  onLoad: () => void;
}

export function VideoPlayer({ fileUrl, onLoad }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [seeking, setSeeking] = useState<boolean>(false);

  useEffect(() => {
    onLoad();
  }, [onLoad]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      onLoad();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seekTime = parseFloat(e.target.value);
    setCurrentTime(seekTime);
    if (videoRef.current) {
      videoRef.current.currentTime = seekTime;
    }
  };

  // Function to jump forward/backward by 10 seconds
  const jumpTime = (seconds: number) => {
    if (videoRef.current) {
      const newTime = Math.min(
        Math.max(0, videoRef.current.currentTime + seconds),
        videoRef.current.duration
      );
      videoRef.current.currentTime = newTime;
    }
  };

  return (
    <div className="flex flex-col w-full">
      <video 
        ref={videoRef}
        controls 
        className="max-w-full max-h-[60vh]"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
      >
        <source src={fileUrl} />
        Your browser does not support the video tag.
      </video>
      
      <div className="flex flex-col mt-2 px-2">
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <span>{formatTime(currentTime)}</span>
          <input 
            type="range" 
            min="0" 
            max={duration || 0} 
            value={currentTime} 
            step="0.1"
            className="flex-1"
            onChange={handleSeek}
            onMouseDown={() => setSeeking(true)}
            onMouseUp={() => setSeeking(false)}
          />
          <span>{formatTime(duration)}</span>
        </div>
        
        <div className="flex justify-center mt-2 gap-2">
          <button 
            className="px-3 py-1 bg-neutral-200 hover:bg-neutral-300 rounded text-sm"
            onClick={() => jumpTime(-10)}
          >
            -10s
          </button>
          <button 
            className="px-3 py-1 bg-neutral-200 hover:bg-neutral-300 rounded text-sm"
            onClick={() => jumpTime(10)}
          >
            +10s
          </button>
        </div>
      </div>
    </div>
  );
}