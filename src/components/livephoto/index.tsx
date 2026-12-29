"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface IProps {
  photo: IPhotosetItem;
  className?: string;
  /** cover 用于瀑布流卡片，contain 用于沉浸流/详情 */
  fit?: "cover" | "contain";
  showBadge?: boolean;
}

function isHeic(photo: IPhotosetItem): boolean {
  return /\.(heic|heif)(\?|$)/i.test(photo.url) || /\.(heic|heif)$/i.test(photo.name ?? "");
}

/**
 * Live Photo 展示：静态图打底，悬停（桌面）或长按（触屏）播放配对视频，
 * 松开回到静态图，和 iOS 相册的手感一致。
 *
 * 兼容性：
 * - 静态图是 HEIC 时，Chrome 等浏览器显示不了，img 报错后用 heic2any
 *   在浏览器里转成 JPEG 再显示（动态加载，不进首屏包）。
 * - 配对视频是 MOV（HEVC），Safari 能播，Chrome 多半不能；
 *   播不了就保持静态图，不报错、不白屏。以后后端生成 MP4 派生文件可彻底解决。
 */
export default function LivePhoto({ photo, className, fit = "contain", showBadge = true }: IProps) {
  const [displaySrc, setDisplaySrc] = useState(photo.url);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pressStartRef = useRef(0);
  const convertedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setDisplaySrc(photo.url);
    setVideoError(false);
    setPlaying(false);
  }, [photo.url, photo.pairedVideoUrl]);

  useEffect(
    () => () => {
      if (convertedUrlRef.current) URL.revokeObjectURL(convertedUrlRef.current);
    },
    []
  );

  const handleImageError = useCallback(async () => {
    if (!isHeic(photo) || convertedUrlRef.current) return;
    try {
      const response = await fetch(photo.url);
      const blob = await response.blob();
      const heic2any = (await import("heic2any")).default;
      const converted = await heic2any({ blob, toType: "image/jpeg", quality: 0.9 });
      const jpeg = Array.isArray(converted) ? converted[0] : converted;
      const objectUrl = URL.createObjectURL(jpeg);
      convertedUrlRef.current = objectUrl;
      setDisplaySrc(objectUrl);
    } catch {
      // 转不了就留着原图，Safari 等支持 HEIC 的浏览器仍能看
    }
  }, [photo]);

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoError) return;
    video.currentTime = 0;
    video
      .play()
      .then(() => setPlaying(true))
      .catch(() => setVideoError(true));
  }, [videoError]);

  const stopPlayback = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    setPlaying(false);
  }, []);

  const fitClass = fit === "cover" ? "object-cover" : "object-contain";

  return (
    <div
      className={cn("relative h-full w-full select-none overflow-hidden", className)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") startPlayback();
      }}
      onPointerLeave={stopPlayback}
      onPointerDown={(event) => {
        pressStartRef.current = Date.now();
        if (event.pointerType !== "mouse") startPlayback();
      }}
      onPointerUp={stopPlayback}
      onPointerCancel={stopPlayback}
      onContextMenu={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        // 长按播放后松手不触发外层链接跳转
        if (Date.now() - pressStartRef.current > 350) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      style={{ touchAction: "pan-y", WebkitTouchCallout: "none" }}
    >
      <img
        src={displaySrc}
        alt={photo.name ?? "实况照片"}
        draggable={false}
        onError={handleImageError}
        className={cn("absolute inset-0 h-full w-full", fitClass)}
      />
      {photo.pairedVideoUrl && !videoError ? (
        <video
          ref={videoRef}
          src={photo.pairedVideoUrl}
          poster={displaySrc}
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoError(true)}
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-200",
            fitClass,
            playing ? "opacity-100" : "opacity-0"
          )}
        />
      ) : null}
      {showBadge && photo.pairedVideoUrl ? (
        <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
          <span className={cn("h-1.5 w-1.5 rounded-full bg-white", playing && "animate-pulse")} />
          LIVE
        </span>
      ) : null}
    </div>
  );
}
