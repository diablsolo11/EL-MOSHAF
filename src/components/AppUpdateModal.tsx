import { Download, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import type { RemoteUpdateInfo, UpdateDownloadProgress } from '../services/appUpdater';

export type UpdateFlowPhase =
  | 'available'
  | 'permission_needed'
  | 'downloading'
  | 'installing'
  | 'error';

interface AppUpdateModalProps {
  update: RemoteUpdateInfo | null;
  phase: UpdateFlowPhase;
  progress: UpdateDownloadProgress;
  errorMessage: string | null;
  onStartUpdate: () => void;
  onOpenPermissionSettings: () => void;
  onRecheckPermissionAndContinue: () => void;
}

function formatReadableSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Mandatory, non-dismissible in-app update dialog.
 * Stays visible across launches until updated; download continues in a Foreground Service notification if user leaves the app.
 */
export function AppUpdateModal({
  update,
  phase,
  progress,
  errorMessage,
  onStartUpdate,
  onOpenPermissionSettings,
  onRecheckPermissionAndContinue,
}: AppUpdateModalProps) {
  if (!update) return null;

  const pct = Math.max(0, Math.min(100, Math.round(progress.progress)));
  const isOta = update.updateMode === 'delta' || update.updateMode === 'patch';
  const expectedBytes =
    update.updateMode === 'delta'
      ? (update.deltaSizeBytes ?? update.patchSizeBytes)
      : update.updateMode === 'patch'
        ? update.patchSizeBytes
        : update.apkSizeBytes;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-5"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
      dir="rtl"
    >
      {/* Non-dismissible backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-[3px]"
        aria-hidden="true"
      />

      {/* Archival card */}
      <div
        className="relative z-10 w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-sm border p-5 sm:p-6 text-center space-y-5"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div
          className="w-13 h-13 mx-auto rounded-full flex items-center justify-center border"
          style={{
            backgroundColor: 'var(--accent-brass-soft)',
            borderColor: 'var(--accent-brass)',
          }}
          aria-hidden="true"
        >
          {phase === 'permission_needed' ? (
            <ShieldAlert className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
          ) : phase === 'downloading' ? (
            <RefreshCw className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-primary)' }} />
          ) : (
            <Download className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
          )}
        </div>

        <div className="space-y-1.5">
          <h2
            id="app-update-title"
            className="font-amiri font-bold text-2xl leading-snug"
            style={{ color: 'var(--text-ink)' }}
          >
            هناك إصدار جديد
          </h2>
          <p className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
            الإصدار{' '}
            <span dir="ltr" className="inline-block">
              v{update.versionName}
            </span>{' '}
            متوفر الآن
            {expectedBytes ? (
              <>
                {' · '}
                <span dir="ltr" className="inline-block">
                  {formatReadableSize(expectedBytes)}
                </span>
              </>
            ) : null}
          </p>
          {isOta ? (
            <p className="text-[11px]" style={{ color: 'var(--accent-brass)' }}>
              تحديث ذكي للتغييرات الجديدة فقط دون إعادة تحميل كامل التطبيق
            </p>
          ) : (
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              يتضمن ترقية في المحرك الداخلي للتطبيق؛ التحديثات الاعتيادية اللاحقة تحمّل التغييرات الجديدة فقط
            </p>
          )}
        </div>

        {phase === 'available' && (
          <>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              يرجى تحديث المصحف الشريف الآن للحصول على أحدث الميزات والإصلاحات. بين 12 ليلاً و5 صباحاً يُحمَّل التحديث تلقائياً عبر الواي فاي، وخارج هذا الوقت يكون يدوياً.
            </p>

            {update.notes.length > 0 && (
              <div
                className="text-right text-xs space-y-1.5 py-3 px-3 rounded-sm border max-h-36 overflow-y-auto"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-ink)',
                }}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[11px]" style={{ color: 'var(--accent-primary)' }}>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>الجديد في هذا التحديث:</span>
                </div>
                <ul className="space-y-1 pr-3 list-disc">
                  {update.notes.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={onStartUpdate}
              className="w-full min-h-[48px] py-3 px-6 text-sm font-bold rounded-sm cursor-pointer transition-opacity active:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              تحديث الآن
            </button>
          </>
        )}

        {phase === 'permission_needed' && (
          <div className="space-y-4">
            <div
              className="text-right text-xs leading-relaxed p-3 rounded-sm border space-y-1.5"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-ink)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                تفعيل إذن التثبيت من مصادر غير معروفة
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>
                اضغط على الزر أدناه لفتح إعدادات الهاتف، ثم فعّل خيار «السماح من هذا المصدر» وارجع إلى التطبيق ليبدأ التحميل والتثبيت تلقائياً.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onOpenPermissionSettings}
                className="w-full min-h-[48px] py-3 px-6 text-sm font-bold rounded-sm cursor-pointer transition-opacity active:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                تفعيل إذن التثبيت الآن
              </button>
              <button
                type="button"
                onClick={onRecheckPermissionAndContinue}
                className="w-full min-h-[44px] py-2.5 px-4 text-xs font-semibold rounded-sm border cursor-pointer"
                style={{
                  borderColor: 'var(--border-frame)',
                  color: 'var(--text-ink)',
                  backgroundColor: 'transparent',
                }}
              >
                فعّلت الإذن · متابعة التحديث
              </button>
            </div>
          </div>
        )}

        {phase === 'downloading' && (
          <div className="space-y-3 py-1">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isOta
                ? 'جاري تنزيل التغييرات الجديدة فقط... يمكنك الخروج وسيظهر إشعار التقدم مباشرة.'
                : 'جاري تنزيل التحديث... يمكنك الخروج من التطبيق وسيظهر إشعار منبثق لمتابعة التحميل.'}
            </p>
            <div
              className="w-full h-2.5 rounded-full overflow-hidden border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${pct}%`,
                  backgroundColor: 'var(--accent-primary)',
                }}
              />
            </div>
            <div
              className="flex items-center justify-between text-[11px] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              <span dir="ltr">{pct}%</span>
              {progress.totalBytes > 0 ? (
                <span dir="ltr">
                  {formatReadableSize(progress.downloadedBytes)} / {formatReadableSize(progress.totalBytes)}
                </span>
              ) : (
                <span>جاري الاتصال...</span>
              )}
            </div>
          </div>
        )}

        {phase === 'installing' && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              اكتمل التحميل! إذا لم تظهر نافذة التثبيت تلقائياً أو أُلغيت، اضغط على الزر أدناه لإكمال التحديث.
            </p>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              ملاحظة: إذا ظهر فحص Google Play Protect فهذا إجراء تلقائي من أندرويد عند التحديث من خارج المتجر؛ انتظر انتهاءه أو اختر «مزيد من التفاصيل ← التثبيت على أي حال».
            </p>
            <button
              type="button"
              onClick={onStartUpdate}
              className="w-full min-h-[48px] py-3 px-6 text-sm font-bold rounded-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              تثبيت التحديث الآن
            </button>
          </div>
        )}

        {phase === 'error' && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed" style={{ color: '#b42318' }}>
              {errorMessage || 'تعذر تحميل التحديث. تأكد من اتصال الإنترنت ثم أعد المحاولة.'}
            </p>
            <button
              type="button"
              onClick={onStartUpdate}
              className="w-full min-h-[48px] py-3 px-6 text-sm font-bold rounded-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              إعادة المحاولة · تحديث الآن
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
