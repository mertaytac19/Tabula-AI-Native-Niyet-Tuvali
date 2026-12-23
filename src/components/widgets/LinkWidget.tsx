import { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { SafeHttpUrlSchema, type CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type LinkWidgetData = Extract<CanvasWidget, { type: 'link' }>;

export function LinkWidget({
  widget,
  onUpdateProps,
  readOnly,
}: {
  widget: LinkWidgetData;
  onUpdateProps: (nextProps: LinkWidgetData['props']) => void;
  readOnly?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const accent = ACCENT_STYLES[widget.accent];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const valid = SafeHttpUrlSchema.safeParse(normalizedUrl);
    if (!valid.success) {
      setErr('Geçerli bir https:// bağlantısı girin.');
      return;
    }
    const cleanLabel = label.trim() || new URL(normalizedUrl).hostname.replace(/^www\./, '');
    onUpdateProps({
      links: [
        ...widget.props.links,
        {
          id: `lnk_${Date.now().toString(36)}`,
          label: cleanLabel.slice(0, 60),
          url: normalizedUrl,
        },
      ],
    });
    setLabel('');
    setUrl('');
    setErr('');
    setAdding(false);
  };

  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden">
      <div className="widget-scroll flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {widget.props.links.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/60 px-3 py-2 transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                {item.label}
              </div>
              {item.description && (
                <div className="truncate text-[11px] text-[var(--text-muted)]">
                  {item.description}
                </div>
              )}
            </div>
            <ExternalLink className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100 ${accent.badgeText}`} />
          </a>
        ))}
      </div>

      {!readOnly && (
        <div>
          {adding ? (
            <form onSubmit={handleAdd} className="space-y-1.5 rounded-xl bg-[var(--bg-surface-subtle)] p-2">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Başlık (opsiyonel)"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs outline-none"
              />
              <input
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setErr('');
                }}
                placeholder="https://example.com"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs outline-none"
              />
              {err && <p className="text-[11px] text-rose-600">{err}</p>}
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium text-white ${accent.barFill}`}
                >
                  Ekle
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--border-strong)] py-1.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3 w-3" /> Bağlantı ekle
            </button>
          )}
        </div>
      )}
    </div>
  );
}
