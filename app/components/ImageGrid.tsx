"use client";

import { useState, useEffect } from "react";
import JSZip from "jszip";

interface ImageGridProps {
  images: string[];
  username: string;
}

export default function ImageGrid({ images, username }: ImageGridProps) {
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<string | null>(null);
  const [downloadedIndexes, setDownloadedIndexes] = useState<Set<number>>(
    new Set()
  );
  
  const [selectedIndexes, setSelectedIndexes] = useState<Set<number>>(new Set());
  
  // Select all images by default when loaded
  useEffect(() => {
    setSelectedIndexes(new Set(images.map((_, i) => i)));
  }, [images]);

  const toggleSelection = (index: number) => {
    setSelectedIndexes((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIndexes.size === images.length) {
      setSelectedIndexes(new Set());
    } else {
      setSelectedIndexes(new Set(images.map((_, i) => i)));
    }
  };

  const downloadImage = async (imageUrl: string, index: number) => {
    try {
      const proxyUrl = `/api/download?url=${encodeURIComponent(imageUrl)}`;
      const response = await fetch(proxyUrl);

      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `threadsave_${username}_${index + 1}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(blobUrl);

      setDownloadedIndexes((prev) => new Set(prev).add(index));
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  const downloadSelected = async () => {
    if (selectedIndexes.size === 0) return;
    setDownloadingAll(true);
    
    const indexesToDownload = Array.from(selectedIndexes).sort((a, b) => a - b);

    // If only 1 photo selected, just download it directly
    if (indexesToDownload.length === 1) {
      setDownloadProgress("Downloading...");
      await downloadImage(images[indexesToDownload[0]], indexesToDownload[0]);
      setDownloadProgress(null);
      setDownloadingAll(false);
      return;
    }

    // Zip multiple photos
    try {
      const zip = new JSZip();
      
      for (let i = 0; i < indexesToDownload.length; i++) {
        const index = indexesToDownload[i];
        const imageUrl = images[index];
        setDownloadProgress(`Fetching ${i + 1} of ${indexesToDownload.length}...`);
        
        const proxyUrl = `/api/download?url=${encodeURIComponent(imageUrl)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error("Failed to fetch image");
        
        const blob = await response.blob();
        zip.file(`threadsave_${username}_${index + 1}.jpg`, blob);
        
        // Mark as downloaded individually so the checkmarks show up
        setDownloadedIndexes((prev) => new Set(prev).add(index));
      }
      
      setDownloadProgress("Packaging ZIP...");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const zipUrl = URL.createObjectURL(zipBlob);
      
      const link = document.createElement("a");
      link.href = zipUrl;
      link.download = `threadsave_${username}_photos.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(zipUrl);
      
    } catch (err) {
      console.error("ZIP download failed:", err);
    } finally {
      setDownloadProgress(null);
      setDownloadingAll(false);
    }
  };

  if (images.length === 0) return null;

  return (
    <div className="w-full max-w-5xl mx-auto mt-12 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-purple to-accent-blue flex items-center justify-center shadow-lg shadow-accent-purple/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Found {images.length} photo{images.length !== 1 ? "s" : ""}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-sm text-white/40">@{username}</p>
              <span className="text-white/20">•</span>
              <button
                onClick={toggleAll}
                className="text-sm text-accent-purple hover:text-accent-blue transition-colors duration-200"
              >
                {selectedIndexes.size === images.length ? "Deselect All" : "Select All"}
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={downloadSelected}
          disabled={downloadingAll || selectedIndexes.size === 0}
          className="btn-gradient rounded-xl px-6 py-3 text-white font-medium flex items-center gap-2
                   disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-xl shadow-accent-purple/20 transition-all
                   active:scale-[0.98]"
        >
          {downloadingAll ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" className="opacity-75" />
              </svg>
              {downloadProgress || `Downloading (${selectedIndexes.size})...`}
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {selectedIndexes.size > 1 ? `ZIP Download (${selectedIndexes.size})` : `Download Selected (1)`}
            </>
          )}
        </button>
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
        {images.map((img, index) => {
          const isSelected = selectedIndexes.has(index);
          const isDownloaded = downloadedIndexes.has(index);
          
          return (
            <div
              key={index}
              className={`image-card glass rounded-2xl overflow-hidden group relative transition-all duration-300
                ${isSelected ? 'ring-2 ring-accent-purple shadow-lg shadow-accent-purple/10' : 'hover:ring-1 ring-white/10'}`}
            >
              {/* Image Container */}
              <div 
                className="aspect-square relative overflow-hidden bg-white/5 cursor-pointer"
                onClick={() => toggleSelection(index)}
              >
                <img
                  src={`/api/download?url=${encodeURIComponent(img)}`}
                  alt={`Photo ${index + 1} from @${username}`}
                  className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105
                    ${isSelected ? 'opacity-100 scale-[1.02]' : 'opacity-80 group-hover:opacity-100'}`}
                  loading="lazy"
                />

                {/* Selection Checkbox in top left */}
                <div className="absolute top-4 left-4 z-10 transition-transform hover:scale-110 active:scale-90">
                  <div className={`w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center transition-all duration-200
                    ${isSelected 
                      ? 'bg-accent-purple border-accent-purple shadow-lg shadow-accent-purple/30' 
                      : 'bg-black/30 border-white/60 group-hover:border-white/90 backdrop-blur-md'}`}
                  >
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Overlay on hover or when selected */}
                <div
                  className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent 
                              transition-opacity duration-300 flex items-end justify-between p-4 pointer-events-none
                              ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                >
                  <span className="text-white/90 text-sm font-medium drop-shadow-md">
                    Photo {index + 1}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      downloadImage(img, index);
                    }}
                    className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center
                             hover:bg-white/30 transition-all duration-200 hover:scale-110 shadow-lg pointer-events-auto"
                    title="Quick save this photo"
                  >
                    {isDownloaded ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom Info Bar */}
              <div 
                className="px-4 py-3 flex items-center justify-between cursor-pointer active:bg-white/5"
                onClick={() => toggleSelection(index)}
              >
                <span className={`text-xs font-medium transition-colors ${isDownloaded ? 'text-green-400' : (isSelected ? 'text-white' : 'text-white/50')}`}>
                  {isDownloaded ? "✓ Saved" : (isSelected ? "Selected" : "Not Selected")}
                </span>
                <span className="text-xs text-white/30 group-hover:text-accent-purple/70 transition-colors duration-200">
                  {isSelected ? 'Tap to remove' : 'Tap to select'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
