"use client";

import { useState } from "react";
import DownloaderForm from "./components/DownloaderForm";
import ImageGrid from "./components/ImageGrid";

export default function Home() {
  const [images, setImages] = useState<string[]>([]);
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImagesFound = (foundImages: string[], user: string) => {
    setImages(foundImages);
    setUsername(user);
    setError(null);
  };

  return (
    <div className="flex flex-col flex-1 bg-background grid-bg">
      {/* Floating gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-accent-purple/10 rounded-full blur-[120px] animate-float" />
        <div
          className="absolute top-1/2 -left-40 w-80 h-80 bg-accent-blue/8 rounded-full blur-[100px] animate-float"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          className="absolute -bottom-20 right-1/3 w-72 h-72 bg-accent-pink/6 rounded-full blur-[100px] animate-float"
          style={{ animationDelay: "3s" }}
        />
      </div>

      {/* Main content */}
      <main className="relative z-10 flex flex-col flex-1 items-center px-4 sm:px-6">
        {/* Header / Hero */}
        <div className="flex flex-col items-center text-center pt-16 sm:pt-24 pb-10 sm:pb-14 max-w-2xl mx-auto">
          {/* Logo */}
          <div className="mb-6 animate-fade-in">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-accent-purple via-accent-blue to-accent-pink p-[2px]">
              <div className="w-full h-full rounded-2xl bg-background flex items-center justify-center">
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="url(#logo-gradient)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="sm:w-10 sm:h-10"
                >
                  <defs>
                    <linearGradient
                      id="logo-gradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="50%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </div>
            </div>
          </div>

          {/* Title */}
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-4 animate-fade-in"
            style={{ animationDelay: "0.1s" }}
          >
            <span className="gradient-text">ThreadSave</span>
          </h1>

          {/* Subtitle */}
          <p
            className="text-lg sm:text-xl text-white/50 max-w-md leading-relaxed animate-fade-in"
            style={{ animationDelay: "0.2s" }}
          >
            Download photos from Threads instantly.
            <br />
            <span className="text-white/30">
              Paste a link → Click download → Done.
            </span>
          </p>
        </div>

        {/* Download Form */}
        <DownloaderForm
          onImagesFound={handleImagesFound}
          onLoading={setIsLoading}
          onError={setError}
        />

        {/* Error Message */}
        {error && (
          <div className="mt-6 max-w-2xl mx-auto w-full animate-fade-in">
            <div className="glass rounded-xl px-5 py-4 border-error/20 border flex items-start gap-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                className="shrink-0 mt-0.5"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
              <p className="text-error text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="mt-12 max-w-5xl mx-auto w-full animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass rounded-2xl overflow-hidden">
                  <div className="aspect-square animate-shimmer bg-white/5" />
                  <div className="p-3">
                    <div className="h-3 w-20 bg-white/5 rounded animate-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Image Grid */}
        {!isLoading && images.length > 0 && (
          <ImageGrid images={images} username={username} />
        )}

        {/* Empty state hint */}
        {!isLoading && images.length === 0 && !error && (
          <div
            className="mt-16 sm:mt-24 flex flex-col items-center gap-4 animate-fade-in"
            style={{ animationDelay: "0.4s" }}
          >
            <div className="flex items-center gap-3 text-white/15">
              <div className="w-12 h-[1px] bg-white/10" />
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <div className="w-12 h-[1px] bg-white/10" />
            </div>
            <p className="text-white/20 text-sm">
              Your downloaded photos will appear here
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-8 mt-auto">
        <div className="flex flex-col items-center gap-2 text-white/20 text-xs">
          <p>
            Built with{" "}
            <span className="gradient-text font-medium">Next.js</span> &{" "}
            <span className="gradient-text font-medium">TailwindCSS</span>
          </p>
          <p>ThreadSave is not affiliated with Meta or Threads.</p>
        </div>
      </footer>
    </div>
  );
}
