import { useEffect } from 'react'
import { Form, Input, Button, Space, Card, Typography } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'
import CodeEditor from '../common/CodeEditor'

const { TextArea } = Input
const { Text } = Typography

export default function TemplateForm({
  initialValues = {},
  onFinish,
  onReset,
  loading = false,
}) {
  const [formInstance] = Form.useForm()

  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      requestAnimationFrame(() => {
        formInstance.setFieldsValue(initialValues)
      })
    }
  }, [initialValues, formInstance])

  const handleReset = () => {
    formInstance.resetFields()
    onReset?.()
  }

  return (
    <Card title="模板配置">
      <Form
        form={formInstance}
        layout="vertical"
        onFinish={(values) => onFinish(values)}
        initialValues={initialValues}
      >
        <Form.Item
          label="模板名称"
          name="name"
          rules={[{ required: true, message: '请输入模板名称' }]}
        >
          <Input placeholder="请输入模板名称" />
        </Form.Item>

        <Form.Item
          label="报文内容 (JSON)"
          name="content"
          rules={[{ required: true, message: '请输入报文内容' }]}
        >
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            支持变量插值，使用 {'{{变量名}}'} 格式
          </Text>
          <CodeEditor
            value={initialValues.content || ''}
            onChange={(val) => formInstance.setFieldValue('content', val)}
            language="json"
            height={200}
            templateMode={true}
            placeholder={'{"type": "{{type}}", "data": "{{data}}"}'}
          />
        </Form.Item>

        <Form.Item
          label="模板描述"
          name="description"
        >
          <TextArea placeholder="请输入模板描述" rows={3} />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading}>
              保存
            </Button>
            <Button onClick={handleReset} icon={<ReloadOutlined />}>
              重置
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  )
}
