import { useSyncExternalStore } from 'react';

function subscribe(listener) {
  window.addEventListener('hashchange', listener);
  window.addEventListener('popstate', listener);
  return () => {
    window.removeEventListener('hashchange', listener);
    window.removeEventListener('popstate', listener);
  };
}
const snapshot = () => window.location.hash;
export function useHashRoute() {
  return useSyncExternalStore(subscribe, snapshot, () => '');
}
export function navigateHash(hash) {
  if (window.location.hash !== hash) window.location.hash = hash;
}
