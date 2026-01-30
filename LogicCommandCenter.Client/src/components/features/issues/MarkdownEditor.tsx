import { useState, useRef } from 'react';
import { 
  BoldIcon, ItalicIcon, CodeIcon, LinkIcon,
  ListUnorderedIcon, ListOrderedIcon
} from '@primer/octicons-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

export function MarkdownEditor({ 
  value, 
  onChange, 
  placeholder = "Leave a comment", 
  minHeight = "200px",
  className = "",
  onKeyDown
}: MarkdownEditorProps) {
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    const beforeText = value.substring(0, start);
    const afterText = value.substring(end);

    const newText = beforeText + prefix + selectedText + suffix + afterText;
    onChange(newText);

    // Set cursor position after the inserted markdown
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + prefix.length + selectedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleBold = () => insertMarkdown('**', '**');
  const handleItalic = () => insertMarkdown('*', '*');
  const handleCode = () => insertMarkdown('`', '`');
  const handleLink = () => insertMarkdown('[', '](url)');
  const handleOrderedList = () => insertMarkdown('1. ');
  const handleUnorderedList = () => insertMarkdown('- ');
  const handleHeading1 = () => insertMarkdown('# ');
  const handleHeading2 = () => insertMarkdown('## ');
  const handleHeading3 = () => insertMarkdown('### ');

  const handleKeyDownInternal = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (onKeyDown) {
        onKeyDown(e);
        if (e.defaultPrevented) return;
    }

    if (e.key === 'Enter') {
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const val = textarea.value;
      const currentLineStart = val.lastIndexOf('\n', start - 1) + 1;
      const currentLine = val.substring(currentLineStart, start);

      // Check for list pattern
      const unorderedMatch = currentLine.match(/^(\s*)[-*+]\s/);
      const orderedMatch = currentLine.match(/^(\s*)(\d+)\.\s/);

      if (unorderedMatch) {
        e.preventDefault();
        const indent = unorderedMatch[1];
        insertMarkdown(`\n${indent}- `);
      } else if (orderedMatch) {
        e.preventDefault();
        const indent = orderedMatch[1];
        const num = parseInt(orderedMatch[2]);
        insertMarkdown(`\n${indent}${num + 1}. `);
      }
    }
  };

  return (
    <div className={`border border-[var(--borderColor-default)] rounded-lg overflow-hidden bg-[var(--bgColor-canvas-default)] ${className}`}>
      <div className="flex items-center border-b border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-subtle)]">
        <button
          type="button"
          onClick={() => setShowPreview(false)}
          className={`px-4 py-2 text-sm transition-colors border-b-2 ${
            !showPreview 
              ? 'border-[var(--underlineNav-borderColor-active)] text-[var(--fgColor-default)]' 
              : 'border-transparent text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
          }`}
        >
          Write
        </button>
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className={`px-4 py-2 text-sm transition-colors border-b-2 ${
            showPreview 
              ? 'border-[var(--underlineNav-borderColor-active)] text-[var(--fgColor-default)]' 
              : 'border-transparent text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
          }`}
        >
          Preview
        </button>
      </div>

      {!showPreview ? (
        <>
          {/* Formatting Toolbar */}
          <div className="flex items-center gap-0.5 p-2 border-b border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-default)] flex-wrap">
            <button type="button" onClick={handleBold} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Bold"><BoldIcon className="h-4 w-4" /></button>
            <button type="button" onClick={handleItalic} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Italic"><ItalicIcon className="h-4 w-4" /></button>
            <button type="button" onClick={handleCode} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Code"><CodeIcon className="h-4 w-4" /></button>
            <button type="button" onClick={handleLink} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Link"><LinkIcon className="h-4 w-4" /></button>
            <div className="w-px h-5 bg-[var(--borderColor-default)] mx-1" />
            <button type="button" onClick={handleHeading1} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors font-bold text-xs" title="Heading 1">H1</button>
            <button type="button" onClick={handleHeading2} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors font-bold text-xs" title="Heading 2">H2</button>
            <button type="button" onClick={handleHeading3} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors font-bold text-xs" title="Heading 3">H3</button>
            <button type="button" onClick={handleUnorderedList} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Unordered List"><ListUnorderedIcon className="h-4 w-4" /></button>
            <button type="button" onClick={handleOrderedList} className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors" title="Ordered List"><ListOrderedIcon className="h-4 w-4" /></button>
          </div>
          <textarea
            ref={textareaRef}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDownInternal}
            style={{ minHeight }}
            className="w-full bg-[var(--bgColor-canvas-default)] px-3 py-2 text-sm text-[var(--fgColor-default)] placeholder-[var(--fgColor-muted)] focus:outline-none resize-y font-mono"
          />
        </>
      ) : (
        <div className="p-4 prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-[var(--bgColor-canvas-subtle)] prose-pre:border prose-pre:border-[var(--borderColor-default)] prose-ul:list-disc prose-ol:list-decimal prose-ul:pl-4 prose-ol:pl-4" style={{ minHeight }}>
          {value ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
          ) : (
            <span className="text-[var(--fgColor-muted)] italic">Nothing to preview</span>
          )}
        </div>
      )}
      <div className="bg-[var(--bgColor-canvas-default)] px-2 py-1 border-t border-[var(--borderColor-default)] flex justify-end">
         <a href="https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--fgColor-muted)] hover:text-[var(--fgColor-accent)]">
            Markdown supported
         </a>
      </div>
    </div>
  );
}
