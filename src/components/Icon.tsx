export function Icon({ name }: { name: 'search' | 'bookmark' | 'close' | 'arrow' | 'film' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  if (name === 'search') {
    return <svg viewBox="0 0 24 24" {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></svg>;
  }
  if (name === 'bookmark') {
    return <svg viewBox="0 0 24 24" {...common}><path d="M6.5 4.5h11v16l-5.5-3.8-5.5 3.8z" /></svg>;
  }
  if (name === 'close') {
    return <svg viewBox="0 0 24 24" {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  }
  if (name === 'arrow') {
    return <svg viewBox="0 0 24 24" {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  }
  return <svg viewBox="0 0 24 24" {...common}><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><path d="m8 5 4 14m4-14 4 14M4 10h16M4 14h16" /></svg>;
}
