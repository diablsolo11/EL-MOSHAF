import { CheckCircle2, Sparkles } from 'lucide-react';
import type { WhatsNewInfo } from '../services/appUpdater';

interface WhatsNewModalProps {
  info: WhatsNewInfo | null;
  onDismiss: () => void;
}

/**
 * Post-update release notes dialog showing everything added in the newly installed version.
 */
export function WhatsNewModal({ info, onDismiss }: WhatsNewModalProps) {
  if (!info) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      dir="rtl"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onDismiss}
      />

      <div
        className="relative z-10 w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-sm border p-5 sm:p-6 text-center space-y-5"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div
          className="w-12 h-12 mx-auto rounded-full flex items-center justify-center border"
          style={{
            backgroundColor: 'var(--accent-brass-soft)',
            borderColor: 'var(--accent-brass)',
          }}
          aria-hidden="true"
        >
          <CheckCircle2 className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
        </div>

        <div className="space-y-1">
          <h2
            id="whats-new-title"
            className="font-amiri font-bold text-2xl leading-snug"
            style={{ color: 'var(--text-ink)' }}
          >
            تم التحديث بنجاح
          </h2>
          <p className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
            ما الجديد في الإصدار v{info.versionName}
          </p>
        </div>

        {info.notes.length > 0 && (
          <div
            className="text-right text-xs space-y-2 py-3 px-3.5 rounded-sm border max-h-56 overflow-y-auto"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-ink)',
            }}
          >
            <div
              className="flex items-center gap-1.5 font-semibold text-[11px]"
              style={{ color: 'var(--accent-primary)' }}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>أبرز الإضافات والتحسينات:</span>
            </div>
            <ul className="space-y-2 pr-4 list-disc">
              {info.notes.map((note, idx) => (
                <li key={idx} className="leading-relaxed">
                  {note}
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={onDismiss}
          className="w-full min-h-[48px] py-3 px-6 text-sm font-bold rounded-sm cursor-pointer transition-opacity active:opacity-90"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          فهمت · متابعة القراءة
        </button>
      </div>
    </div>
  );
}
