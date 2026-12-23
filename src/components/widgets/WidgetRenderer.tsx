import type { CanvasWidget } from '../../schemas/widgetSchema';
import { CountdownWidget } from './CountdownWidget';
import { TodoWidget } from './TodoWidget';
import { WeatherWidget } from './WeatherWidget';
import { ClockWidget } from './ClockWidget';
import { NoteWidget } from './NoteWidget';
import { LinkWidget } from './LinkWidget';
import { ChartWidget } from './ChartWidget';
import { PomodoroWidget } from './PomodoroWidget';
import { HabitWidget } from './HabitWidget';

export function WidgetRenderer({
  widget,
  onUpdateWidgetProps,
  readOnly = false,
}: {
  widget: CanvasWidget;
  onUpdateWidgetProps: (widgetId: string, nextProps: CanvasWidget['props']) => void;
  readOnly?: boolean;
}) {
  switch (widget.type) {
    case 'countdown':
      return <CountdownWidget widget={widget} />;
    case 'todo':
      return (
        <TodoWidget
          widget={widget}
          readOnly={readOnly}
          onUpdateProps={(props) => onUpdateWidgetProps(widget.id, props)}
        />
      );
    case 'weather':
      return <WeatherWidget widget={widget} />;
    case 'clock':
      return <ClockWidget widget={widget} />;
    case 'note':
      return (
        <NoteWidget
          widget={widget}
          readOnly={readOnly}
          onUpdateProps={(props) => onUpdateWidgetProps(widget.id, props)}
        />
      );
    case 'link':
      return (
        <LinkWidget
          widget={widget}
          readOnly={readOnly}
          onUpdateProps={(props) => onUpdateWidgetProps(widget.id, props)}
        />
      );
    case 'chart':
      return <ChartWidget widget={widget} />;
    case 'pomodoro':
      return (
        <PomodoroWidget
          widget={widget}
          readOnly={readOnly}
          onUpdateProps={(props) => onUpdateWidgetProps(widget.id, props)}
        />
      );
    case 'habit':
      return (
        <HabitWidget
          widget={widget}
          readOnly={readOnly}
          onUpdateProps={(props) => onUpdateWidgetProps(widget.id, props)}
        />
      );
  }
}
