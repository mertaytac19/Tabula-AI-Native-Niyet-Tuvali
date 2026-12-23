import type { WidgetAccent } from '../../schemas/widgetSchema';

export const ACCENT_STYLES: Record<
  WidgetAccent,
  {
    dot: string;
    badgeBg: string;
    badgeText: string;
    barFill: string;
    stroke: string;
    softBg: string;
    ring: string;
  }
> = {
  terracotta: {
    dot: 'bg-[#d95d39]',
    badgeBg: 'bg-[#d95d39]/12',
    badgeText: 'text-[#b94422] dark:text-[#f08b6c]',
    barFill: 'bg-[#d95d39]',
    stroke: '#d95d39',
    softBg: 'bg-[#d95d39]/[0.07]',
    ring: 'ring-[#d95d39]/40',
  },
  indigo: {
    dot: 'bg-[#4f5bd5]',
    badgeBg: 'bg-[#4f5bd5]/12',
    badgeText: 'text-[#3c46b2] dark:text-[#96a0ff]',
    barFill: 'bg-[#4f5bd5]',
    stroke: '#4f5bd5',
    softBg: 'bg-[#4f5bd5]/[0.07]',
    ring: 'ring-[#4f5bd5]/40',
  },
  emerald: {
    dot: 'bg-[#1f8a65]',
    badgeBg: 'bg-[#1f8a65]/12',
    badgeText: 'text-[#166b4d] dark:text-[#5fd2a6]',
    barFill: 'bg-[#1f8a65]',
    stroke: '#1f8a65',
    softBg: 'bg-[#1f8a65]/[0.07]',
    ring: 'ring-[#1f8a65]/40',
  },
  amber: {
    dot: 'bg-[#c98718]',
    badgeBg: 'bg-[#c98718]/14',
    badgeText: 'text-[#9a650b] dark:text-[#f2be5c]',
    barFill: 'bg-[#c98718]',
    stroke: '#c98718',
    softBg: 'bg-[#c98718]/[0.08]',
    ring: 'ring-[#c98718]/40',
  },
  rose: {
    dot: 'bg-[#c94168]',
    badgeBg: 'bg-[#c94168]/12',
    badgeText: 'text-[#a32b4f] dark:text-[#f48da9]',
    barFill: 'bg-[#c94168]',
    stroke: '#c94168',
    softBg: 'bg-[#c94168]/[0.07]',
    ring: 'ring-[#c94168]/40',
  },
  slate: {
    dot: 'bg-[#52525b]',
    badgeBg: 'bg-[#52525b]/12',
    badgeText: 'text-[#3f3f46] dark:text-[#d4d4d8]',
    barFill: 'bg-[#52525b]',
    stroke: '#64748b',
    softBg: 'bg-[#52525b]/[0.07]',
    ring: 'ring-[#52525b]/40',
  },
};
