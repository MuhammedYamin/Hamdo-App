import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();


export function navigate(name: string, params?: object) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
}


export function navigateToAudioPlayer(surah?: any, reciter?: any) {
  if (!surah || typeof surah.number !== 'number') {
    console.log('[NavService] navigateToAudioPlayer skipped — invalid surah');
    return;
  }
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', {
      screen: 'Home',
      params: {
        screen: 'Quran',
        params: {
          screen: 'AudioPlayer',
          params: { surah, reciter },
        },
      },
    });
  }
}
