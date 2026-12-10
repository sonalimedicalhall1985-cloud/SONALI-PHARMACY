import type { AppLanguage } from '../types';
import { toLocaleDigits } from './formatters';

function playBellTone(audioCtx: AudioContext, freq: number, startTime: number, duration: number) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playChimeFallback(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    playBellTone(ctx, 659.25, now, 0.25); // E5
    playBellTone(ctx, 880.0, now + 0.22, 0.42); // A5
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context restrictions
  }
}

export function announceQueueCall(params: {
  serialNumber: number;
  patientName: string;
  doctorName: string;
  chamberRoom: string;
  language: AppLanguage;
  muted: boolean;
}): void {
  if (params.muted) return;

  playChimeFallback();

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const bnSerial = toLocaleDigits(params.serialNumber, 'bn');
    // Always prioritize Bangla voice announcement (bn-BD) per clinical waiting-room requirement
    const announcement = `সিরিয়াল নম্বর ${bnSerial}। রোগী ${params.patientName}। ${params.doctorName}-এর কক্ষে, ${params.chamberRoom}-এ আসুন।`;

    const utterance = new SpeechSynthesisUtterance(announcement);
    utterance.lang = 'bn-BD';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const banglaVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('bn-bd')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('bn'));

    if (banglaVoice) {
      utterance.voice = banglaVoice;
    }

    // Small delay so the gentle chime finishes cleanly before speech starts
    setTimeout(() => {
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback chime already played
      }
    }, 450);
  } catch {
    // Fallback chime already played
  }
}
