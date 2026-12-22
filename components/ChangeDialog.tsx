import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@carmen/backstage-plugin-sdk/ui';
import { useI18n } from '@carmen/backstage-plugin-sdk/hooks';
import type { AiConfigDoc, AiConfigField } from '../types';
import { ChangeList } from './ChangeList';

const MAX_NOTE = 500;

interface ChangeDialogProps {
  title: string;
  description: string;
  fields: AiConfigField[];
  before: AiConfigDoc;
  after: AiConfigDoc;
  /** ไม่มี = ดูอย่างเดียว · absent = only shows the changes */
  confirm?: { text: string; run: (note: string) => Promise<void> };
  onClose: () => void;
}

/** สรุปสิ่งที่จะเปลี่ยนก่อนเผยแพร่หรือย้อนกลับ พร้อมหมายเหตุ · what will change, and a note, before publish or rollback */
export const ChangeDialog: React.FC<ChangeDialogProps> = ({
  title,
  description,
  fields,
  before,
  after,
  confirm,
  onClose,
}) => {
  const { t } = useI18n();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm || busy) return;
    setBusy(true);
    try {
      await confirm.run(note.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90vh] grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="flex min-h-0 flex-col gap-4">
          <div className="min-h-0 overflow-y-auto border-y">
            <ChangeList fields={fields} before={before} after={after} />
          </div>
          {confirm && (
            <div className="space-y-2">
              <Label htmlFor="ai-config-note">{t('pages.aiConfig.note')}</Label>
              <Input
                id="ai-config-note"
                value={note}
                maxLength={MAX_NOTE}
                placeholder={t('pages.aiConfig.notePlaceholder')}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onClose}>
              {t(confirm ? 'common.cancel' : 'pages.aiConfig.close')}
            </Button>
            {confirm && (
              <Button type="submit" size="sm" disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {confirm.text}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
