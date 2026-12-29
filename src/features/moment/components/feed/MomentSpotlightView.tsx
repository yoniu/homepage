"use client";

import { useEffect, useMemo } from 'react';

import { useStateContext as useMomentStateContext } from '@/src/stores/moment';
import { EMomentType, type EMomentType as TMomentType } from '@/src/types/moment';

import { isHeic, ossJpegSrc, pairedVideoSrc } from '@/src/components/livephoto';
import MomentFeedControls from './MomentFeedControls';
import MomentFeedLoading from './MomentFeedLoading';
import ImageMomentPanel from './renderers/ImageMomentPanel';
import LiveMomentPanel from './renderers/LiveMomentPanel';
import MusicMomentPanel from './renderers/MusicMomentPanel';
import TextMomentPanel from './renderers/TextMomentPanel';
import VideoMomentPanel from './renderers/VideoMomentPanel';

export default function MomentSpotlightView() {
  const { state } = useMomentStateContext();
  const currentMoment = state.momentList[state.currentIndex] ?? null;

  const displayer: Record<TMomentType, (key: number) => React.JSX.Element> = {
    text: (key) => (currentMoment ? <TextMomentPanel key={key} item={currentMoment} /> : <></>),
    image: (key) => (currentMoment ? <ImageMomentPanel key={key} item={currentMoment} /> : <></>),
    video: (key) => (currentMoment ? <VideoMomentPanel key={key} item={currentMoment} /> : <></>),
    live: (key) => (currentMoment ? <LiveMomentPanel key={key} item={currentMoment} /> : <></>),
    music: (key) => (currentMoment ? <MusicMomentPanel key={key} item={currentMoment} /> : <></>),
  };

  // 预加载相邻 moment 的图片和实况视频，切换过去不用等加载
  useEffect(() => {
    const neighbors = [state.momentList[state.currentIndex - 1], state.momentList[state.currentIndex + 1]];
    for (const moment of neighbors) {
      for (const photo of moment?.attributes?.photosets ?? []) {
        const img = new Image();
        img.src = isHeic(photo) ? (ossJpegSrc(photo.url) ?? photo.url) : photo.url;
        const videoSrc = pairedVideoSrc(photo);
        if (videoSrc) {
          const video = document.createElement('video');
          video.preload = 'auto';
          video.muted = true;
          video.src = videoSrc;
        }
      }
    }
  }, [state.currentIndex, state.momentList]);

  const currentMomentType = useMemo<TMomentType>(() => {
    if (currentMoment?.attributes?.type) {
      return currentMoment.attributes.type;
    }

    return EMomentType.Text;
  }, [currentMoment]);

  return (
    <>
      <div className="absolute top-0 left-0 w-full py-4 z-20">
        <MomentFeedControls key={currentMoment?.id} />
      </div>
      <div className="header-filter absolute w-full h-24 top-0 left-0 bg-white/10 backdrop-blur-xl z-10"></div>
      <div id="content" className="relative w-full h-full">
        {!currentMoment ? <MomentFeedLoading /> : displayer[currentMomentType](currentMoment.id)}
      </div>
    </>
  );
}
