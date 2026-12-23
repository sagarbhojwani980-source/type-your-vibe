import BrandLogo from './BrandLogo.jsx';
import { forwardRef, useEffect, useLayoutEffect, useImperativeHandle, useRef, useState } from 'react';

let apiPromise;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise)
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT);
      };
      let script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
      script.onerror = () => reject(new Error('YouTube player API could not load.'));
      window.setTimeout(() => reject(new Error('YouTube player API timed out.')), 15000);
    });
  return apiPromise;
}

const YoutubePlayer = forwardRef(function YoutubePlayer(
  { videoId, className, onReady, onPlay, onPause, onEnded, onTimeUpdate, onDuration, onRates, onError },
  ref,
) {
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const pollRef = useRef(0);
  const [message, setMessage] = useState('Loading YouTube player…');
  const callbacks = useRef({}),
    pendingPlay = useRef(false),
    pendingSeek = useRef(null);
  useLayoutEffect(() => {
    callbacks.current = {
      onReady,
      onPlay,
      onPause,
      onEnded,
      onTimeUpdate,
      onDuration,
      onRates,
      onError,
    };
  });
  function seek(value) {
    const time = Math.max(0, Number(value) || 0);
    if (playerRef.current?.seekTo) playerRef.current.seekTo(time, true);
    else pendingSeek.current = time;
  }
  useImperativeHandle(
    ref,
    () => ({
      play: () => {
        if (playerRef.current?.playVideo) playerRef.current.playVideo();
        else pendingPlay.current = true;
        return Promise.resolve();
      },
      pause: () => {
        pendingPlay.current = false;
        playerRef.current?.pauseVideo?.();
      },
      seekTo: seek,
      get currentTime() {
        return playerRef.current?.getCurrentTime?.() || 0;
      },
      set currentTime(value) {
        seek(value);
      },
      get duration() {
        return playerRef.current?.getDuration?.() || 0;
      },
      get paused() {
        return playerRef.current?.getPlayerState?.() !== 1;
      },
      get volume() {
        return (playerRef.current?.getVolume?.() ?? 70) / 100;
      },
      set volume(value) {
        playerRef.current?.setVolume?.(Math.max(0, Math.min(100, value * 100)));
      },
      get playbackRate() {
        return playerRef.current?.getPlaybackRate?.() || 1;
      },
      set playbackRate(value) {
        if (playerRef.current?.getAvailablePlaybackRates?.().includes(Number(value)))
          playerRef.current.setPlaybackRate(Number(value));
      },
    }),
    [],
  );
  useEffect(() => {
    let cancelled = false;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !mountRef.current) return;
        playerRef.current = new YT.Player(mountRef.current, {
          width: '100%',
          height: '100%',
          videoId,
          playerVars: {
            controls: 1,
            playsinline: 1,
            rel: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              setMessage('');
              callbacks.current.onDuration?.(event.target.getDuration());
              callbacks.current.onRates?.(event.target.getAvailablePlaybackRates());
              callbacks.current.onReady?.(event.target);
              if (pendingSeek.current !== null) {
                event.target.seekTo(pendingSeek.current, true);
                pendingSeek.current = null;
              }
              if (pendingPlay.current) {
                event.target.playVideo();
                pendingPlay.current = false;
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              document.documentElement.classList.toggle(
                'music-playing',
                event.data === YT.PlayerState.PLAYING,
              );
              if (event.data === YT.PlayerState.PLAYING) {
                setMessage('');
                callbacks.current.onPlay?.();
                callbacks.current.onDuration?.(event.target.getDuration());
                callbacks.current.onRates?.(event.target.getAvailablePlaybackRates());
                window.clearInterval(pollRef.current);
                pollRef.current = window.setInterval(
                  () => callbacks.current.onTimeUpdate?.(event.target.getCurrentTime()),
                  250,
                );
              } else {
                window.clearInterval(pollRef.current);
                if (event.data === YT.PlayerState.PAUSED) callbacks.current.onPause?.();
                if (event.data === YT.PlayerState.ENDED) {
                  callbacks.current.onTimeUpdate?.(event.target.getDuration());
                  callbacks.current.onEnded?.();
                }
              }
            },
            onError: (event) => {
              if (cancelled) return;
              document.documentElement.classList.remove('music-playing');
              const descriptions = {
                2: 'Invalid YouTube video configuration.',
                5: 'This video cannot play in the embedded player.',
                100: 'This YouTube video is unavailable.',
                101: 'The owner has disabled embedded playback.',
                150: 'The owner has disabled embedded playback.',
              };
              const error = new Error(descriptions[event.data] || 'YouTube could not play this video.');
              window.clearInterval(pollRef.current);
              setMessage(error.message);
              callbacks.current.onError?.(error);
            },
          },
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setMessage(error.message);
          callbacks.current.onError?.(error);
        }
      });
    return () => {
      document.documentElement.classList.remove('music-playing');
      cancelled = true;
      pendingPlay.current = false;
      pendingSeek.current = null;
      window.clearInterval(pollRef.current);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [videoId]);
  return (
    <div className={className}>
      <div className="youtube-player-frame" ref={mountRef} />
      {message && (
        <div className="youtube-player-message" role="status">
          <BrandLogo loading={message.startsWith('Loading')} />
          {message}
          {!message.startsWith('Loading') && (
            <a
              href={'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId)}
              rel="noopener noreferrer"
              target="_blank"
            >
              Open on YouTube ↗
            </a>
          )}
        </div>
      )}
    </div>
  );
});

export default YoutubePlayer;
