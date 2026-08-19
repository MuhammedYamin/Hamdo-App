// utils/network.ts
import NetInfo from '@react-native-community/netinfo';
import { Alert, Platform, ToastAndroid } from 'react-native';

/** Checks if the device has an active internet connection */
export async function isNetworkConnected(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}

/** Shows a user-friendly toast/alert message when offline */
export function showOfflineToast(
  message = 'No internet connection. Please check your network to play audio.'
) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert('No Connection', message, [{ text: 'OK' }]);
  }
}
