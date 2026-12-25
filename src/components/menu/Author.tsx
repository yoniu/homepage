import { SantaHat } from "@/src/components/christmas";

/**
 * 站长信息
 */
export default function Author() {
  return (
    <div className="flex shrink-0 items-center space-x-2">
      <div className="relative shrink-0">
        <img className="w-12 rounded-full" src="https://p2.music.126.net/cPyfIo_ZV6lfQnZa7J-HOg==/109951165991680568.jpg" alt="Author" />
        <SantaHat />
      </div>
      <div className="flex-1">
        <div className="font-bold text-lg leading-6">油油</div>
        <div className="text-xs opacity-60 leading-4">Guangdong, China</div>
      </div>
    </div>
  )
}
