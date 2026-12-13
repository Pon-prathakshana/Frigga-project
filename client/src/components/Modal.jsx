import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Accessible modal built on the browser's native <dialog> element.
 * showModal() gives us, for free: focus kept inside the dialog,
 * closing with the Escape key, and focus returned to the page afterwards.
 *
 * React state ("open") decides whether the modal is shown. If the browser
 * closes the dialog by itself (it can, e.g. after Escape is pressed twice),
 * the "close" event tells React, so the two never get out of sync.
 */
function Modal({ open, onClose, title, children, footer, size = "lg" }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  // Open or close the native dialog when the "open" prop changes
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape key: let the parent decide (it may block closing while busy)
  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  // The browser closed the dialog: make sure React knows
  const handleClose = () => {
    if (open) onClose();
  };

  // Clicking the dark backdrop (outside the panel) closes the modal
  const handleClick = (event) => {
    if (event.target === dialogRef.current) onClose();
  };

  const widthClass = size === "sm" ? "max-w-md" : "max-w-3xl";

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%-2rem)] ${widthClass} rounded-xl bg-white p-0 text-slate-800 shadow-xl`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
            <h2 id={titleId} className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

export default Modal;
