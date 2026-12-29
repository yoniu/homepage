import { useMemo } from "react";
import { EnvironmentOutlined } from "@ant-design/icons";
import Link from "next/link";

import LivePhoto from "@/src/components/livephoto";

export interface ILiveItem {
  photosets?: IPhotosetItem[]
  location?: IMomentLocation
}

interface IProps {
  item: IMomentItem<ILiveItem>
}

export default function MasonryLiveItem({ item }: IProps) {
  const photosets = useMemo(() => {
    if (item.attributes && item.attributes.photosets) {
      return item.attributes.photosets as IPhotosetItem[]
    }
    return [] as IPhotosetItem[]
  }, [item.attributes])

  const content = useMemo(() => {
    if (item.content) {
      const lines = item.content.split('\n')
      return lines[0] + (lines.length > 1 ? '...' : '')
    }
    return ''
  }, [item.content])

  if (!photosets.length) return null

  return (
    <Link className="flex flex-col rounded-md overflow-hidden bg-white border mb-1 sm:mb-4 group/item" href={`/moment/?id=${item.id}`}>
      <div className="relative w-full pb-[133.33%]">
        <div className="absolute inset-0">
          <LivePhoto photo={photosets[0]} fit="cover" />
        </div>
        <div className="pointer-events-none absolute top-0 left-0 w-full h-full bg-black/25 text-white group-hover/item:bg-black/10 transition-all">
          <div className="absolute bottom-2 left-2 right-2 text-sm">
            {content && <div>{content}</div>}
            {item.attributes?.location?.address && (
              <div className="flex items-center space-x-1 text-xs mt-1">
                <EnvironmentOutlined />
                <span className="line-clamp-1">{item.attributes.location.address}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
