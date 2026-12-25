import '@/src/styles/common.scss'
import '@/styles/globals.css'
import { App, ConfigProvider } from 'antd'
import { AntdRegistry } from '@ant-design/nextjs-registry'

import { StateProvider as PlayerStateProvider } from '@/src/stores/audio';
import { StateProvider as UserStateProvider } from '@/src/stores/user';
import { StateProvider as EditorStateProvider } from '@/src/stores/editor';
import { StateProvider as EditorMomentProvider } from '@/src/stores/moment';
import V6Analyze from '@/src/components/analyze/V6'
import { ChristmasSnow } from '@/src/components/christmas'

export const metadata = {
  title: '油油',
  description: 'A Website For My Self',
  icons: {
    icon: "https://p2.music.126.net/cPyfIo_ZV6lfQnZa7J-HOg==/109951165991680568.jpg"
  },
  alternates: {
    types: {
      'application/rss+xml': '/rss',
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <AntdRegistry>
          <ConfigProvider theme={{
            token: {
              colorLink: '#333',
            },
          }}>
            <App>
              <UserStateProvider>
                <PlayerStateProvider>
                  <EditorStateProvider>
                    <EditorMomentProvider>
                      <div id="app-root" className="w-full h-full min-h-[100vh] bg-gray-100">
                        { children }
                      </div>
                    </EditorMomentProvider>
                  </EditorStateProvider>
                </PlayerStateProvider>
              </UserStateProvider>
            </App>
          </ConfigProvider>
        </AntdRegistry>
        <ChristmasSnow />
        <V6Analyze />
      </body>
    </html>
  )
}
