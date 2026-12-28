'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { ConfirmDialog, Field, FieldError, Textarea } from '@adsapp/ui';
import { type ReactNode, useState } from 'react';

/** What the server said. For a refused form that is its own sentence: nothing here is highlighted by it. */
const failureText = (e: unknown) =>
  (isApiError(e, 'VALIDATION_FAILED') && e.issues[0]?.message) || errorMessage(e);

/**
 * Confirm an admin action with a reason (logged and, for shops, shown to the
 * owner). The API requires 3–300 characters where a reason is needed.
 */
export function ReasonDialog({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  tone = 'danger',
  required = true,
  check,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  required?: boolean;
  /** Checks the fields passed as children, which show their own errors. False stops the confirm. */
  check?: () => boolean;
  onConfirm: (reason: string) => Promise<void>;
  children?: ReactNode;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  function close() {
    setReason('');
    setReasonError(null);
    setFailure(null);
    onClose();
  }

  return (
    <ConfirmDialog
      open={open}
      onClose={close}
      title={title}
      body={body}
      confirmLabel={confirmLabel}
      tone={tone}
      loading={busy}
      onConfirm={() => {
        const noReason = required && reason.trim().length < 3;
        setReasonError(noReason ? 'Write a reason (at least 3 characters).' : null);
        setFailure(null);
        const childrenOk = check?.() ?? true;
        if (noReason || !childrenOk) return;
        setBusy(true);
        onConfirm(reason.trim())
          .then(close)
          .catch((e: unknown) => setFailure(failureText(e)))
          .finally(() => setBusy(false));
      }}
    >
      <div className="flex flex-col gap-3">
        {children}
        <Field label={required ? 'Reason' : 'Note'} required={required} optional={!required} error={reasonError ?? undefined}>
          {(p) => <Textarea {...p} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
        {failure && <FieldError>{failure}</FieldError>}
      </div>
    </ConfirmDialog>
  );
}
