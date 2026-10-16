export type AuthStackParamList = {
    Onboarding: undefined;
    Login: undefined;
    Register: undefined;
    Otp: undefined;
};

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
  Prayer: undefined;
  Counter: undefined;
  Calender:undefined;
  Quran: undefined;
  Kitab: undefined;
  Ilm: undefined;
  };

export type ProfileStackParamList = {
  ProfileMain: undefined;
  Settings: undefined;
  EditProfile: undefined;
  About: undefined;
  Terms: undefined;
  Privacy: undefined;
  OtpVerification: undefined
  QuranReader: { mode: 'surah' | 'juz' | 'page'; targetId: number };
  KitabReader: { kitabId: string; title?: string };
  Khatam: undefined;
};

export type QaStackParamList = {
  QaHome: undefined;
  QaAsk: undefined;
  QaQuestionDetail: { id: string };
  QaMyQuestions: undefined;
  // Scholar-only, added later:
  // QaScholarQueue: undefined;
  // QaAnswerComposer: { questionId: string };
  // QaMyAnswers: undefined;
  // Private chat, added later:
  // QaChatList: undefined;
  // QaChat: { scholarId: string; threadId?: string };
};

export type EmadrasaStackParamList = {
  EmadrasaMain: undefined;
  Qa: undefined;
};

export type QuranStackParamList = {
  QuranHome: undefined;
  QuranReader: {
    mode: 'surah' | 'juz' | 'page';
    targetId: number;
  };
  QuranSearch: undefined;
  AudioPlayer: {
      surah?: any;
      reciter?: any;
    } | undefined;
};

export type KitabStackParamList = {
  KitabHome: undefined;
  KitabReader: undefined;
}

export type IlmStackParamList = {
  IlmHome: undefined;
  IlmReader: { slug: string };
};
