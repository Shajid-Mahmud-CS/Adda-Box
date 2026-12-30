import { useState, type FormEvent } from 'react';
import { Flag, Ban } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { REPORT_CATEGORIES } from '@/constants/safety';
import { reportSchema } from '@/lib/validation';
import { dataService } from '@/services/dataService';
import { useSessionStore } from '@/store/useSessionStore';
import { toast } from '@/components/ui/Toast';
import type { PartnerSummary, ReportCategory } from '@/types';

interface ReportBlockModalProps {
  open: boolean;
  onClose: () => void;
  partner: PartnerSummary;
  conversationId?: string;
  initialMode?: 'report' | 'block';
  onBlockedOrReported?: () => void;
}

export function ReportBlockModal({
  open,
  onClose,
  partner,
  conversationId,
  initialMode = 'report',
  onBlockedOrReported,
}: ReportBlockModalProps) {
  const [mode, setMode] = useState<'report' | 'block'>(initialMode);
  const [category, setCategory] = useState<ReportCategory>('harassment');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { blockUser, getActiveActorPublicId } = useSessionStore();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'block') {
      blockUser(partner.publicId, partner.displayName, 'Blocked from active conversation');
      toast.success('Stranger blocked', `You won't be matched with ${partner.displayName} again.`);
      onBlockedOrReported?.();
      onClose();
      return;
    }

    const parsed = reportSchema.safeParse({ category, details });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your report details.');
      return;
    }

    setSubmitting(true);
    try {
      await dataService.submitReport(
        getActiveActorPublicId(),
        partner.publicId,
        parsed.data.category,
        parsed.data.details,
        conversationId,
        useSessionStore.getState().getActiveGuestToken()
      );
      if (alsoBlock) {
        blockUser(partner.publicId, partner.displayName, `Reported: ${parsed.data.category}`);
      }
      toast.success(
        'Report submitted',
        alsoBlock
          ? `${partner.displayName} has been reported and blocked.`
          : 'Thank you for helping keep Two Strangers BD safe.'
      );
      setDetails('');
      onBlockedOrReported?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'report' ? 'Report Stranger' : 'Block Stranger'}
      description={`Partner ID: ${partner.displayName} (${partner.publicId})`}
    >
      <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-midnight-950/70 p-1 border border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            setMode('report');
            setError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
            mode === 'report' ? 'bg-rose-500/20 text-rose-200' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Flag className="h-3.5 w-3.5" /> Report
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('block');
            setError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
            mode === 'block' ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Ban className="h-3.5 w-3.5" /> Block Only
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'report' ? (
          <>
            <Select
              label="Reason for report"
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id} className="bg-midnight-900">
                  {c.label}
                </option>
              ))}
            </Select>

            <Textarea
              label="Brief description"
              placeholder="Tell our safety team what happened (no personal info needed)."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              error={error}
            />

            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-midnight-950 text-cyan-400 focus:ring-cyan-400"
              />
              Also block this stranger so we never match again
            </label>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-slate-300">
            Blocking <strong className="text-white">{partner.displayName}</strong> will immediately end this conversation and prevent future matches with them in this session (or account).
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            {mode === 'report' ? 'Submit Report' : 'Block & Leave'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
