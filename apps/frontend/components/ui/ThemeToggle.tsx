import { useTranslation } from 'next-i18next/pages';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { useTheme, useIsClient } from '../../lib/ThemeContext';

export function ThemeToggle() {
  const { t } = useTranslation('common');
  const { resolvedTheme, toggleTheme } = useTheme();
  const isClient = useIsClient();
  const dark = isClient && resolvedTheme === 'dark';
  const label = t(dark ? 'theme.toLight' : 'theme.toDark');
  const Icon = dark ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="touch-target flex items-center justify-center rounded-lg text-secondary hover:bg-muted hover:text-foreground"
    >
      <Icon aria-hidden className="h-5 w-5" />
    </button>
  );
}
