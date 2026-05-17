import { useEffect, useState } from 'react'
import { Form, Input, Select, Button, Space, Card, Typography, Switch, Divider } from 'antd'
import { SaveOutlined, ReloadOutlined, DeleteOutlined, SendOutlined } from '@ant-design/icons'
import { getTemplates } from '../../api/templates'
import { getRules } from '../../api/rules'

const { TextArea } = Input
const { Text } = Typography

export default function TestCaseForm({
  initialValues = {},
  onFinish,
  onReset,
  onClear,
  loading = false,
  noCard = false,
}) {
  const [formInstance] = Form.useForm()
  const [templateOptions, setTemplateOptions] = useState([])
  const [ruleOptions, setRuleOptions] = useState([])
  const [loadingTemplates, setLoadingTemplates] = useState(false)
  const [loadingRules, setLoadingRules] = useState(false)

  // 加载模板列表
  useEffect(() => {
    const loadTemplates = async () => {
      setLoadingTemplates(true)
      try {
        const res = await getTemplates({ page: 1, page_size: 100 })
        setTemplateOptions((res.data || []).filter(t => t.template_id && t.template_id !== null).map(t => ({
          value: t.template_id,
          label: t.name,
          content: t.content,
        })))
      } catch (e) {
        console.error('加载模板失败:', e)
      } finally {
        setLoadingTemplates(false)
      }
    }
    loadTemplates()
  }, [])

  // 加载规则列表
  useEffect(() => {
    const loadRules = async () => {
      setLoadingRules(true)
      try {
        const res = await getRules({ page: 1, page_size: 100 })
        setRuleOptions((res.data || []).filter(r => r.rule_id && r.rule_id !== null).map(r => ({
          value: r.rule_id,
          label: r.name,
          description: r.description,
        })))
      } catch (e) {
        console.error('加载规则失败:', e)
      } finally {
        setLoadingRules(false)
      }
    }
    loadRules()
  }, [])

  // 回显初始值
  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      // 解析 config JSON
      let configObj = {}
      if (initialValues.config) {
        if (typeof initialValues.config === 'string') {
          try { configObj = JSON.parse(initialValues.config) } catch (e) { configObj = {} }
        } else {
          configObj = initialValues.config
        }
      }

      // 解析全局变量
      let globalVarsObj = {}
      if (initialValues.global_variables) {
        if (typeof initialValues.global_variables === 'string') {
          try { globalVarsObj = JSON.parse(initialValues.global_variables) } catch (e) { globalVarsObj = {} }
        } else {
          globalVarsObj = initialValues.global_variables
        }
      }

      // 设置嵌套字段值
      // 注意：后端返回 template_ids 是数组，取第一个作为 template_id
      const templateId = Array.isArray(initialValues.template_ids) 
        ? initialValues.template_ids[0] 
        : initialValues.template_id
      
      const fieldsValue = {
        // 基础字段
        title: initialValues.title,
        module: initialValues.module,
        status: initialValues.status || 'draft',
        description: initialValues.description || '',
        template_id: templateId,
        rule_ids: initialValues.rule_ids || [],
        // config 嵌套字段
        config: {
          ws_url: configObj?.ws_url || '',
          connection_name: configObj?.connection_name || '',
          auth_token: configObj?.auth_token || '',
          // 心跳配置统一放在 config.heartbeat
          heartbeat: configObj?.heartbeat || { enabled: false, interval: 30000 },
        },
        // 心跳配置（从 config.heartbeat 读取）
        heartbeat_enabled: configObj?.heartbeat?.enabled || false,
        heartbeat_interval: configObj?.heartbeat?.interval || 30000,
        heartbeat_template_id: configObj?.heartbeat?.template_id,
        // 全局变量和请求头
        global_variables: typeof initialValues.global_variables === 'object' 
          ? JSON.stringify(initialValues.global_variables, null, 2)
          : (initialValues.global_variables || '{}'),
        headers: initialValues.headers || '{}',
      }

      // 延迟设置值确保 Form 已挂载
      requestAnimationFrame(() => {
        formInstance.setFieldsValue(fieldsValue)

        // 模板内容预览
        const setTemplatePreview = () => {
          const msgTemplate = templateOptions.find(t => t.value === templateId)
          const hbTemplate = templateOptions.find(t => t.value === configObj?.heartbeat?.template_id)
          if (msgTemplate) {
            formInstance.setFieldValue('template_content', msgTemplate.content || '')
          }
          if (hbTemplate) {
            formInstance.setFieldValue('heartbeat_template_content', hbTemplate.content || '')
          }
        }
        
        if (templateOptions.length > 0) {
          setTemplatePreview()
        }
      })
    }
  }, [initialValues, formInstance, templateOptions])

  const handleReset = () => {
    formInstance.resetFields()
    onReset?.()
  }

  const handleClear = () => {
    formInstance.setFieldsValue({
      title: '',
      module: '',
      status: 'draft',
      config: '{}',
      description: '',
      template_id: null,
      rule_ids: [],
      global_variables: '{}',
      headers: '{}',
    })
    onClear?.()
  }

  const formContent = (
    <Form
      form={formInstance}
      layout="vertical"
      onFinish={(values) => {
        // 处理 config - 合并嵌套的 config 字段（心跳配置统一放在 config.heartbeat）
        const configObj = {
          ws_url: values.config?.ws_url || '',
          connection_name: values.config?.connection_name || '',
          auth_token: values.config?.auth_token || '',
          heartbeat: {
            enabled: values.heartbeat_enabled || false,
            interval: values.heartbeat_interval || 30000,
            template_id: values.heartbeat_template_id || null,
          },
        }

        // 处理全局变量
        let globalVarsObj = {}
        if (values.global_variables) {
          try { globalVarsObj = JSON.parse(values.global_variables) } catch (e) { globalVarsObj = {} }
        }

        onFinish({
          title: values.title,
          module: values.module,
          status: values.status,
          description: values.description,
          config: configObj,
          // template_ids 是数组格式
          template_ids: values.template_id ? [values.template_id] : [],
          rule_ids: values.rule_ids || [],
          global_variables: globalVarsObj,
          headers: values.headers,
        })
      }}
      initialValues={{
        status: 'draft',
        config: '{}',
        global_variables: '{}',
        headers: '{}',
        ...initialValues,
      }}
    >
      <Form.Item
        label="用例标题"
        name="title"
        rules={[{ required: true, message: '请输入用例标题' }]}
      >
        <Input placeholder="请输入用例标题" />
      </Form.Item>

      <Form.Item
        label="所属模块"
        name="module"
        rules={[{ required: true, message: '请选择所属模块' }]}
      >
        <Select placeholder="请选择所属模块">
          <Select.Option value="登录">登录</Select.Option>
          <Select.Option value="消息">消息</Select.Option>
          <Select.Option value="文件">文件</Select.Option>
          <Select.Option value="用户">用户</Select.Option>
          <Select.Option value="其他">其他</Select.Option>
        </Select>
      </Form.Item>

      <Form.Item
        label="执行状态"
        name="status"
      >
        <Select placeholder="请选择执行状态">
          <Select.Option value="draft">草稿</Select.Option>
          <Select.Option value="active">启用</Select.Option>
          <Select.Option value="disabled">禁用</Select.Option>
        </Select>
      </Form.Item>

      <Divider plain style={{ margin: '12px 0', fontSize: 12 }}>WebSocket 连接配置</Divider>

      <Form.Item
        label="WebSocket 连接地址"
        name={['config', 'ws_url']}
      >
        <Input placeholder="ws://localhost:8080" />
      </Form.Item>

      <Form.Item
        label="连接名称"
        name={['config', 'connection_name']}
      >
        <Input placeholder="Default" />
      </Form.Item>

      <Form.Item
        label="认证Token"
        name={['config', 'auth_token']}
      >
        <Input.Password placeholder="认证Token" />
      </Form.Item>

      <Divider plain style={{ margin: '12px 0', fontSize: 12 }}>消息与规则配置</Divider>

      <Form.Item
        label="消息模板"
        name="template_id"
      >
        <Select
          placeholder="选择消息模板"
          allowClear
          showSearch
          filterOption={(input, option) =>
            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
          options={templateOptions}
          loading={loadingTemplates}
          onChange={(value) => {
            const selected = templateOptions.find(t => t.value === value)
            formInstance.setFieldValue('template_content', selected?.content || '')
          }}
        />
      </Form.Item>

      <Form.Item
        label="模板内容预览"
        name="template_content"
      >
        <TextArea
          rows={3}
          readOnly
          placeholder="选择模板后预览内容"
          style={{ fontFamily: 'monospace', background: '#f5f5f5' }}
        />
      </Form.Item>

      <Form.Item
        label="响应规则"
        name="rule_ids"
      >
        <Select
          placeholder="选择响应规则（可多选）"
          mode="multiple"
          allowClear
          showSearch
          filterOption={(input, option) =>
            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
          options={ruleOptions}
          loading={loadingRules}
        />
      </Form.Item>

      <Divider plain style={{ margin: '12px 0', fontSize: 12 }}>心跳配置</Divider>

      <Form.Item
        label="启用心跳"
        name="heartbeat_enabled"
        valuePropName="checked"
      >
        <Switch />
      </Form.Item>

      <Form.Item
        label="心跳间隔(毫秒)"
        name="heartbeat_interval"
      >
        <Input type="number" placeholder="30000" disabled={!formInstance.getFieldValue('heartbeat_enabled')} />
      </Form.Item>

      <Form.Item
        label="心跳模板"
        name="heartbeat_template_id"
      >
        <Select
          placeholder="选择心跳模板"
          allowClear
          showSearch
          filterOption={(input, option) =>
            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
          options={templateOptions}
          loading={loadingTemplates}
          disabled={!formInstance.getFieldValue('heartbeat_enabled')}
          onChange={(value) => {
            const selected = templateOptions.find(t => t.value === value)
            formInstance.setFieldValue('heartbeat_template_content', selected?.content || '{"type": "heartbeat"}')
          }}
        />
      </Form.Item>

      <Form.Item
        label="心跳内容预览"
        name="heartbeat_template_content"
      >
        <TextArea
          rows={2}
          readOnly
          placeholder="选择心跳模板后预览内容"
          style={{ fontFamily: 'monospace', background: '#f5f5f5' }}
        />
      </Form.Item>

      <Divider plain style={{ margin: '12px 0', fontSize: 12 }}>高级配置</Divider>

      <Form.Item
        label="全局变量 (JSON)"
        name="global_variables"
      >
        <TextArea
          placeholder='{"var1": "value1"}'
          rows={2}
          style={{ fontFamily: 'monospace' }}
        />
      </Form.Item>

      <Form.Item
        label="请求头 (JSON)"
        name="headers"
      >
        <TextArea
          placeholder='{"Content-Type": "application/json"}'
          rows={2}
          style={{ fontFamily: 'monospace' }}
        />
      </Form.Item>

      <Form.Item
        label="用例描述"
        name="description"
      >
        <TextArea placeholder="请输入用例描述" rows={3} />
      </Form.Item>

      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading}>
            保存
          </Button>
          <Button onClick={handleReset} icon={<ReloadOutlined />}>
            重置
          </Button>
          <Button danger onClick={handleClear} icon={<DeleteOutlined />}>
            清空
          </Button>
        </Space>
      </Form.Item>
    </Form>
  )

  return noCard ? (
    <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
      {formContent}
    </div>
  ) : (
    <Card title="用例配置">{formContent}</Card>
  )
}
