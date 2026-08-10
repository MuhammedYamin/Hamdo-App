export type AuthStackParamList = {
    Onboarding: undefined;
    Login: undefined;
    Register: undefined;
    Otp: undefined;
};

// The Root Navigator needs to know if we are in Auth or Main
export type RootStackParamList = {
    AuthFlow: undefined;
    MainTabs: undefined;
};

export type MainTabParamList = {
    Home: undefined;
    Emadrasa: undefined;
    Shop: undefined;
    Profile: undefined;
}

export type HomeStackParamList = {
    HomeMain: undefined;
    Qibla: undefined;
    Kithab: undefined;
    Prayer: undefined;
    Counter: undefined;
    Calender:undefined;
    Quran: undefined;
};

export type ProfileStackParamList = {
    ProfileMain: undefined;
    Settings: undefined;
    EditProfile: { userId: string };
    About: undefined;
    Terms: undefined;
    Privacy: undefined;
};

export type EmadrasaStackParamList = {
    EmadrasaMain: undefined;
}

export type QuranStackParamList = {
  QuranHome: undefined;
  QuranReader: {
    mode: 'surah' | 'juz' | 'page'; // Explicitly tells the service what to query
    targetId: number;               // The targeting DB structural database ID
  };
  QuranSearch: undefined;
  AudioPlayer: {
      surah?: any;
      reciter?: any;
    } | undefined;
};
