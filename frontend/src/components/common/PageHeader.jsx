import { Typography, Breadcrumb, Space } from 'antd'
import { HomeOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'

const { Title, Text } = Typography

export default function PageHeader({ title, breadcrumbs = [], actions, extra }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {breadcrumbs.length > 0 && (
        <Breadcrumb
          items={[
            { title: <Link to="/"><HomeOutlined /></Link> },
            ...breadcrumbs,
          ]}
          style={{ marginBottom: 8 }}
        />
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Title level={4} style={{ margin: 0 }}>{title}</Title>
          {extra}
        </Space>
        {actions}
      </div>
    </div>
  )
}
