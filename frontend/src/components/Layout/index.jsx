import { Layout as AntLayout } from 'antd'
import Header from './Header'
import Sidebar from './Sidebar'
import TabNav from './TabNav'
import { useTheme } from '../../context/ThemeContext'
import { useWebSocket } from '../../context/WebSocketContext'
import styles from './index.module.css'

const { Content } = AntLayout

export default function Layout({ children }) {
  const { isDark } = useTheme()
  const { config, updateConfig } = useWebSocket()

  return (
    <AntLayout className={`${styles.layout} ${isDark ? styles.dark : ''}`}>
      <Header />
      <AntLayout className={styles.mainLayout}>
        <div className={styles.tabNavContainer}>
          <TabNav />
        </div>
        <AntLayout className={styles.contentWrapper}>
          <Content className={styles.content}>
            {children}
          </Content>
          <Sidebar
            config={config}
            onConfigChange={updateConfig}
            isCollapsed={config.sidebarCollapsed}
            onCollapse={(collapsed) => updateConfig({ sidebarCollapsed: collapsed })}
          />
        </AntLayout>
      </AntLayout>
    </AntLayout>
  )
}
