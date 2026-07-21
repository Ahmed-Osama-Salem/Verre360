/**
 * Verre Assistant speech — plays bundled neural voice clips (Microsoft Ava).
 * No device TTS settings, no runtime network. Same audio on iOS and Android.
 */
import SoundPlayer from 'react-native-sound-player';

export type AssistantClip = 'greeting' | 'step1' | 'step2';

const CLIPS: Record<AssistantClip, number> = {
  greeting: require('../Assets/assistant/greeting.mp3'),
  step1: require('../Assets/assistant/step1.mp3'),
  step2: require('../Assets/assistant/step2.mp3'),
};

/** Bumped on stop() so an in-flight playlist won't continue after cancel. */
let playGeneration = 0;

function waitForFinishedPlaying(): Promise<void> {
  return new Promise(resolve => {
    const sub = SoundPlayer.addEventListener('FinishedPlaying', () => {
      sub.remove();
      resolve();
    });
  });
}

async function playClip(clip: AssistantClip, generation: number): Promise<void> {
  if (generation !== playGeneration) {
    return;
  }
  const finished = waitForFinishedPlaying();
  try {
    SoundPlayer.setSpeaker(true);
  } catch {
    // Android has no setSpeaker — ignore.
  }
  SoundPlayer.playAsset(CLIPS[clip]);
  await finished;
}

export const assistantTts = {
  /**
   * Play one or more coaching clips in order.
   * Step 1: `['greeting', 'step1']` · Step 2: `['step2']`
   */
  async speak(clips: AssistantClip | AssistantClip[]): Promise<void> {
    const playlist = Array.isArray(clips) ? clips : [clips];
    if (playlist.length === 0) {
      return;
    }

    const generation = ++playGeneration;
    try {
      SoundPlayer.stop();
    } catch {
      // nothing playing
    }

    // Brief yield so the native player finishes stop before the next load.
    await new Promise<void>(resolve => setTimeout(resolve, 40));
    if (generation !== playGeneration) {
      return;
    }

    for (const clip of playlist) {
      if (generation !== playGeneration) {
        return;
      }
      try {
        await playClip(clip, generation);
      } catch (error) {
        if (__DEV__) {
          console.warn(`[assistantTts] play ${clip} failed`, error);
        }
        return;
      }
    }
  },

  stop(): void {
    playGeneration += 1;
    try {
      SoundPlayer.stop();
    } catch {
      // nothing playing
    }
  },
};
