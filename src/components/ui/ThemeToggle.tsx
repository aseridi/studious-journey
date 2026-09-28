'use client';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';
export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();
    return (<button onClick={toggleTheme} className={cn('p-2 rounded-lg transition-colors', 'hover:bg-gray-100 dark:hover:bg-gray-800', 'text-gray-600 dark:text-gray-400')} aria-label="Toggle theme">
      {theme === 'light' ? (<Moon className="w-5 h-5"/>) : (<Sun className="w-5 h-5"/>)}
    </button>);
}
