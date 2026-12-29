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

export function isHeic(photo: IPhotosetItem): boolean {
  return /\.(heic|heif)(\?|$)/i.test(photo.url) || /\.(heic|heif)$/i.test(photo.name ?? "");
}

/**
 * 配对视频地址：优先用数据里存的 pairedVideoUrl；
 * 没有就按同名规则推导（IMG_7030.heic -> IMG_7030.mov），
 * App 上传时图片和视频强制同主文件名。推导错了视频加载失败会自动隐藏。
 */
export function pairedVideoSrc(photo: IPhotosetItem): string | undefined {
  if (photo.pairedVideoUrl) return photo.pairedVideoUrl;
  if (/\.(heic|heif)(\?|$)/i.test(photo.url)) {
    return photo.url.replace(/\.(heic|heif)(\?|$)/i, ".mov$2");
  }
  return undefined;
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
/**
 * OSS 图片处理直出 JPG：服务端转好、CDN 缓存，比浏览器里下载 2MB HEIC
 * 再用 wasm 解码快得多。只对自家 OSS 域名用，其他地址走原图/本地转换。
 */
export function ossJpegSrc(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith(".oss.200011.net") && parsed.hostname !== "blog.oss.200011.net") {
      return undefined;
    }
    parsed.searchParams.set("x-oss-process", "image/resize,w_1600/format,jpg");
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function useHeicDisplaySrc(photo: IPhotosetItem | undefined): string | undefined {
  const [src, setSrc] = useState(photo?.url);
  useEffect(() => {
    if (!photo || !isHeic(photo)) {
      setSrc(photo?.url);
      return;
    }
    const processed = ossJpegSrc(photo.url);
    setSrc(processed ?? photo.url);
    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {};
    probe.onerror = () => {
      // OSS 处理失败或浏览器连原图也显示不了时，退回本地转换
      convertHeic(photo.url)
        .then((objectUrl) => {
          if (!cancelled) setSrc(objectUrl);
        })
        .catch(() => {});
    };
    probe.src = processed ?? photo.url;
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
  const videoSrc = pairedVideoSrc(photo);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [preloadVideo, setPreloadVideo] = useState(false);
  const pressStartRef = useRef(0);

  useEffect(() => {
    setVideoError(false);
    setPlaying(false);
    setVideoLoading(false);
    setPreloadVideo(false);
  }, [photo.url, photo.pairedVideoUrl]);

  // 预加载：卡片快进视口时就把配对视频拉下来，悬停/长按时直接播，
  // 不用等加载。离得远的卡片不拉，省流量。
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !videoSrc) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPreloadVideo(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [videoSrc]);

  useEffect(() => {
    if (preloadVideo) videoRef.current?.load();
  }, [preloadVideo]);

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    // 之前失败过也重试：Safari 首次悬停时视频可能还没加载好，
    // 一次 play() 被拒不该把动效永久关掉
    if (videoError) video.load();
    setVideoError(false);
    if (video.readyState < 3) setVideoLoading(true);
    if (video.readyState >= 1) video.currentTime = 0;
    video
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        setPlaying(false);
        setVideoLoading(false);
      });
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
      ref={containerRef}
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
      {videoSrc ? (
        <video
          ref={videoRef}
          src={videoSrc}
          poster={displaySrc}
          muted
          loop
          playsInline
          preload={preloadVideo ? "auto" : "metadata"}
          onWaiting={() => setVideoLoading(true)}
          onCanPlay={() => setVideoLoading(false)}
          onPlaying={() => setVideoLoading(false)}
          onError={() => {
            setVideoError(true);
            setVideoLoading(false);
          }}
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-200",
            fitClass,
            playing ? "opacity-100" : "opacity-0"
          )}
        />
      ) : null}
      {showBadge && videoSrc ? (
        <button
          type="button"
          aria-label={playing ? "停止播放实况" : "播放实况"}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (playing) stopPlayback();
            else startPlayback();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute right-3 bottom-8 z-10 flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm transition-colors hover:bg-black/65"
        >
          {videoLoading ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <span className={cn("h-1.5 w-1.5 rounded-full bg-white", playing && "animate-pulse")} />
          )}
          LIVE
        </button>
      ) : null}
    </div>
  );
}
