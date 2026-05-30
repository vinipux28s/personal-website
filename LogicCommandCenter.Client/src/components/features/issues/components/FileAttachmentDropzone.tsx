import { useState, useRef, useCallback } from 'react';
import { PaperclipIcon, UploadIcon } from '@primer/octicons-react';

interface FileAttachmentDropzoneProps {
  onFilesSelected?: (files: File[]) => void;
  accept?: string;
  maxSizeMB?: number;
  compact?: boolean;
  disabled?: boolean;
}

export function FileAttachmentDropzone({
  onFilesSelected,
  accept = 'image/*,.gif,.md,.txt,.pdf',
  maxSizeMB = 10,
  compact = false,
  disabled = false,
}: FileAttachmentDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; size: number }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const processFiles = (files: File[]) => {
    const validFiles = files.filter(file => file.size <= maxSizeMB * 1024 * 1024);
    if (validFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...validFiles.map(file => ({ name: file.name, size: file.size }))]);
      onFilesSelected?.(validFiles);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    processFiles(Array.from(e.dataTransfer.files));
  }, [disabled]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  }, []);

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/60 transition-colors hover:border-[#0070f3]/30 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="inline-flex items-center gap-1.5">
            <PaperclipIcon size={16} />
            Attach files
          </span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`rounded-[24px] border-2 border-dashed p-5 text-center transition-all ${
          disabled
            ? 'cursor-not-allowed opacity-50'
            : isDragging
              ? 'border-[#66c7ff] bg-[#0070f3]/10'
              : 'border-white/10 bg-white/[0.03] hover:border-[#0070f3]/25 hover:bg-white/[0.05]'
        }`}
      >
        {isDragging ? (
          <div className="flex flex-col items-center gap-2">
            <UploadIcon size={24} fill="var(--fgColor-accent)" />
            <span className="text-sm font-medium text-[#66c7ff]">Drop files to attach</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-white/50">
              Attach files by dragging and dropping, selecting, or pasting them.
            </span>
          </div>
        )}
      </div>

      {uploadedFiles.length > 0 && (
        <div className="mt-2 flex flex-col gap-2">
          {uploadedFiles.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 text-white/80">
                <PaperclipIcon size={14} />
                <span>{file.name}</span>
                <span className="text-white/45">({formatSize(file.size)})</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                className="rounded-full p-1 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
