'use client';

import { errorMessage } from '@adsapp/api';
import { ConfirmDialog, Field, Textarea } from '@adsapp/ui';
import { type ReactNode, useState } from 'react';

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
  onConfirm: (reason: string) => Promise<void>;
  children?: ReactNode;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setReason('');
    setError(null);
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
        if (required && reason.trim().length < 3) {
          setError('Write a reason (at least 3 characters).');
          return;
        }
        setBusy(true);
        setError(null);
        onConfirm(reason.trim())
          .then(close)
          .catch((e: unknown) => setError(errorMessage(e)))
          .finally(() => setBusy(false));
      }}
    >
      <div className="flex flex-col gap-3">
        {children}
        <Field label={required ? 'Reason' : 'Note'} required={required} optional={!required} error={error ?? undefined}>
          {(p) => <Textarea {...p} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </div>
    </ConfirmDialog>
  );
}
