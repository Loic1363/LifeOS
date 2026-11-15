export function playPronunciation(audioUrl: string): void {
  const audio = new Audio(audioUrl);
  void audio.play().catch((failure: unknown) => {
    console.warn(`The pronunciation could not be played: ${String(failure)}`);
  });
}
