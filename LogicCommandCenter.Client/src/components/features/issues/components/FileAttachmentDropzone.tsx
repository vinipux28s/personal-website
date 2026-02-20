/**
 * FileAttachmentDropzone - GitHub-style drag & drop file attachment area
 * Supports drag/drop and click-to-upload with visual feedback
 * Styled to match GitHub's "Attach files by dragging & dropping" UI
 */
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

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, [disabled]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      processFiles(files);
    }
  }, []);

  const processFiles = (files: File[]) => {
    const validFiles = files.filter(f => f.size <= maxSizeMB * 1024 * 1024);
    if (validFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...validFiles.map(f => ({ name: f.name, size: f.size }))]);
      onFilesSelected?.(validFiles);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (compact) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'none', border: 'none', color: 'var(--fgColor-muted)',
            cursor: disabled ? 'not-allowed' : 'pointer', padding: '4px 8px',
            fontSize: '12px', borderRadius: '4px',
          }}
          onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
        >
          <PaperclipIcon size={16} />
          Attach files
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
        style={{ display: 'none' }}
      />

      {/* Dropzone */}
      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${isDragging ? 'var(--borderColor-accent-emphasis)' : 'var(--borderColor-default)'}`,
          borderRadius: '6px',
          padding: '16px',
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: isDragging ? 'rgba(56, 139, 253, 0.1)' : 'transparent',
          transition: 'all 0.15s ease',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {isDragging ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <UploadIcon size={24} fill="var(--fgColor-accent)" />
            <span style={{ fontSize: '14px', color: 'var(--fgColor-accent)', fontWeight: 500 }}>
              Drop files to attach
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <span style={{ fontSize: '13px', color: 'var(--fgColor-muted)' }}>
              Attach files by dragging & dropping, selecting or pasting them.
            </span>
          </div>
        )}
      </div>

      {/* Uploaded files list */}
      {uploadedFiles.length > 0 && (
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {uploadedFiles.map((file, index) => (
            <div
              key={index}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '4px 8px', backgroundColor: 'var(--bgColor-canvas-subtle)',
                borderRadius: '4px', fontSize: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--fgColor-default)' }}>
                <PaperclipIcon size={14} />
                <span>{file.name}</span>
                <span style={{ color: 'var(--fgColor-muted)' }}>({formatSize(file.size)})</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                style={{
                  background: 'none', border: 'none', color: 'var(--fgColor-muted)',
                  cursor: 'pointer', fontSize: '14px', padding: '2px',
                }}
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
