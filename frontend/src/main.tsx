import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider, App as AntApp, theme } from 'antd'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        theme={{
          algorithm: theme.darkAlgorithm,
          token: {
            colorPrimary: '#1677ff',
            colorBgContainer: '#141414',
            colorBgElevated: '#1a1a1a',
            colorBorder: '#303030',
            colorText: '#ffffff',
            colorTextSecondary: '#999999',
            borderRadius: 6,
          },
          components: {
            Table: {
              colorBgContainer: '#141414',
              headerBg: '#1a1a1a',
              rowHoverBg: '#1a1a1a',
            },
            Select: {
              colorBgContainer: '#1a1a1a',
              optionSelectedBg: '#1677ff22',
            },
            Input: {
              colorBgContainer: '#1a1a1a',
            },
            Collapse: {
              colorBgContainer: 'transparent',
              colorBorder: '#1a1a1a',
            },
            Modal: {
              contentBg: '#141414',
              headerBg: '#1a1a1a',
            },
          },
        }}
      >
        <AntApp>
          <App />
        </AntApp>
      </ConfigProvider>
    </QueryClientProvider>
  </StrictMode>,
)
