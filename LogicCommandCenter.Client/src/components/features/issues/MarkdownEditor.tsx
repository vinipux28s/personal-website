import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  BoldIcon, ItalicIcon, CodeIcon, LinkIcon,
  ListUnorderedIcon, ListOrderedIcon,
  QuoteIcon, TasklistIcon, TableIcon,
  TypographyIcon, ImageIcon, CrossReferenceIcon,
  DiffIcon
} from '@primer/octicons-react';
import { IssueMarkdown } from './IssueMarkdown';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  maxHeight?: string;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  autoResize?: boolean;
  showFooter?: boolean;
  showTabs?: boolean;
}

export function MarkdownEditor({ 
  value, 
  onChange, 
  placeholder = "Leave a comment", 
  minHeight = "200px",
  maxHeight = "500px",
  className = "",
  onKeyDown,
  autoResize = true,
  showFooter = true,
  showTabs = true,
}: MarkdownEditorProps) {
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea based on content
  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea || !autoResize) return;
    textarea.style.height = 'auto';
    const minH = parseInt(minHeight, 10) || 200;
    const maxH = parseInt(maxHeight, 10) || 500;
    const scrollH = textarea.scrollHeight;
    textarea.style.height = `${Math.min(Math.max(scrollH, minH), maxH)}px`;
    textarea.style.overflowY = scrollH > maxH ? 'auto' : 'hidden';
  }, [autoResize, minHeight, maxHeight]);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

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
  const handleQuote = () => insertMarkdown('> ');
  const handleTaskList = () => insertMarkdown('- [ ] ');
  const handleTable = () => insertMarkdown('\n| Column 1 | Column 2 | Column 3 |\n| -------- | -------- | -------- |\n| Cell     | Cell     | Cell     |\n');
  const handleCodeBlock = () => insertMarkdown('\n```\n', '\n```\n');
  const handleStrikethrough = () => insertMarkdown('~~', '~~');
  const handleImage = () => insertMarkdown('![alt text](', ')');
  const handleHorizontalRule = () => insertMarkdown('\n---\n');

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
      const taskMatch = currentLine.match(/^(\s*)- \[[ x]\]\s/);

      if (taskMatch) {
        e.preventDefault();
        const indent = taskMatch[1];
        insertMarkdown(`\n${indent}- [ ] `);
      } else if (unorderedMatch) {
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

    // Keyboard shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b': e.preventDefault(); handleBold(); break;
        case 'i': e.preventDefault(); handleItalic(); break;
        case 'e': e.preventDefault(); handleCode(); break;
        case 'k': e.preventDefault(); handleLink(); break;
      }
    }
  };

  return (
    <div className={`feedback-panel overflow-hidden rounded-2xl ${className}`}>
      <div className="feedback-toolbar flex items-center">
        <button
          type="button"
          onClick={() => setShowPreview(false)}
          className={`px-4 py-3 text-sm transition-colors border-b-2 ${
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
          className={`px-4 py-3 text-sm transition-colors border-b-2 ${
            showPreview 
              ? 'border-[var(--underlineNav-borderColor-active)] text-[var(--fgColor-default)]' 
              : 'border-transparent text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
          }`}
        >
          Preview
        </button>
      </div>
      {showTabs ? (
        <div className="feedback-toolbar flex items-center">
          <button
            type="button"
            onClick={() => setShowPreview(false)}
            className={`px-4 py-3 text-sm transition-colors border-b-2 ${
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
            className={`px-4 py-3 text-sm transition-colors border-b-2 ${
              showPreview 
                ? 'border-[var(--underlineNav-borderColor-active)] text-[var(--fgColor-default)]' 
                : 'border-transparent text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
            }`}
          >
            Preview
          </button>
        </div>
      ) : null}

      {!showPreview ? (
        <>
          {/* Formatting Toolbar */}
          <div className="feedback-toolbar flex items-center gap-0.5 p-2 flex-wrap">
            <ToolbarButton onClick={handleHeading1} title="Heading 1"><span className="font-bold text-xs">H1</span></ToolbarButton>
            <ToolbarButton onClick={handleHeading2} title="Heading 2"><span className="font-bold text-xs">H2</span></ToolbarButton>
            <ToolbarButton onClick={handleHeading3} title="Heading 3"><span className="font-bold text-xs">H3</span></ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton onClick={handleBold} title="Bold (Ctrl+B)"><BoldIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleItalic} title="Italic (Ctrl+I)"><ItalicIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleStrikethrough} title="Strikethrough"><DiffIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton onClick={handleCode} title="Inline code (Ctrl+E)"><CodeIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleCodeBlock} title="Code block"><TypographyIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleLink} title="Link (Ctrl+K)"><LinkIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleImage} title="Image"><ImageIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton onClick={handleUnorderedList} title="Unordered list"><ListUnorderedIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleOrderedList} title="Ordered list"><ListOrderedIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleTaskList} title="Task list"><TasklistIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton onClick={handleQuote} title="Blockquote"><QuoteIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleTable} title="Table"><TableIcon className="h-4 w-4" /></ToolbarButton>
            <ToolbarButton onClick={handleHorizontalRule} title="Horizontal rule"><CrossReferenceIcon className="h-4 w-4" /></ToolbarButton>
          </div>
          <textarea
            ref={textareaRef}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDownInternal}
            style={{ minHeight }}
            className="w-full bg-transparent px-4 py-4 text-sm text-[var(--fgColor-default)] placeholder-[var(--fgColor-muted)] focus:outline-none resize-y font-mono"
          />
        </>
      ) : (
        <IssueMarkdown
          content={value}
          className="p-5 max-w-none text-sm leading-relaxed"
          emptyState={<span className="text-[var(--fgColor-muted)] italic">Nothing to preview</span>}
        />
      )}
      <div className="feedback-toolbar flex items-center justify-between px-3 py-2">
         <span className="text-xs text-[var(--fgColor-muted)]">
           <kbd className="px-1 py-0.5 bg-[var(--bgColor-canvas-subtle)] border border-[var(--borderColor-default)] rounded text-[10px]">Ctrl</kbd>
           {' + '}
           <kbd className="px-1 py-0.5 bg-[var(--bgColor-canvas-subtle)] border border-[var(--borderColor-default)] rounded text-[10px]">B</kbd>
           {' Bold  '}
           <kbd className="px-1 py-0.5 bg-[var(--bgColor-canvas-subtle)] border border-[var(--borderColor-default)] rounded text-[10px]">Ctrl</kbd>
           {' + '}
           <kbd className="px-1 py-0.5 bg-[var(--bgColor-canvas-subtle)] border border-[var(--borderColor-default)] rounded text-[10px]">I</kbd>
           {' Italic'}
         </span>
         {showFooter && (
           <a href="https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--fgColor-muted)] hover:text-[var(--fgColor-accent)]">
              Markdown supported
           </a>
         )}
      </div>
    </div>
  );
}

/* Toolbar helper components */
function ToolbarButton({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="p-1.5 rounded hover:bg-[var(--bgColor-neutral-muted)] text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] transition-colors"
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-5 bg-[var(--borderColor-default)] mx-1" />;
}
