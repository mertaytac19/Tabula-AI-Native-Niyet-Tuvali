import { useEffect, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudSnow, Droplets, Sun, Wind } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type WeatherWidgetData = Extract<CanvasWidget, { type: 'weather' }>;

interface WeatherSnapshot {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  code: number;
  resolvedCity: string;
  source: 'live' | 'fallback';
  forecast: Array<{ day: string; minC: number; maxC: number; code: number }>;
}

const OFFLINE_CITY_FALLBACKS: Record<string, Omit<WeatherSnapshot, 'source'>> = {
  istanbul: {
    tempC: 11,
    feelsLikeC: 9,
    humidity: 72,
    windKmh: 18,
    code: 2,
    resolvedCity: 'İstanbul',
    forecast: [
      { day: 'Yarın', minC: 8, maxC: 13, code: 61 },
      { day: 'Per', minC: 7, maxC: 12, code: 2 },
      { day: 'Cum', minC: 9, maxC: 14, code: 0 },
    ],
  },
  ankara: {
    tempC: 4,
    feelsLikeC: 1,
    humidity: 64,
    windKmh: 12,
    code: 3,
    resolvedCity: 'Ankara',
    forecast: [
      { day: 'Yarın', minC: -1, maxC: 6, code: 2 },
      { day: 'Per', minC: 0, maxC: 7, code: 0 },
      { day: 'Cum', minC: 1, maxC: 8, code: 3 },
    ],
  },
  izmir: {
    tempC: 15,
    feelsLikeC: 14,
    humidity: 60,
    windKmh: 14,
    code: 1,
    resolvedCity: 'İzmir',
    forecast: [
      { day: 'Yarın', minC: 10, maxC: 17, code: 0 },
      { day: 'Per', minC: 11, maxC: 16, code: 2 },
      { day: 'Cum', minC: 9, maxC: 15, code: 61 },
    ],
  },
};

function describeWeatherCode(code: number): { label: string; icon: 'sun' | 'cloud' | 'rain' | 'snow' | 'fog' | 'storm' } {
  if (code === 0) return { label: 'Açık', icon: 'sun' };
  if (code <= 3) return { label: 'Parçalı Bulutlu', icon: 'cloud' };
  if (code <= 48) return { label: 'Sisli', icon: 'fog' };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Yağmurlu', icon: 'rain' };
  if (code <= 77 || code === 85 || code === 86) return { label: 'Karlı', icon: 'snow' };
  if (code >= 95) return { label: 'Fırtınalı', icon: 'storm' };
  return { label: 'Bulutlu', icon: 'cloud' };
}

function WeatherGlyph({ icon, className }: { icon: string; className?: string }) {
  switch (icon) {
    case 'sun':
      return <Sun className={className} />;
    case 'rain':
      return <CloudDrizzle className={className} />;
    case 'snow':
      return <CloudSnow className={className} />;
    case 'fog':
      return <CloudFog className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

function formatTemp(tempC: number, unit: 'C' | 'F'): string {
  const val = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return `${val}°${unit}`;
}

export function WeatherWidget({ widget }: { widget: WeatherWidgetData }) {
  const accent = ACCENT_STYLES[widget.accent];
  const cityKey = widget.props.city
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');

  const fallbackBase = OFFLINE_CITY_FALLBACKS[cityKey] ?? {
    tempC: 12,
    feelsLikeC: 11,
    humidity: 66,
    windKmh: 14,
    code: 2,
    resolvedCity: widget.props.city,
    forecast: [
      { day: 'Yarın', minC: 9, maxC: 14, code: 1 },
      { day: 'Per', minC: 8, maxC: 13, code: 2 },
      { day: 'Cum', minC: 10, maxC: 15, code: 0 },
    ],
  };

  const [weather, setWeather] = useState<WeatherSnapshot>({
    ...fallbackBase,
    source: 'fallback',
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadLiveWeather() {
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            widget.props.city
          )}&count=1&language=tr&format=json`,
          { signal: controller.signal }
        );
        if (!geoRes.ok) return;
        const geo = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number; name: string }>;
        };
        const hit = geo.results?.[0];
        if (!hit || !active) return;

        const fcRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`,
          { signal: controller.signal }
        );
        if (!fcRes.ok || !active) return;

        const fc = (await fcRes.json()) as {
          current?: {
            temperature_2m: number;
            apparent_temperature: number;
            relative_humidity_2m: number;
            weather_code: number;
            wind_speed_10m: number;
          };
          daily?: {
            time: string[];
            weather_code: number[];
            temperature_2m_max: number[];
            temperature_2m_min: number[];
          };
        };

        if (!fc.current || !active) return;

        const forecast =
          fc.daily?.time.slice(1, 4).map((iso, i) => ({
            day: new Intl.DateTimeFormat('tr-TR', { weekday: 'short' }).format(new Date(iso)),
            minC: fc.daily!.temperature_2m_min[i + 1] ?? 8,
            maxC: fc.daily!.temperature_2m_max[i + 1] ?? 14,
            code: fc.daily!.weather_code[i + 1] ?? 2,
          })) ?? fallbackBase.forecast;

        setWeather({
          tempC: fc.current.temperature_2m,
          feelsLikeC: fc.current.apparent_temperature,
          humidity: fc.current.relative_humidity_2m,
          windKmh: Math.round(fc.current.wind_speed_10m),
          code: fc.current.weather_code,
          resolvedCity: hit.name,
          source: 'live',
          forecast,
        });
      } catch {
        // Offline or network blocked: fallback snapshot stays rendered cleanly (Z9).
      }
    }

    loadLiveWeather();
    return () => {
      active = false;
      controller.abort();
    };
  }, [widget.props.city]);

  const desc = describeWeatherCode(weather.code);

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-semibold tracking-tight">
              {formatTemp(weather.tempC, widget.props.unit)}
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">{desc.label}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {weather.resolvedCity} · Hissedilen {formatTemp(weather.feelsLikeC, widget.props.unit)}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${accent.badgeBg} ${accent.badgeText}`}>
          <WeatherGlyph icon={desc.icon} className="h-6 w-6" />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[var(--bg-surface-subtle)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1">
          <Droplets className="h-3.5 w-3.5 text-sky-500" /> %{weather.humidity} nem
        </span>
        <span className="inline-flex items-center gap-1">
          <Wind className="h-3.5 w-3.5 text-[var(--text-muted)]" /> {weather.windKmh} km/s
        </span>
        <span className="font-mono-num text-[10px] uppercase text-[var(--text-muted)]">
          {weather.source === 'live' ? 'Open-Meteo' : 'Önbellek'}
        </span>
      </div>

      {widget.props.showForecast && (
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          {weather.forecast.map((d) => {
            const dInfo = describeWeatherCode(d.code);
            return (
              <div
                key={d.day}
                className="flex flex-col items-center rounded-lg border border-[var(--border-subtle)] px-2 py-1.5 text-center"
              >
                <span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  {d.day}
                </span>
                <WeatherGlyph icon={dInfo.icon} className={`my-1 h-4 w-4 ${accent.badgeText}`} />
                <span className="font-mono-num text-[11px] font-medium">
                  {formatTemp(d.maxC, widget.props.unit)} / {formatTemp(d.minC, widget.props.unit)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
