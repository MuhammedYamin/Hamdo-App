import React, { createContext, useContext, useState, ReactNode } from "react";
import { Reciter, RECITERS } from "../utils/quranAudio";

interface AudioContextType {
  currentlyPlayingSurah: any | null;
  setCurrentlyPlayingSurah: (surah: any | null) => void;
  selectedReciter: Reciter;
  setSelectedReciter: (reciter: Reciter) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  const [currentlyPlayingSurah, setCurrentlyPlayingSurah] = useState<any | null>(null);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(RECITERS[0]);

  return (
    <AudioContext.Provider
      value={{
        currentlyPlayingSurah,
        setCurrentlyPlayingSurah,
        selectedReciter,
        setSelectedReciter,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudioContext = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudioContext must be used within an AudioProvider");
  }
  return context;
};
