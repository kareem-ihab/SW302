import { useEffect } from 'react';

export default function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div
      role="alert"
      className="fixed right-4 bottom-4 z-30 flex max-w-sm items-center gap-3 rounded-md bg-red-800 p-3 text-sm text-white shadow-lg"
    >
      <span>{message}</span>
      <button
        type="button"
        className="cursor-pointer rounded border border-white px-2"
        aria-label="Dismiss message"
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}
