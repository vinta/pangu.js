export function debounce(func: () => void, delay: number, mustRunDelay: number) {
  let timer: number | null = null;
  let startTime: number | null = null;

  return () => {
    const currentTime = Date.now();
    if (timer) {
      clearTimeout(timer);
    }
    if (!startTime) {
      startTime = currentTime;
    }

    if (currentTime - startTime >= mustRunDelay) {
      func();
      startTime = currentTime;
    } else {
      timer = window.setTimeout(func, delay);
    }
  };
}

// Wait for videos to load before spacing to avoid layout shifts
// See: https://github.com/vinta/pangu.js/issues/117
export function waitForVideosToLoad(delayMs: number, onLoaded: () => void) {
  // Hidden players may never fire loadeddata. Only visible videos that are still loading can delay the page pass.
  const pending = Array.from(document.getElementsByTagName('video')).filter((video) => video.getClientRects().length > 0 && video.readyState < 3);
  let remaining = pending.length;
  if (remaining === 0) {
    setTimeout(onLoaded, delayMs);
    return;
  }

  // The last loadeddata event and the fallback can both schedule the page pass.
  let finished = false;
  const finish = () => {
    if (!finished) {
      finished = true;
      onLoaded();
    }
  };

  const onVideoLoaded = () => {
    remaining--;
    if (remaining === 0) {
      setTimeout(finish, delayMs);
    }
  };
  for (const video of pending) {
    video.addEventListener('loadeddata', onVideoLoaded, { once: true });
  }
  setTimeout(finish, delayMs + 5000);
}
