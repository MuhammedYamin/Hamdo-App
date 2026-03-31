import Reactotron from 'reactotron-react-native';
import mmkvPlugin from 'reactotron-react-native-mmkv';
import { mmkv } from '../utils/storage'; 

declare global {
  interface Console {
    tron: typeof Reactotron;
  }
}

if (__DEV__) {
  Reactotron
    .configure({
      name: 'Hamdoapp',
      host: '192.168.1.4', 
    })
    .useReactNative({
      asyncStorage: false, 
      networking: true,
    })
    // FIX: 'as any' bypasses the PluginCreator/ReactotronCore mismatch
    .use(mmkvPlugin({ storage: mmkv }) as any) 
    .connect();

  // FIX: Reactotron doesn't have a '.connected' property on the main export.
  // We use .clear() safely with optional chaining.
  Reactotron.clear?.();

  console.tron = Reactotron;
}

export default Reactotron;