const FRAME_RATE = 24;
const STARTUP_GRACE_MS = 8000;

export function connectJourneyMedia(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  source: string,
  onFrame: (time: number) => void,
  onFallback: () => void,
) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    onFallback();
    return { seek() {}, dispose() {} };
  }
  const drawing = context;
  let targetFrame = 0;
  let drawnFrame = -1;
  let inFlight: number | undefined;
  let scheduled = 0;
  let deadline: number | undefined;
  let stopped = false;

  function stop() {
    stopped = true;
    window.cancelAnimationFrame(scheduled);
    window.clearTimeout(deadline);
    video.removeEventListener('loadedmetadata', prepare);
    video.removeEventListener('loadeddata', schedule);
    video.removeEventListener('seeked', complete);
    video.removeEventListener('error', fail);
    video.removeAttribute('src');
    video.load();
  }

  function fail() {
    stop();
    onFallback();
  }

  function watchForStall() {
    deadline ??= window.setTimeout(fail, STARTUP_GRACE_MS);
  }

  function prepare() {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    schedule();
  }

  function paint(frame: number) {
    try {
      drawing.drawImage(video, 0, 0);
    } catch {
      fail();
      return;
    }
    drawnFrame = frame;
    window.clearTimeout(deadline);
    deadline = undefined;
    onFrame(frame / FRAME_RATE);
  }

  function complete() {
    if (stopped || inFlight === undefined) return;
    const frame = inFlight;
    inFlight = undefined;
    // Hold the previous picture if a large scroll jump has already passed this seek.
    if (Math.abs(targetFrame - frame) <= 6 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      paint(frame);
    }
    schedule();
  }

  function advance() {
    scheduled = 0;
    if (stopped || inFlight !== undefined || !Number.isFinite(video.duration)) return;

    const lastFrame = Math.ceil(video.duration * FRAME_RATE - 0.001) - 1;
    const frame = Math.min(targetFrame, lastFrame);
    if (frame === drawnFrame) return;

    const timestamp = frame / FRAME_RATE;
    if (Math.abs(video.currentTime - timestamp) < 0.012) {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) paint(frame);
      return;
    }

    watchForStall();
    inFlight = frame;
    try {
      video.currentTime = timestamp;
    } catch {
      fail();
    }
  }

  function schedule() {
    if (!scheduled && !stopped) scheduled = window.requestAnimationFrame(advance);
  }

  video.addEventListener('loadedmetadata', prepare);
  video.addEventListener('loadeddata', schedule);
  video.addEventListener('seeked', complete);
  video.addEventListener('error', fail);
  watchForStall();
  video.src = source;
  video.load();

  return {
    seek(time: number) {
      targetFrame = Math.max(0, Math.floor(time * FRAME_RATE + 0.001));
      schedule();
    },
    dispose() {
      if (!stopped) stop();
    },
  };
}
