import { useSyncExternalStore } from 'react';

// The Christmas offer closes at 11 PM on 25 December 2026, Sri Lanka time,
// wherever the visitor is. Add ?christmas to the URL to preview it afterwards.
export const OFFER_ENDS = Date.parse('2026-12-25T23:00:00+05:30');

const LONGEST_TIMEOUT = 2 ** 31 - 1;

export function isOfferActive() {
  return (
    Date.now() < OFFER_ENDS || new URLSearchParams(window.location.search).has('christmas')
  );
}

// Re-check at the closing time, so a page left open drops the offer too
function subscribe(onChange) {
  const wait = OFFER_ENDS - Date.now();
  if (wait <= 0) return () => {};
  const timer = setTimeout(onChange, Math.min(wait + 50, LONGEST_TIMEOUT));
  return () => clearTimeout(timer);
}

export function useOfferActive() {
  return useSyncExternalStore(subscribe, isOfferActive, () => false);
}
