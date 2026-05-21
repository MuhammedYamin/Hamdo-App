// Custom hook to manage counter (tasbih) settings with auto-saving to storage 

import { useEffect, useState } from 'react';
import {
  getCounter,
  saveCounter,
  getTheme,
  saveTheme,
  getAdhkar,
  saveAdhkar,
  getSoundEnabled,
  saveSoundEnabled,
} from '../utils/storage'; // adjust path

export const useSettings = (themes: any[], adhkarList: any[]) => {
  const [count, setCount] = useState(0);
  const [theme, setTheme] = useState<any>(themes[0]);
  const [adhkar, setAdhkar] = useState<any>(adhkarList[0]);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    setCount(getCounter());

    const savedTheme = getTheme();
    if (savedTheme) setTheme(savedTheme);

    const savedAdhkar = getAdhkar();
    if (savedAdhkar) setAdhkar(savedAdhkar);

    setSoundEnabled(getSoundEnabled());
  }, []);

  useEffect(() => {
    saveCounter(count);
  }, [count]);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveAdhkar(adhkar);
  }, [adhkar]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  return {
    count,
    setCount,
    theme,
    setTheme,
    adhkar,
    setAdhkar,
    soundEnabled,
    setSoundEnabled,
  };
};