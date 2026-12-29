import { useEffect, useMemo, useState } from 'react';
import { LeftOutlined, RightOutlined, EnvironmentOutlined } from '@ant-design/icons';

import {
  IFixedTextItem,
  ShowFixedText,
  resolveImageFixedText,
} from '@/src/components/editor/fixedText';
import { ShowPlainContent } from '@/src/components/editor/plainContent';
import LivePhoto, { useHeicDisplaySrc } from '@/src/components/livephoto';
import dayFormat from '@/src/utils/dayFormat';

export interface ILiveItem {
  photosets?: IPhotosetItem[];
  fixedText?: IFixedTextItem[];
  location?: IMomentLocation;
}

interface IProps {
  item: IMomentItem<ILiveItem>;
}

/**
 * 实况照片沉浸流/详情展示：与图片类型同一套版式，
 * 每张图换成 LivePhoto（悬停/长按播放配对视频）。
 */
export default function LiveMomentPanel({ item }: IProps) {
  const photosets = useMemo(
    () => (item.attributes?.photosets ?? []) as IPhotosetItem[],
    [item.attributes?.photosets]
  );
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [item.id, photosets.length]);

  const current = photosets[currentIndex];
  const backgroundSrc = useHeicDisplaySrc(current);
  const currentFixedText = useMemo(() => {
    return resolveImageFixedText(
      current,
      (item.attributes?.fixedText ?? []) as IFixedTextItem[]
    );
  }, [current, item.attributes?.fixedText]);

  const move = (delta: number) => {
    if (photosets.length <= 1) return;
    setCurrentIndex((index) => (index + delta + photosets.length) % photosets.length);
  };

  return (
    <div className="flex flex-col overflow-hidden w-full h-full">
      <div className="relative w-full h-full flex-1 bg-white">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden flex items-center justify-center">
          {current ? (
            <img
              src={backgroundSrc}
              alt="background"
              className="absolute w-full h-full object-cover transform scale-125 blur"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          ) : null}
          {current ? (
            <LivePhoto key={`${item.id}-${current.id}`} photo={current} fit="contain" />
          ) : null}
          {currentFixedText.length ? <ShowFixedText fixedText={currentFixedText} /> : null}
          {photosets.length > 1 ? (
            <>
              <button
                aria-label="上一张"
                type="button"
                onClick={() => move(-1)}
                className="absolute left-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur-sm transition-all hover:bg-black/75"
              >
                <LeftOutlined />
              </button>
              <button
                aria-label="下一张"
                type="button"
                onClick={() => move(1)}
                className="absolute right-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur-sm transition-all hover:bg-black/75"
              >
                <RightOutlined />
              </button>
              <div className="absolute bottom-1 left-1 right-1 z-20 flex items-center space-x-1">
                {photosets.map((photo, index) => (
                  <button
                    key={photo.id}
                    aria-label={`第 ${index + 1} 张`}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    className={`h-2 flex-1 rounded-sm bg-white shadow-md transition-all hover:bg-opacity-100 ${
                      currentIndex === index ? 'bg-opacity-100' : 'bg-opacity-50'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
        {item.content && (
          <ShowPlainContent className="pb-4" content={item.content}>
            <div className="space-x-3 flex items-center leading-4 mb-2">
              <span className="font-bold">{item.author.name}</span>
              <i className="w-1 h-1 bg-gray-500 rounded-full"></i>
              <span className="text-sm py-1 px-2 bg-white/20 rounded">{dayFormat(item.create_time)}</span>
            </div>
            {item.attributes?.location?.address && (
              <div className="flex items-center space-x-1 text-sm mb-2 opacity-80">
                <EnvironmentOutlined />
                <span>{item.attributes.location.address}</span>
              </div>
            )}
          </ShowPlainContent>
        )}
        {!item.content && item.attributes?.location?.address && (
          <div className="pointer-events-none absolute left-0 bottom-4 w-full px-6 text-white z-index-10">
            <div className="flex items-center space-x-1 text-sm">
              <EnvironmentOutlined />
              <span>{item.attributes.location.address}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
