"use client";

import { useState } from "react";
import { DownOutlined, UpOutlined } from "@ant-design/icons";
import friend_links from '@/src/configs/friends.json'

interface ILink {
  name: string;
  description: string;
  link: string;
  image: string;
}

import { cn } from "@/lib/utils";

function Friend_Item(item: ILink) {
  return (
    <a className="flex items-center hover:bg-gray-300 rounded px-3 py-2 space-x-2 transition-all" href={item.link} key={item.name} target="_blank" rel="noreferrer">
      <img className="rounded w-6" src={item.image} alt={item.name} />
      <span className="text-sm">{ item.name }</span>
    </a>
  )
}

export default function Friends({ className }: { className?: string }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={cn("flex min-h-0 flex-col space-y-2", className)}>
      <button
        className="flex shrink-0 items-center space-x-1 text-xs leading-none opacity-60 hover:opacity-100 transition-all"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span>Links</span>
        {collapsed ? <DownOutlined className="text-[10px]" /> : <UpOutlined className="text-[10px]" />}
      </button>
      <div
        className={cn(
          // -mx-3 把滚动区撑进卡片 padding，承接原来友链项 -mx-3 的悬停边框，
          // 避免 overflow 把悬停背景左右裁掉、压到滚动条下
          "-mx-3 transition-opacity duration-300 ease-in-out",
          collapsed
            ? "h-0 overflow-hidden opacity-0"
            : "antd-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto opacity-100"
        )}
      >
        {/* pr-1 给悬停背景和滚动条之间留 4px，圆角完整露出 */}
        <div className="flex flex-col pr-1">
          {
            friend_links.map((link: ILink) => {
              return Friend_Item(link)
            })
          }
        </div>
      </div>
    </div>
  )
}
