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

const convertedCache = new Map<string, Promise<string>>();

function convertHeic(url: string): Promise<string> {
  let cached = convertedCache.get(url);
  if (!cached) {
    cached = (async () => {
      const response = await fetch(url);
      const blob = await response.blob();
      const { heicTo } = await import("heic-to");
      const jpeg = await heicTo({ blob, type: "image/jpeg", quality: 0.9 });
      return URL.createObjectURL(jpeg);
    })();
    convertedCache.set(url, cached);
  }
  return cached;
}

/**
 * HEIC 静态图的可显示地址：浏览器能原生显示（Safari）就用原图，
 * 显示不了（Chrome 等）就转 JPEG。主图和模糊背景共用同一份转换结果，
 * 不然背景直接用 HEIC 原图在 Chrome 里是白的。
 */
export function useHeicDisplaySrc(photo: IPhotosetItem | undefined): string | undefined {
  const [src, setSrc] = useState(photo?.url);
  useEffect(() => {
    setSrc(photo?.url);
    if (!photo || !isHeic(photo)) return;
    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {};
    probe.onerror = () => {
      convertHeic(photo.url)
        .then((objectUrl) => {
          if (!cancelled) setSrc(objectUrl);
        })
        .catch(() => {});
    };
    probe.src = photo.url;
    return () => {
      cancelled = true;
    };
  }, [photo?.url, photo?.name]);
  return src;
}

/**
 * Live Photo 展示：静态图打底，悬停（桌面）或长按（触屏）播放配对视频，
 * 松开回到静态图，和 iOS 相册的手感一致。
 *
 * 兼容性：
 * - 静态图是 HEIC 时，Chrome 等浏览器显示不了，img 报错后用 heic-to（新版 libheif，旧的 heic2any 解不了新 iPhone 的 HEIC）
 *   在浏览器里转成 JPEG 再显示（动态加载，不进首屏包）。
 * - 配对视频是 MOV（HEVC），Safari 能播，Chrome 多半不能；
 *   播不了就保持静态图，不报错、不白屏。以后后端生成 MP4 派生文件可彻底解决。
 */
export default function LivePhoto({ photo, className, fit = "contain", showBadge = true }: IProps) {
  const displaySrc = useHeicDisplaySrc(photo);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pressStartRef = useRef(0);

  useEffect(() => {
    setVideoError(false);
    setPlaying(false);
  }, [photo.url, photo.pairedVideoUrl]);

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    // 之前失败过也重试：Safari 首次悬停时视频可能还没加载好，
    // 一次 play() 被拒不该把动效永久关掉
    setVideoError(false);
    if (video.readyState >= 1) video.currentTime = 0;
    video
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, []);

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
          preload="auto"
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
