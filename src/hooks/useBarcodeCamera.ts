'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { createBarcodeReader } from '@/lib/barcodeClient';
import { isValidBarcode, normalizeBarcode } from '@/lib/matching';

export type CameraStatus = 'starting' | 'scanning' | 'error';

interface CameraState {
  status: CameraStatus;
  error: string | null;
  torchSupported: boolean;
  torchOn: boolean;
}

const INITIAL_STATE: CameraState = {
  status: 'starting',
  error: null,
  torchSupported: false,
  torchOn: false,
};

const SCAN_INTERVAL_MS = 180;

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Kameran käyttö estettiin. Salli kamera selaimen asetuksista tai syötä koodi käsin.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'Kameraa ei löytynyt. Syötä koodi käsin.';
  }
  if (name === 'NotReadableError') {
    return 'Kamera on toisen sovelluksen käytössä.';
  }
  return 'Kameran käynnistys epäonnistui. Syötä koodi käsin.';
}

interface CameraSessionHandlers {
  onReady: (track: MediaStreamTrack | null) => void;
  onError: (message: string) => void;
  onCode: (code: string) => void;
}

function startCameraSession(
  getVideo: () => HTMLVideoElement | null,
  handlers: CameraSessionHandlers
): () => void {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stream: MediaStream | null = null;

  const stop = () => {
    if (timer) clearTimeout(timer);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  };

  const fail = (message: string) => {
    if (!cancelled) handlers.onError(message);
  };

  const start = async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      fail('Kamera vaatii suojatun yhteyden. Syötä koodi käsin.');
      return;
    }

    try {
      const [reader, media] = await Promise.all([
        createBarcodeReader(),
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        }),
      ]);
      stream = media;
      const video = getVideo();
      if (cancelled || !video) {
        stop();
        return;
      }

      video.srcObject = media;
      await video.play();
      if (cancelled) return;
      handlers.onReady(media.getVideoTracks()[0] ?? null);

      const tick = async () => {
        if (cancelled) return;
        try {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const results = await reader.detect(video);
            const code = results
              .map(result => normalizeBarcode(result.rawValue))
              .find(isValidBarcode);
            if (code && !cancelled) {
              navigator.vibrate?.(60);
              stop();
              handlers.onCode(code);
              return;
            }
          }
        } catch {
          // A single failed frame is not fatal; keep scanning.
        }
        timer = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      void tick();
    } catch (error) {
      stop();
      fail(cameraErrorMessage(error));
    }
  };

  void start();
  return () => {
    cancelled = true;
    stop();
  };
}

export function useBarcodeCamera(
  videoRef: RefObject<HTMLVideoElement | null>,
  onCode: (code: string) => void
) {
  const [state, setState] = useState<CameraState>(INITIAL_STATE);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const handleCode = useEffectEvent(onCode);
  const handleReady = useEffectEvent((track: MediaStreamTrack | null) => {
    trackRef.current = track;
    const capabilities = track?.getCapabilities?.() as
      (MediaTrackCapabilities & { torch?: boolean }) | undefined;
    setState({
      status: 'scanning',
      error: null,
      torchSupported: Boolean(capabilities?.torch),
      torchOn: false,
    });
  });
  const handleError = useEffectEvent((message: string) => {
    setState(current => ({ ...current, status: 'error', error: message }));
  });

  useEffect(() => {
    const cleanup = startCameraSession(() => videoRef.current, {
      onReady: handleReady,
      onError: handleError,
      onCode: code => {
        trackRef.current = null;
        handleCode(code);
      },
    });
    return () => {
      trackRef.current = null;
      cleanup();
    };
  }, [videoRef]);

  const toggleTorch = async () => {
    const track = trackRef.current;
    if (!track) return;
    const next = !state.torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setState(current => ({ ...current, torchOn: next }));
    } catch {
      setState(current => ({ ...current, torchSupported: false }));
    }
  };

  return { ...state, toggleTorch };
}
