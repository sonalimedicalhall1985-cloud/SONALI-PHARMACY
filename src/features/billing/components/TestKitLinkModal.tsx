import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tKits } from '../../kits/i18n';
import type { LabKitRecord, TestKitLink } from '../../kits/types';
import { TestKitLinkPicker } from '../../kits/components/TestKitLinkPicker';
import { updateCatalogItemLinks } from '../services/catalogService';
import type { CatalogItemRecord } from '../types';

interface TestKitLinkModalProps {
  language: AppLanguage;
  item: CatalogItemRecord | null;
  labKits: ReadonlyArray<LabKitRecord>;
  onClose: () => void;
}

export const TestKitLinkModal: React.FC<TestKitLinkModalProps> = ({
  language, item, labKits, onClose,
}) => {
  const [links, setLinks] = useState<TestKitLink[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLinks(item?.linkedKits ?? []);
  }, [item]);

  if (!item) return null;

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateCatalogItemLinks(item.id, links);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md app-card p-5 space-y-4 app-float">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-app-text truncate">{tKits(language, 'linkKitsTitle')}</h3>
            <p className="text-xs text-app-muted truncate">{item.name}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <TestKitLinkPicker language={language} kits={labKits} links={links} onChange={setLinks} />

        <button type="button" disabled={isSaving} onClick={() => void handleSave()}
          className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold disabled:opacity-50 cursor-pointer">
          {isSaving ? tKits(language, 'savingLabel') : tKits(language, 'saveKitBtn')}
        </button>
      </div>
    </div>
  );
};
