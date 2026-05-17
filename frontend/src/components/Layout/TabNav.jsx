import { Tabs } from 'antd'
import { useNavigate, useLocation } from 'react-router-dom'
import { MessageOutlined, FolderOutlined, FileTextOutlined, ControlOutlined, ExperimentOutlined, ToolOutlined } from '@ant-design/icons'

const tabItems = [
  {
    key: '/test',
    label: (
      <span>
        <MessageOutlined />
        测试页面
      </span>
    ),
  },
  {
    key: '/cases',
    label: (
      <span>
        <FolderOutlined />
        用例管理
      </span>
    ),
  },
  {
    key: '/templates',
    label: (
      <span>
        <FileTextOutlined />
        消息模板
      </span>
    ),
  },
  {
    key: '/rules',
    label: (
      <span>
        <ControlOutlined />
        响应规则
      </span>
    ),
  },
  {
    key: '/strategies',
    label: (
      <span>
        <ExperimentOutlined />
        策略管理
      </span>
    ),
  },
  {
    key: '/tools',
    label: (
      <span>
        <ToolOutlined />
        工具响应
      </span>
    ),
  },
]

export default function TabNav() {
  const navigate = useNavigate()
  const location = useLocation()

  const activeKey = tabItems.find((item) => location.pathname.startsWith(item.key))?.key || '/test'

  return (
    <Tabs
      activeKey={activeKey}
      onChange={(key) => navigate(key)}
      items={tabItems}
      size="small"
      style={{ marginBottom: 0 }}
    />
  )
}
