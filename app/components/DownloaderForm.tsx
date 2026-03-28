"use client";

import { useState, FormEvent } from "react";

interface DownloaderFormProps {
  onImagesFound: (images: string[], username: string) => void;
  onLoading: (loading: boolean) => void;
  onError: (error: string | null) => void;
}

export default function DownloaderForm({
  onImagesFound,
  onLoading,
  onError,
}: DownloaderFormProps) {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isValidUrl = (input: string) => {
    return input.includes("threads.net") || input.includes("threads.com");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);

    if (!url.trim()) {
      onError("Please paste a Threads URL");
      return;
    }

    if (!isValidUrl(url)) {
      onError("Please enter a valid Threads URL (e.g. threads.net/@user/post/...)");
      return;
    }

    setIsLoading(true);
    onLoading(true);

    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        onError(data.error || "Failed to fetch images");
        return;
      }

      onImagesFound(data.images, data.username);
    } catch {
      onError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
      onLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto animate-fade-in">
      <form onSubmit={handleSubmit} className="relative">
        <div className="glass-strong rounded-2xl p-2 animate-pulse-glow">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-white/30"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste Threads URL here..."
                disabled={isLoading}
                className="w-full h-14 pl-12 pr-4 bg-white/5 rounded-xl text-white placeholder-white/30 
                         border border-white/10 focus:border-accent-purple/50 focus:outline-none 
                         focus:ring-2 focus:ring-accent-purple/20 transition-all duration-300
                         disabled:opacity-50 disabled:cursor-not-allowed text-base"
                id="threads-url-input"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="h-14 px-8 btn-gradient rounded-xl text-white font-semibold 
                       flex items-center justify-center gap-2 min-w-[140px]
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                       focus:outline-none focus:ring-2 focus:ring-accent-purple/40"
              id="download-button"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                      className="opacity-25"
                    />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      className="opacity-75"
                    />
                  </svg>
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Download</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <p className="text-center text-white/30 text-sm mt-4">
        Supports: threads.net or threads.com post URLs
      </p>
    </div>
  );
}
