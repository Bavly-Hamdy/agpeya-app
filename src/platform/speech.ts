import { registerPlugin } from '@capacitor/core';

/**
 * القراءة الصوتية: صوت الجهاز نفسه (TTS) من غير أي ملفات صوتية أو إنترنت.
 * على أندرويد بننادي بلجن صغير جوّه التطبيق، وعلى المتصفح بنرجع لـ
 * speechSynthesis عشان المعاينة على الكمبيوتر تشتغل.
 */

interface AgpeyaNativePlugin {
  speak(options: { text: string; rate?: number }): Promise<{ started: boolean }>;
  stop(): Promise<void>;
  addListener(
    eventName: 'speechDone',
    listener: () => void,
  ): Promise<{ remove: () => Promise<void> }>;
}

const Native = registerPlugin<AgpeyaNativePlugin>('AgpeyaNative');

function isNative(): boolean {
  const capacitor = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

export type SpeechResult = 'started' | 'unsupported' | 'failed';

/** بيبدأ القراءة الصوتية للنص، وبيرجّع هل بدأت فعلًا. */
export async function speak(text: string, onDone?: () => void): Promise<SpeechResult> {
  const trimmed = text.trim();
  if (!trimmed) return 'failed';

  if (isNative()) {
    try {
      if (onDone) {
        const handle = await Native.addListener('speechDone', () => {
          onDone();
          void handle.remove();
        });
      }
      const result = await Native.speak({ text: trimmed, rate: 0.95 });
      return result?.started === false ? 'failed' : 'started';
    } catch {
      return 'failed';
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return 'unsupported';
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'ar-EG';
    utterance.rate = 0.95;
    const arabic = synth.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('ar'));
    if (arabic) utterance.voice = arabic;
    if (onDone) {
      utterance.onend = () => onDone();
      utterance.onerror = () => onDone();
    }
    synth.speak(utterance);
    return 'started';
  } catch {
    return 'failed';
  }
}

/** بيوقف القراءة فورًا. */
export async function stopSpeaking(): Promise<void> {
  if (isNative()) {
    try {
      await Native.stop();
    } catch {
      // الجهاز مش مسامح؛ مفيش حاجة نعملها.
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
