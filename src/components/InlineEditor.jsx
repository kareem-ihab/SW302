import { useEffect, useRef, useState } from 'react';

// Click the text to edit it. Enter or leaving the field saves, Escape cancels.
export default function InlineEditor({ value, label, onSave, className = '' }) {
  const [draft, setDraft] = useState(null); // null = not editing
  const inputRef = useRef(null);
  const buttonRef = useRef(null);
  const refocus = useRef(false);
  const editing = draft !== null;

  useEffect(() => {
    if (editing) inputRef.current.select();
    else if (refocus.current) {
      refocus.current = false;
      buttonRef.current.focus();
    }
  }, [editing]);

  const finish = (save) => {
    const text = draft?.trim();
    if (save && text && text !== value) onSave(text);
    setDraft(null);
  };

  if (!editing) {
    return (
      <button
        ref={buttonRef}
        type="button"
        className={`cursor-pointer text-left hover:underline ${className}`}
        aria-label={`${value} (rename ${label})`}
        onClick={() => setDraft(value)}
      >
        {value}
      </button>
    );
  }
  return (
    <input
      ref={inputRef}
      className="field"
      aria-label={label}
      value={draft}
      maxLength={60}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        refocus.current = true;
        finish(event.key === 'Enter');
      }}
    />
  );
}
