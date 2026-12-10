import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tKits } from '../i18n';
import type { LabKitRecord, TestKitLink } from '../types';

interface TestKitLinkPickerProps {
  language: AppLanguage;
  kits: ReadonlyArray<LabKitRecord>;
  links: TestKitLink[];
  onChange: (next: TestKitLink[]) => void;
}

export const TestKitLinkPicker: React.FC<TestKitLinkPickerProps> = ({
  language, kits, links, onChange,
}) => {
  const [selectedKitId, setSelectedKitId] = useState('');
  const [qtyInput, setQtyInput] = useState('1');

  const availableKits = kits.filter((k) => !k.isDeleted);

  const handleAdd = () => {
    const kit = availableKits.find((k) => k.id === selectedKitId);
    if (!kit) return;
    const qty = Math.max(1, Math.round(Number(qtyInput) || 1));
    const filtered = links.filter((l) => l.kitId !== kit.id);
    onChange([...filtered, { kitId: kit.id, kitName: kit.name, qtyPerTest: qty }]);
    setSelectedKitId('');
    setQtyInput('1');
  };

  return (
    <div className="p-3 rounded-[12px] border border-app-border bg-app-subtle space-y-2.5">
      <p className="text-xs font-bold text-app-text">{tKits(language, 'linkKitsTitle')}</p>

      {links.length === 0 ? (
        <p className="text-xs text-app-muted">{tKits(language, 'noLinkedKitsHint')}</p>
      ) : (
        <div className="space-y-1.5">
          {links.map((link) => (
            <div key={link.kitId} className="flex items-center justify-between gap-2 text-xs bg-app-bg px-2.5 py-1.5 rounded-[8px] border border-app-border">
              <span className="font-semibold text-app-text truncate">{link.kitName}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-app-muted">×{link.qtyPerTest}</span>
                <button type="button" onClick={() => onChange(links.filter((l) => l.kitId !== link.kitId))}
                  className="text-app-danger hover:opacity-80 cursor-pointer" aria-label="Remove">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {availableKits.length > 0 && (
        <div className="flex items-center gap-2">
          <select value={selectedKitId} onChange={(e) => setSelectedKitId(e.target.value)}
            className="flex-1 min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text">
            <option value="">{tKits(language, 'addLinkKitBtn')}...</option>
            {availableKits.map((k) => (
              <option key={k.id} value={k.id}>{k.name} ({k.stock} {k.unit})</option>
            ))}
          </select>
          <input type="number" min="1" value={qtyInput} onChange={(e) => setQtyInput(e.target.value)}
            aria-label={tKits(language, 'qtyPerTestLabel')}
            className="w-16 min-h-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-center text-app-text" />
          <button type="button" disabled={!selectedKitId} onClick={handleAdd}
            className="min-h-11 min-w-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center justify-center disabled:opacity-45 cursor-pointer">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
