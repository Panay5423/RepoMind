import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      className={`theme-toggle inline-flex items-center justify-center rounded-lg border border-[#DCEAF7] bg-white text-[#536B84] transition hover:bg-[#EAF4FF] hover:text-[#155AA8] ${compact ? 'h-9 w-9' : 'h-9 gap-2 px-3 text-xs font-semibold'}`}
    >
      {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      {!compact && <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>}
    </button>
  );
}
