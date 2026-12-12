import { useEffect, useRef, useState, type JSX } from "react";
import type { ProjectMedia as ProjectMediaData } from "../data/projects";
import styles from "../styles/work.module.scss";
import { useDeferredMedia, type MediaLoadingMode } from "./useDeferredMedia";

type ProjectMediaProps = {
  media: ProjectMediaData;
  interactive: boolean;
  loadingMode: MediaLoadingMode;
  /**
   * Start the video as soon as it is shown (muted and looped). People who ask
   * for reduced motion keep the still poster, and hover or focus plays it.
   */
  autoPlay?: boolean;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function ProjectMedia(props: ProjectMediaProps): JSX.Element {
  return <ProjectMediaInstance key={props.media.src} {...props} />;
}

function ProjectMediaInstance({
  media,
  interactive,
  loadingMode,
  autoPlay = false,
}: ProjectMediaProps): JSX.Element {
  const containerRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cleanupInteractionsRef = useRef<(() => void) | null>(null);
  const [autoPlaying] = useState(
    () => autoPlay && media.kind === "video" && !prefersReducedMotion(),
  );
  // Hover and focus only start playback when the video does not play by itself.
  const hoverPlay = interactive && !autoPlaying;
  const playRequestedRef = useRef(autoPlaying);
  const [imageFailed, setImageFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const { active, activate } = useDeferredMedia({
    containerRef,
    enabled: media.kind === "video" && !videoFailed,
    eager: media.kind === "video" && loadingMode === "eager",
  });

  useEffect(() => {
    const video = videoRef.current;
    if (
      media.kind === "video"
      && active
      && !videoFailed
      && video
      && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      setVideoLoaded(true);
    }
  }, [active, media.kind, videoFailed]);

  useEffect(() => {
    const container = containerRef.current;
    let video = videoRef.current;

    if (
      media.kind !== "video"
      || !hoverPlay
      || videoFailed
      || !container
      || !video
    ) {
      return;
    }

    const target = container.closest("a") ?? container;
    const play = () => {
      playRequestedRef.current = true;
      activate();
      if (active) {
        video?.play()?.catch(() => {});
      }
    };
    const reset = () => {
      playRequestedRef.current = false;
      if (!video) return;
      video.pause();
      video.currentTime = 0;
    };
    let cleaned = false;

    const cleanupInteractions = () => {
      if (cleaned) return;
      cleaned = true;
      target.removeEventListener("mouseenter", play);
      target.removeEventListener("mouseleave", reset);
      target.removeEventListener("focus", play);
      target.removeEventListener("blur", reset);
      video = null;
      if (cleanupInteractionsRef.current === cleanupInteractions) {
        cleanupInteractionsRef.current = null;
      }
    };

    target.addEventListener("mouseenter", play);
    target.addEventListener("mouseleave", reset);
    target.addEventListener("focus", play);
    target.addEventListener("blur", reset);
    cleanupInteractionsRef.current = cleanupInteractions;

    return cleanupInteractions;
  }, [activate, active, hoverPlay, media.kind, videoFailed]);

  useEffect(() => {
    const video = videoRef.current;
    if (!active || !playRequestedRef.current || !video || videoFailed) return;
    video.play()?.catch(() => {});
  }, [active, videoFailed]);

  if (media.kind === "image") {
    if (imageFailed) {
      return (
        <span className={`${styles.media} ${styles.mediaFallback}`} ref={containerRef}>
          {media.alt}
        </span>
      );
    }

    return (
      <span className={styles.media} ref={containerRef}>
        <img
          alt={media.alt}
          decoding="async"
          loading={loadingMode === "eager" ? "eager" : "lazy"}
          onError={() => setImageFailed(true)}
          src={media.src}
        />
      </span>
    );
  }

  const showVideo = videoLoaded && !videoFailed;
  const showFallback = posterFailed && !showVideo;
  const standaloneInteraction = hoverPlay
    && loadingMode === "eager"
    && !videoFailed;
  const handleVideoError = () => {
    playRequestedRef.current = false;
    cleanupInteractionsRef.current?.();
    setVideoLoaded(false);
    setVideoFailed(true);
  };

  return (
    <span
      aria-label={standaloneInteraction ? `${media.alt} video preview` : undefined}
      className={`${styles.media} ${showFallback ? styles.mediaFallback : ""}`}
      ref={containerRef}
      role={standaloneInteraction ? "group" : undefined}
      tabIndex={standaloneInteraction ? 0 : undefined}
    >
      {!posterFailed && (
        <img
          alt={media.alt}
          className={`${styles.mediaPoster} ${
            showVideo ? styles.mediaPosterHidden : ""
          }`}
          decoding="async"
          loading={loadingMode === "eager" ? "eager" : "lazy"}
          onError={() => setPosterFailed(true)}
          src={media.posterSrc}
        />
      )}
      {showFallback && media.alt}
      <video
        aria-label={media.alt}
        className={`${styles.mediaVideo} ${
          showVideo ? styles.mediaVideoLoaded : ""
        }`}
        loop
        muted
        onError={handleVideoError}
        onLoadedData={() => {
          if (!videoFailed) setVideoLoaded(true);
        }}
        playsInline
        preload={active ? "metadata" : "none"}
        ref={videoRef}
        src={active ? media.src : undefined}
      />
    </span>
  );
}
