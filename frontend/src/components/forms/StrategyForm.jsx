import { useEffect, useState } from 'react'
import { Form, Input, Button, Space, Card, Typography, message } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'
import CodeEditor from '../common/CodeEditor'

const { TextArea } = Input
const { Text } = Typography

export default function StrategyForm({
  initialValues = {},
  onFinish,
  onReset,
  loading = false,
}) {
  const [formInstance] = Form.useForm()
  const [code, setCode] = useState(initialValues.script_content || '')
  const [scriptParam, setScriptParam] = useState(
    typeof initialValues.script_param === 'object' 
      ? JSON.stringify(initialValues.script_param, null, 2)
      : (initialValues.script_param || '{}')
  )

  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      requestAnimationFrame(() => {
        formInstance.setFieldsValue(initialValues)
        setCode(initialValues.script_content || '')
        const paramStr = typeof initialValues.script_param === 'object'
          ? JSON.stringify(initialValues.script_param, null, 2)
          : (initialValues.script_param || '{}')
        setScriptParam(paramStr)
      })
    }
  }, [initialValues, formInstance])

  const handleReset = () => {
    formInstance.resetFields()
    setCode('')
    setScriptParam('{}')
    onReset?.()
  }

  const handleFinish = (values) => {
    // 解析 script_param 为对象
    let scriptParamObj = {}
    try {
      if (scriptParam.trim()) {
        scriptParamObj = JSON.parse(scriptParam)
      }
    } catch (e) {
      message.error('JSON参数格式不正确，请检查')
      return
    }
    
    onFinish({
      ...values,
      script_content: code,
      script_param: scriptParamObj,
    })
  }

  return (
    <Card title="策略配置">
      <Form
        form={formInstance}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={initialValues}
      >
        <Form.Item
          label="策略名称"
          name="name"
          rules={[{ required: true, message: '请输入策略名称' }]}
        >
          <Input placeholder="请输入策略名称" />
        </Form.Item>

        <Form.Item
          label="策略描述"
          name="description"
        >
          <TextArea placeholder="请输入策略描述" rows={2} />
        </Form.Item>

        <Form.Item label="脚本内容 (Python)" required>
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            支持变量插值，使用 {'{{变量名}}'} 格式
          </Text>
          <CodeEditor
            value={code}
            language="python"
            placeholder={"def handle(data, context):\n    # 处理逻辑\n    return {'result': 'success'}"}
            onChange={setCode}
            height={250}
          />
        </Form.Item>

        <Form.Item
          label="脚本JSON参数"
          name="script_param"
          extra="JSON格式参数，用于传递给脚本"
        >
          <CodeEditor
            value={scriptParam}
            onChange={setScriptParam}
            language="json"
            height={150}
            placeholder={'{"timeout": 30, "retry": 3}'}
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
