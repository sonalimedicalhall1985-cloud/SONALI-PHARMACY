import React, { useState } from 'react';
import { translate } from '../locales';
import type { AppLanguage } from '../types';

interface ConfirmDeleteModalProps {
  language: AppLanguage;
  open: boolean;
  message: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  language,
  open,
  message,
  onCancel,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm app-card p-6 space-y-4 app-float"
      >
        <h2 className="text-base font-bold text-app-text">
          {translate(language, 'confirmDeleteTitle')}
        </h2>
        <p className="text-sm text-app-muted leading-relaxed">{message}</p>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle text-sm font-medium cursor-pointer"
          >
            {translate(language, 'cancelAction')}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => {
              void handleConfirm();
            }}
            className="min-h-12 px-5 rounded-[12px] bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {translate(language, 'confirmDeleteYes')}
          </button>
        </div>
      </div>
    </div>
  );
};
