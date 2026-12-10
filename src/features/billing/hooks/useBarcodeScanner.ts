import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';

export function useBarcodeScanner(onDetected: (code: string) => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const stopScan = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.stop();
      controlsRef.current = null;
    }
    setIsScanning(false);
  }, []);

  const startScan = useCallback(async () => {
    setScanError(null);
    setIsScanning(true);
    try {
      const reader = new BrowserMultiFormatReader();
      if (!videoRef.current) {
        setIsScanning(false);
        setScanError('camera_unavailable');
        return;
      }
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (result) {
            const text = result.getText().trim();
            if (text) {
              onDetectedRef.current(text);
              stopScan();
            }
          }
        }
      );
      controlsRef.current = controls;
    } catch {
      setIsScanning(false);
      setScanError('camera_unavailable');
    }
  }, [stopScan]);

  useEffect(() => {
    return () => {
      if (controlsRef.current) {
        controlsRef.current.stop();
      }
    };
  }, []);

  return { videoRef, isScanning, scanError, startScan, stopScan, clearScanError: () => setScanError(null) };
}
