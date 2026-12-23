import { Quote } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type NoteWidgetData = Extract<CanvasWidget, { type: 'note' }>;

export function NoteWidget({
  widget,
  onUpdateProps,
  readOnly,
}: {
  widget: NoteWidgetData;
  onUpdateProps: (nextProps: NoteWidgetData['props']) => void;
  readOnly?: boolean;
}) {
  const accent = ACCENT_STYLES[widget.accent];
  const isQuote = widget.props.style === 'quote';
  const isTinted = widget.props.style === 'tinted';

  return (
    <div
      className={`flex h-full flex-col justify-between gap-2 rounded-xl transition-colors ${
        isTinted ? `${accent.softBg} p-3` : ''
      }`}
    >
      <div className="relative flex-1">
        {isQuote && (
          <Quote className={`mb-1.5 h-5 w-5 opacity-60 ${accent.badgeText}`} />
        )}
        <textarea
          value={widget.props.content}
          readOnly={readOnly}
          onChange={(e) =>
            onUpdateProps({
              ...widget.props,
              content: e.target.value.slice(0, 2000),
            })
          }
          placeholder="Notunu buraya yaz..."
          aria-label="Not içeriği"
          className={`widget-scroll h-full w-full resize-none bg-transparent outline-none ${
            isQuote
              ? 'font-editorial text-xl italic leading-snug text-[var(--text-primary)]'
              : 'text-[13px] leading-relaxed text-[var(--text-primary)]'
          }`}
        />
      </div>

      {widget.props.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {widget.props.tags.map((tag) => (
            <span
              key={tag}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide ${accent.badgeBg} ${accent.badgeText}`}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
