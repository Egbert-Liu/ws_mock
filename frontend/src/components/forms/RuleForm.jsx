import { useEffect, useState } from 'react'
import { Form, Input, Select, Button, Space, Card, Divider, Typography, Radio, message } from 'antd'
import { PlusOutlined, DeleteOutlined, SaveOutlined, ReloadOutlined } from '@ant-design/icons'
import { getTemplates } from '../../api/templates'
import { getStrategies } from '../../api/strategies'

const { TextArea } = Input

export default function RuleForm({
  initialValues = {},
  onFinish,
  onReset,
  loading = false,
}) {
  const [formInstance] = Form.useForm()
  const [templateOptions, setTemplateOptions] = useState([])
  const [strategyOptions, setStrategyOptions] = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)

  // 加载模板和策略列表
  useEffect(() => {
    const loadOptions = async () => {
      setLoadingOptions(true)
      try {
        const [templatesRes, strategiesRes] = await Promise.all([
          getTemplates({ page: 1, page_size: 100 }),
          getStrategies({ page: 1, page_size: 100 }),
        ])
        setTemplateOptions((templatesRes.data || []).map(t => ({
          value: t.template_id,
          label: t.name,
        })))
        setStrategyOptions((strategiesRes.data || []).map(s => ({
          value: s.strategy_id,
          label: s.name,
        })))
      } catch (e) {
        console.error('加载选项失败:', e)
      } finally {
        setLoadingOptions(false)
      }
    }
    loadOptions()
  }, [])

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
    <Card title="规则配置">
      <Form
        form={formInstance}
        layout="vertical"
        onFinish={(values) => onFinish(values)}
        initialValues={{
          trigger_condition: {
            logic: 'AND',
            conditions: [{ path: '', operator: 'equals', value: '' }],
          },
          is_use_strategy: false,
          ...initialValues,
        }}
      >
        <Form.Item
          label="规则名称"
          name="name"
          rules={[{ required: true, message: '请输入规则名称' }]}
        >
          <Input placeholder="请输入规则名称" />
        </Form.Item>

        <Form.Item
          label="规则描述"
          name="description"
        >
          <TextArea placeholder="请输入规则描述" rows={2} />
        </Form.Item>

        <Form.Item
          label="优先级"
          name="priority"
          tooltip="数值越小优先级越高，范围 1-9999"
        >
          <Input type="number" placeholder="100" min={1} max={9999} style={{ width: 120 }} />
        </Form.Item>

        <Divider>匹配条件</Divider>

        <Form.Item label="逻辑关系" name={['trigger_condition', 'logic']}>
          <Radio.Group>
            <Radio value="AND">AND</Radio>
            <Radio value="OR">OR</Radio>
          </Radio.Group>
        </Form.Item>

        <Form.List name={['trigger_condition', 'conditions']}>
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Card
                  key={key}
                  size="small"
                  style={{ marginBottom: 8 }}
                  extra={
                    fields.length > 1 && (
                      <Button
                        type="link"
                        danger
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={() => remove(name)}
                      />
                    )
                  }
                >
                  <Space align="start">
                    <Form.Item
                      {...restField}
                      name={[name, 'path']}
                      label="JSON路径"
                      style={{ marginBottom: 0 }}
                    >
                      <Input placeholder="$.data.name" style={{ width: 150 }} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'operator']}
                      label="运算符"
                      style={{ marginBottom: 0 }}
                    >
                      <Select style={{ width: 120 }} options={[
                        { value: 'equals', label: '=' },
                        { value: 'notEquals', label: '!=' },
                        { value: 'contains', label: '包含' },
                        { value: 'notContains', label: '不包含' },
                        { value: 'startsWith', label: '开头是' },
                        { value: 'endsWith', label: '结尾是' },
                        { value: 'regex', label: '正则匹配' },
                        { value: 'exists', label: '存在' },
                        { value: 'notExists', label: '不存在' },
                        { value: 'isEmpty', label: '为空' },
                        { value: 'isNotEmpty', label: '不为空' },
                        { value: 'gt', label: '>' },
                        { value: 'gte', label: '>=' },
                        { value: 'lt', label: '<' },
                        { value: 'lte', label: '<=' },
                      ]} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'value']}
                      label="匹配值"
                      style={{ marginBottom: 0 }}
                    >
                      <Input placeholder="匹配值" style={{ width: 120 }} />
                    </Form.Item>
                  </Space>
                </Card>
              ))}
              <Button
                type="dashed"
                onClick={() => add({ path: '', operator: 'equals', value: '' })}
                block
                icon={<PlusOutlined />}
                style={{ marginBottom: 16 }}
              >
                添加条件
              </Button>
            </>
          )}
        </Form.List>

        <Divider>绑定配置</Divider>

        <Form.Item label="绑定类型" name="is_use_strategy">
          <Radio.Group>
            <Radio value={false}>绑定模板</Radio>
            <Radio value={true}>绑定策略</Radio>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          noStyle
          shouldUpdate={(prev, curr) => prev.is_use_strategy !== curr.is_use_strategy}
        >
          {({ getFieldValue }) =>
            !getFieldValue('is_use_strategy') ? (
              <Form.Item label="选择模板" name="template_id">
                <Select placeholder="选择模板" allowClear loading={loadingOptions} options={templateOptions} />
              </Form.Item>
            ) : (
              <Form.Item label="选择策略" name="strategy_id">
                <Select placeholder="选择策略" allowClear loading={loadingOptions} options={strategyOptions} />
              </Form.Item>
            )
          }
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
