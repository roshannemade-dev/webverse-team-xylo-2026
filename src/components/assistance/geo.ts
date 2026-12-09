// GPS capture + reverse geocoding for the assistance module.
// Note: Google offers no keyless geocoding endpoint, so the address TEXT is
// resolved with OpenStreetMap Nominatim (called from the user's browser).
// Map previews and links elsewhere in the UI use keyless Google Maps embeds.
// Nominatim fair-use: fine at demo scale (one request per button tap).

import { useCallback, useState } from 'react';

export type GpsCoords = { lat: number; lng: number };

/** Build a short, readable address string from coordinates (or null). */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const a = data?.address ?? {};
    const line1 = [a.house_number, a.road].filter(Boolean).join(' ').trim();
    const locality = a.neighbourhood || a.suburb || a.quarter || a.hamlet || '';
    const city = a.city || a.town || a.village || a.municipality || a.county || '';
    const place = [locality, city].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(', ');
    const parts = [line1, [place, a.postcode].filter(Boolean).join(' ')].filter(Boolean);
    const result = parts.join(', ').trim();
    return result || data?.display_name || null;
  } catch {
    return null;
  }
}

/**
 * Shared GPS capture hook.
 * capture(onAddress) — gets the device position, stores coords, and (when the
 * address lookup succeeds) passes a human-readable address back so the form
 * can fill the text field automatically. On any failure the field simply
 * stays manual and the coordinates are still attached.
 */
export function useGpsCapture() {
  const [coords, setCoords] = useState<GpsCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const capture = useCallback((onAddress?: (address: string) => void) => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported in this browser — type the address instead.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setLocating(false);
        const address = await reverseGeocode(lat, lng);
        if (address && onAddress) {
          onAddress(address);
        } else if (!address) {
          setError('GPS captured, but the address lookup failed — coordinates are attached instead. You can edit the field.');
        }
      },
      () => {
        setError('Location permission denied or unavailable — you can type the address instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const reset = useCallback(() => {
    setCoords(null);
    setError('');
  }, []);

  return { coords, locating, error, capture, reset };
}

/**
 * Live-location watcher for transport requests.
 * start() begins watching the device position and calls onUpdate for every
 * reading (and for the first one immediately). stop() clears the watch.
 * If geolocation is unavailable or denied, onError receives a message.
 */
export function useLiveLocation() {
  const [watching, setWatching] = useState(false);
  const [latest, setLatest] = useState<GpsCoords | null>(null);
  const [error, setError] = useState('');

  const stop = useCallback(() => {
    setWatching(false);
  }, []);

  const start = useCallback((onUpdate: (coords: GpsCoords) => void, onError?: (message: string) => void) => {
    if (!('geolocation' in navigator)) {
      const message = 'Live location is not supported in this browser — type the address instead.';
      setError(message);
      onError?.(message);
      return;
    }
    setError('');
    setWatching(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLatest(coords);
        onUpdate(coords);
      },
      () => {
        const message = 'Live location permission denied — the responder can still use the hospital address.';
        setError(message);
        setWatching(false);
        onError?.(message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  return { watching, latest, error, start, stop };
}
