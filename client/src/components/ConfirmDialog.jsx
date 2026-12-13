import { TriangleAlert, CircleAlert } from "lucide-react";

import Modal from "./Modal.jsx";
import { Button } from "./Button.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";

/**
 * "Are you sure?" dialog.
 * - While isBusy is true the buttons are disabled and the dialog cannot be
 *   closed, so the action can't be triggered twice.
 * - "error" is shown inside the dialog. (A toast would be hidden behind an
 *   open modal, so the user would not see it.)
 */
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  busyLabel = "Deleting…",
  isBusy = false,
  error = "",
  onConfirm,
  onCancel,
}) {
  const handleClose = () => {
    if (!isBusy) onCancel();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isBusy}>
            {isBusy && <LoadingSpinner size="sm" className="text-white" />}
            {isBusy ? busyLabel : error ? "Try again" : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50">
          <TriangleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </Modal>
  );
}

export default ConfirmDialog;
