import { useEffect, useState } from 'react';
import Welcome from './Welcome';

type Theme = 'dark' | 'light';

export default function App() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('unbrew.theme') as Theme) ?? 'dark',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('unbrew.theme', theme);
  }, [theme]);

  return <Welcome theme={theme} onSetTheme={setTheme} />;
}
