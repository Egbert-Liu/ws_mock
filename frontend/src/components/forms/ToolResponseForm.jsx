import { useEffect } from 'react'
import { Form, Input, InputNumber, Button, Space, Card } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'

const { TextArea } = Input

export default function ToolResponseForm({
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
    <Card title="工具响应配置">
      <Form
        form={formInstance}
        layout="vertical"
        onFinish={(values) => onFinish(values)}
        initialValues={initialValues}
      >
        <Form.Item
          label="工具编号"
          name="tool_id"
          rules={[{ required: true, message: '请输入工具编号' }]}
        >
          <InputNumber
            placeholder="请输入工具编号"
            style={{ width: '100%' }}
            min={1}
          />
        </Form.Item>

        <Form.Item
          label="工具名称"
          name="tool_name"
          rules={[{ required: true, message: '请输入工具名称' }]}
        >
          <Input placeholder="请输入工具名称" />
        </Form.Item>

        <Form.Item
          label="工具描述"
          name="description"
        >
          <TextArea placeholder="请输入工具描述" rows={2} />
        </Form.Item>

        <Form.Item
          label="固定响应内容"
          name="response"
          rules={[{ required: true, message: '请输入固定响应内容' }]}
        >
          <TextArea
            placeholder='{"code": 0, "message": "success", "data": {}}'
            rows={6}
            style={{ fontFamily: 'monospace' }}
          />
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
