// Professional icon set: one inline-SVG component, 24px grid, 2px stroke,
// rounded caps/joins, currentColor. `filled` = active state. Emoji remain
// only inside content (captions, stickers, reactions), never UI chrome.
const PATHS: Record<string, string[]> = {
  home: ['M4 11l8-7 8 7', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  plus: ['M12 5v14', 'M5 12h14'],
  user: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5'],
  flower: ['M12 12a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z', 'M12 21v-6', 'M12 15c-3 0-5-1.8-5.4-4.6C9.4 10.6 11.4 12 12 15z', 'M12 15c3 0 5-1.8 5.4-4.6C14.6 10.6 12.6 12 12 15z'],
  heart: ['M12 20.5C6 16.5 3.5 13.3 3.5 9.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 3.2c0 3.5-2.5 6.7-8.5 10.7z'],
  comment: ['M4 5h16v11H9l-5 4z'],
  share: ['M13 5l6 6-6 6', 'M19 11H9a5 5 0 0 0-5 5v3'],
  duet: ['M8 4v16', 'M16 4v16', 'M4 8h4', 'M16 8h4', 'M4 16h4', 'M16 16h4'],
  bookmark: ['M6.5 4h11v16L12 15.5 6.5 20z'],
  remix: ['M4 8h11l-3-3', 'M20 16H9l3 3'],
  search: ['M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', 'M15.5 15.5L20 20'],
  coin: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 7.5v9', 'M14.8 9.2c-.7-.8-1.7-1.2-2.8-1.2-1.6 0-2.8.9-2.8 2.1 0 2.9 5.7 1.5 5.7 4 0 1.2-1.3 2.1-2.9 2.1-1.2 0-2.2-.5-2.9-1.3'],
  music: ['M9 18V6l10-2v11', 'M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 'M19 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  mute: ['M4 10v4h3l5 4V6l-5 4H4z', 'M16 9l5 6', 'M21 9l-5 6'],
  bell: ['M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z', 'M10 21a2.2 2.2 0 0 0 4 0'],
  sliders: ['M5 7h9', 'M18 7h1', 'M16 4.5v5', 'M5 12h3', 'M12 12h7', 'M10 9.5v5', 'M5 17h11', 'M20 17h-1', 'M18 14.5v5'],
  disc: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'],
  quiz: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M9.8 9.2A2.4 2.4 0 1 1 12 12v1.5', 'M12 16.8h.01'],
  flame: ['M12 3.5c1 3-2.5 4.6-2.5 7.5a2.6 2.6 0 0 0 5.2 0c0-1-.5-1.8-1-2.7 2.3 1.3 3.8 3.6 3.8 6.2A5.6 5.6 0 0 1 12 20a5.6 5.6 0 0 1-5.5-5.5C6.5 9 10.5 7 12 3.5z'],
  star: ['M12 4l2.3 4.9 5.4.7-3.9 3.7 1 5.3-4.8-2.6-4.8 2.6 1-5.3L4.3 9.6l5.4-.7z'],
  play: ['M8 5.5v13l11-6.5z'],
  pause: ['M8 5v14', 'M16 5v14'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  back: ['M14.5 5L8 12l6.5 7'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  lock: ['M6.5 11h11v9h-11z', 'M9 11V8a3 3 0 0 1 6 0v3'],
  book: ['M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z', 'M5 18V4.5', 'M19 18H6.5A1.5 1.5 0 0 0 5 19.5'],
  film: ['M4 5h16v14H4z', 'M8 5v14', 'M16 5v14', 'M4 9.5h4', 'M4 14.5h4', 'M16 9.5h4', 'M16 14.5h4'],
  palette: ['M12 4a8 8 0 1 0 0 16c1.2 0 1.8-.9 1.8-1.8 0-.8-.6-1.4-.6-2.2 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-3.6-4-6.5-9-6.5z', 'M7.5 10h.01', 'M11 7.5h.01', 'M15.5 9h.01'],
  dice: ['M5 5h14v14H5z', 'M8.5 8.5h.01', 'M15.5 8.5h.01', 'M12 12h.01', 'M8.5 15.5h.01', 'M15.5 15.5h.01'],
  trophy: ['M7 4h10v5a5 5 0 0 1-10 0z', 'M7 5H4a3 3 0 0 0 3.2 4', 'M17 5h3a3 3 0 0 1-3.2 4', 'M12 14v3', 'M8.5 20h7', 'M10 17h4l.7 3H9.3z'],
  crown: ['M4 18h16', 'M4 18L3 8l5.5 4L12 6l3.5 6L21 8l-1 10z'],
  sparkle: ['M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z', 'M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'],
  ban: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M6.5 6.5l11 11'],
  image: ['M4 5h16v14H4z', 'M8.5 10a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', 'M4 17l5-5 3.5 3.5L16 12l4 4'],
  link: ['M10 14a4 4 0 0 0 6 0l3-3a4 4 0 1 0-5.7-5.7L12 6.6', 'M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 5.7 5.7L12 17.4'],
  trash: ['M5 7h14', 'M9 7V4h6v3', 'M7 7l1 13h8l1-13'],
  settings: ['M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', 'M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18'],
};
export type IconName = keyof typeof PATHS;
export function Icon({ name, size = 24, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round">
    {PATHS[name].map(d => <path key={d} d={d} />)}
  </svg>;
}
