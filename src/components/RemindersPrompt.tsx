import { useState } from 'react';
import { Bell } from 'lucide-react';
import { calculateAfterFajrReminder, formatClock } from '../services/fajrTime';

interface RemindersPromptProps {
  isOpen: boolean;
  onAccept: (enableMorningAudio: boolean) => void;
}

/**
 * Clean first-entry banner asking the user to tap «فهمت» to activate
 * reminders and optionally enable daily morning Quran audio (controllable anytime in Settings).
 */
export function RemindersPrompt({ isOpen, onAccept }: RemindersPromptProps) {
  const [enableMorning, setEnableMorning] = useState(true);

  if (!isOpen) return null;
  const fajr = calculateAfterFajrReminder();

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminders-prompt-title"
    >
      {/* Subtle scrim */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" aria-hidden="true" />

      {/* Quiet archival card */}
      <div
        className="relative z-10 w-full max-w-sm rounded-sm border p-6 text-center space-y-5"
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
          <Bell className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
        </div>

        <div className="space-y-2">
          <h2
            id="reminders-prompt-title"
            className="font-amiri font-bold text-2xl leading-snug"
            style={{ color: 'var(--text-ink)' }}
          >
            تفعيل التنبيهات
          </h2>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            يحتاج التطبيق إلى إذن التنبيهات وتحديد موقعك بدقة لحساب وقت الفجر وتنبيهك في موعده تلقائياً:
          </p>
        </div>

        <div
          className="text-xs space-y-2.5 py-3 border-y text-right"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-ink)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">سورة الكهف</span>
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>كل جمعة · 09:00</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">الورد اليومي</span>
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>يومياً · 20:00</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">قراءة بعد الفجر</span>
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
              تلقائي · {formatClock(fajr.hour, fajr.minute)}
            </span>
          </div>
          <div
            className="flex items-center justify-between gap-2 pt-2 border-t"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="min-w-0">
              <div className="font-medium">تلاوة الصباح بالإنترنت (منفصلة عن المصحف)</div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                08:00 · مدة 30 دقيقة · في الوضع العام فقط (لا تعمل بالصامت أو الاهتزاز)
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enableMorning}
              onClick={() => setEnableMorning((v) => !v)}
              className="w-10 h-5 rounded-full relative cursor-pointer transition-colors shrink-0"
              style={{
                backgroundColor: enableMorning
                  ? 'var(--accent-primary)'
                  : 'var(--border-frame)',
              }}
              aria-label="تفعيل تلاوة الصباح بالإنترنت"
            >
              <span
                className="w-3.5 h-3.5 rounded-full bg-white absolute top-[3px] transition-transform"
                style={{
                  right: '3px',
                  transform: enableMorning ? 'translateX(-18px)' : 'translateX(0)',
                }}
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAccept(enableMorning)}
          className="w-full py-3 px-6 text-sm font-semibold rounded-sm cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          فهمت
        </button>
      </div>
    </div>
  );
}
