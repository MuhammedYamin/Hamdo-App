import { storage } from '../utils/storage';
import { Persister } from '@tanstack/react-query-persist-client';

export const mmkvPersister: Persister = {
  persistClient: async (client) => {
    // MMKV only stores strings/numbers/booleans, so we stringify the whole client cache
    storage.set('react-query-cache', JSON.stringify(client));
  },
  restoreClient: async () => {
    const cache = storage.getString('react-query-cache');
    return cache ? JSON.parse(cache) : undefined;
  },
  removeClient: async () => {
    storage.set('react-query-cache', "");
  },
};
