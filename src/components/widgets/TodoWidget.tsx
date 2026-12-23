import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type TodoWidgetData = Extract<CanvasWidget, { type: 'todo' }>;

export function TodoWidget({
  widget,
  onUpdateProps,
  readOnly,
}: {
  widget: TodoWidgetData;
  onUpdateProps: (nextProps: TodoWidgetData['props']) => void;
  readOnly?: boolean;
}) {
  const [newTask, setNewTask] = useState('');
  const accent = ACCENT_STYLES[widget.accent];
  const items = widget.props.items;
  const doneCount = items.filter((i) => i.done).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  const toggleItem = (id: string) => {
    if (readOnly) return;
    onUpdateProps({
      items: items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    });
  };

  const removeItem = (id: string) => {
    if (readOnly) return;
    onUpdateProps({
      items: items.filter((item) => item.id !== id),
    });
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    const text = newTask.trim();
    if (!text) return;
    onUpdateProps({
      items: [
        ...items,
        { id: `t_${Date.now().toString(36)}`, text: text.slice(0, 150), done: false },
      ],
    });
    setNewTask('');
  };

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${accent.barFill}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="font-mono-num text-[11px] font-medium text-[var(--text-muted)]">
          {doneCount}/{items.length}
        </span>
      </div>

      <ul className="widget-scroll flex-1 space-y-1.5 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <li className="py-4 text-center text-xs text-[var(--text-muted)]">
            Henüz görev yok. Aşağıdan ekleyebilirsin.
          </li>
        ) : (
          items.map((item) => (
            <li
              key={item.id}
              className="group flex items-start gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-[var(--bg-surface-subtle)]"
            >
              <button
                type="button"
                disabled={readOnly}
                onClick={() => toggleItem(item.id)}
                aria-label={item.done ? 'Görevi geri al' : 'Görevi tamamla'}
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  item.done
                    ? `${accent.barFill} border-transparent text-white`
                    : 'border-[var(--border-strong)] bg-transparent hover:border-[var(--text-secondary)]'
                }`}
              >
                {item.done && <Check className="h-3 w-3 stroke-[3]" />}
              </button>
              <span
                className={`flex-1 text-[13px] leading-snug ${
                  item.done ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                }`}
              >
                {item.text}
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label="Görevi sil"
                  className="opacity-0 transition-opacity hover:text-rose-500 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))
        )}
      </ul>

      {!readOnly && (
        <form onSubmit={addItem} className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Yeni görev ekle..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2.5 py-1.5 text-xs outline-none transition-colors focus:border-[var(--border-strong)]"
          />
          <button
            type="submit"
            aria-label="Görev ekle"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white transition-opacity hover:opacity-90 ${accent.barFill}`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}
