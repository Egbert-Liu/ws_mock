import { useState, useEffect } from 'react'
import { Layout, Collapse, Select, Input, Button, Space, Typography, Switch, Tag, Empty, Tooltip, message, Divider, Popconfirm } from 'antd'
import { SettingOutlined, ApiOutlined, LockOutlined, HeartOutlined, FileTextOutlined, ControlOutlined, GlobalOutlined, BranchesOutlined, SendOutlined, ThunderboltOutlined, EditOutlined, DisconnectOutlined, LinkOutlined, SyncOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useWebSocket } from '../../context/WebSocketContext'
import { useVariables } from '../../hooks/useVariables'
import { useTemplates } from '../../context/TemplateContext'
import { getRules } from '../../api/rules'
import CodeViewer from '../common/CodeViewer'
import CodeEditor from '../common/CodeEditor'

const { Sider } = Layout
const { Text } = Typography
const { TextArea } = Input

export default function Sidebar({ config, onConfigChange, isCollapsed, onCollapse }) {
  const navigate = useNavigate()
  const { parsedVariables, sendMessage, connected, connect, disconnect } = useWebSocket()
  const { globalVariables, addVariable, removeVariable } = useVariables()
  const { templates, loadTemplates } = useTemplates()
  const [customMessage, setCustomMessage] = useState('')
  const [editingTemplate, setEditingTemplate] = useState(false)
  const [templateContent, setTemplateContent] = useState('')
  const [heartbeatTemplateOptions, setHeartbeatTemplateOptions] = useState([])
  const [ruleOptions, setRuleOptions] = useState([])

  // 加载模板列表（使用 Context，自动响应 refreshTemplates 调用）
  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  // 模板列表变化时更新 options
  useEffect(() => {
    setHeartbeatTemplateOptions((templates || []).map(t => ({
      value: t.template_id,
      label: t.name,
      content: t.content,
    })))
  }, [templates])

  // 加载规则列表
  useEffect(() => {
    const loadRules = async () => {
      try {
        const res = await getRules({ page: 1, page_size: 100 })
        setRuleOptions((res.data || []).map(r => ({
          value: r.rule_id,
          label: r.name,
          description: r.description,
        })))
      } catch (e) {
        console.error('加载规则失败:', e)
      }
    }
    loadRules()
  }, [])

  // 选择模板时同步内容到编辑区
  useEffect(() => {
    if (config.selectedTemplate) {
      const selected = heartbeatTemplateOptions.find(t => t.value === config.selectedTemplate)
      if (selected) {
        setTemplateContent(selected.content || '')
      }
    }
  }, [config.selectedTemplate, heartbeatTemplateOptions])

  // 内置差值函数
  const interpolationFunctions = {
    timestamp: () => new Date().toISOString(),
    date: () => new Date().toLocaleDateString(),
    time: () => new Date().toLocaleTimeString(),
    uuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0
      const v = c === 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    }),
    random: (min = 0, max = 100) => Math.floor(Math.random() * (max - min + 1)) + min,
    seq: () => Date.now(),  // 序列号
  }

  // 解析模板中的变量占位符 {{variable}} 或 {{func()}}
  const parseTemplate = (template, variables = {}) => {
    if (!template) return ''
    let result = template

    // 1. 先处理差值函数 {{func()}} 或 {{variable}}
    result = result.replace(/\{\{([^}]+)\}\}/g, (match, expr) => {
      const trimmed = expr.trim()
      
      // 检查是否是函数调用
      if (trimmed.includes('(') && trimmed.endsWith(')')) {
        const funcMatch = trimmed.match(/^(\w+)\(([^)]*)\)$/)
        if (funcMatch) {
          const [, funcName, args] = funcMatch
          if (interpolationFunctions[funcName]) {
            const parsedArgs = args ? args.split(',').map(a => a.trim()) : []
            try {
              return interpolationFunctions[funcName](...parsedArgs)
            } catch {
              return match
            }
          }
        }
      }
      
      // 否则作为变量处理
      // 支持嵌套路径如 data.id
      const parts = trimmed.split('.')
      let value = variables
      for (const part of parts) {
        if (value && typeof value === 'object') {
          value = value[part]
        } else {
          value = undefined
          break
        }
      }
      
      if (value !== undefined) {
        return typeof value === 'object' ? JSON.stringify(value) : String(value)
      }
      return match  // 未找到变量保持原样
    })

    return result
  }

  // 获取解析后的消息内容（合并全局变量和响应变量）
  const getParsedMessage = (content) => {
    // 合并全局变量和已解析的响应变量，响应变量优先级更高
    const mergedVars = { ...globalVariables, ...parsedVariables }
    return parseTemplate(content, mergedVars)
  }

  // 发送消息
  const handleSendMessage = (msg) => {
    if (!msg?.trim()) {
      message.warning('请输入消息内容')
      return
    }
    // 检查连接状态
    if (!connected) {
      message.warning('请先建立WebSocket连接')
      return
    }
    // 发送前解析变量
    const parsedMsg = getParsedMessage(msg)
    sendMessage(parsedMsg, config.connectionName || 'Custom')
    message.success('消息已发送')
  }

  // 发送心跳
  const handleSendHeartbeat = () => {
    // 检查连接状态
    if (!connected) {
      message.warning('请先建立WebSocket连接')
      return
    }
    const heartbeatMsg = config.heartbeatTemplateContent || '{"type": "heartbeat"}'
    sendMessage(heartbeatMsg, config.connectionName || 'Heartbeat')
    message.success('心跳已发送')
  }

  const toggleAutoHeartbeat = (checked) => {
    onConfigChange({ heartbeat: { ...config.heartbeat, autoEnabled: checked } })
  }

  const handleAddVariable = () => {
    if (newVarKey && newVarValue) {
      addVariable(newVarKey, newVarValue)
      setNewVarKey('')
      setNewVarValue('')
    }
  }

  // 生成 UUID
  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0
      const v = c === 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
  }

  // 一键初始化全局变量
  const handleInitVariables = () => {
    addVariable('x-trace-id', generateUUID())
    addVariable('topicId', generateUUID())
    addVariable('sessionId', generateUUID())
    message.success('已初始化全局变量（x-trace-id, topicId, sessionId）')
  }

  const [newVarKey, setNewVarKey] = useState('')
  const [newVarValue, setNewVarValue] = useState('')

  // 连接成功后自动切换到测试页面
  useEffect(() => {
    if (connected) {
      navigate('/test')
    }
  }, [connected, navigate])

  // 处理连接/断开
  const handleConnect = () => {
    if (connected) {
      disconnect()
      message.info('已断开连接')
    } else {
      if (!config.url) {
        message.warning('请先配置WebSocket连接地址')
        return
      }
      // 连接前检查必需的全局变量
      const requiredVars = ['x-trace-id', 'topicId', 'sessionId']
      const missingVars = requiredVars.filter(key => !globalVariables[key])
      if (missingVars.length > 0) {
        message.warning(`请先初始化必需的全局变量: ${missingVars.join(', ')}`)
        return
      }
      connect(config.url, {
        auth: config.auth,
        heartbeat: config.heartbeat?.autoEnabled ? {
          interval: config.heartbeat?.interval || 30000,
          content: config.heartbeatTemplateContent || '{"type": "heartbeat"}'
        } : null,
      })
      message.success('正在连接...')
    }
  }

  const collapseItems = [
    {
      key: 'ws-config',
      label: (
        <Space>
          <ApiOutlined />
          <span>WebSocket连接配置</span>
          <Tag color={connected ? 'success' : 'default'} style={{ marginLeft: 8 }}>
            {connected ? '已连接' : '未连接'}
          </Tag>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>连接地址</Text>
            <Input
              placeholder="ws://localhost:8080"
              value={config.url}
              onChange={(e) => onConfigChange({ url: e.target.value })}
              disabled={connected}
            />
          </div>
          <div style={{ marginBottom: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>连接名称</Text>
            <Input
              placeholder="Default"
              value={config.connectionName || ''}
              onChange={(e) => onConfigChange({ connectionName: e.target.value })}
            />
          </div>
          <Button
            type={connected ? 'default' : 'primary'}
            icon={connected ? <DisconnectOutlined /> : <LinkOutlined />}
            onClick={handleConnect}
            block
            danger={connected}
          >
            {connected ? '断开连接' : '连接'}
          </Button>
        </div>
      ),
    },
    {
      key: 'auth-config',
      label: (
        <Space>
          <LockOutlined />
          <span>认证配置</span>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>认证Token</Text>
            <Input.Password
              placeholder="认证Token"
              value={config.auth?.token || ''}
              onChange={(e) => onConfigChange({ auth: { ...config.auth, token: e.target.value } })}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'message-config',
      label: (
        <Space>
          <SendOutlined />
          <span>消息发送</span>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          {/* 模板选择 + 内容编辑 融合区域 */}
          <div style={{ marginBottom: 12 }}>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
              消息模板
            </Text>
            <Select
              placeholder="选择消息模板（可选）"
              style={{ width: '100%' }}
              allowClear
              value={config.selectedTemplate}
              onChange={(value) => {
                const selected = heartbeatTemplateOptions.find(t => t.value === value)
                setEditingTemplate(false)
                onConfigChange({ 
                  selectedTemplate: value,
                  selectedTemplateContent: selected?.content || ''
                })
              }}
              options={heartbeatTemplateOptions}
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </div>

          {/* 编辑/预览/解析切换 */}
          <div style={{ marginBottom: 8 }}>
            <Space style={{ marginBottom: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>消息内容</Text>
              <Button 
                type="link" 
                size="small"
                icon={editingTemplate ? <FileTextOutlined /> : <EditOutlined />}
                onClick={() => setEditingTemplate(!editingTemplate)}
              >
                {editingTemplate ? '预览' : '编辑'}
              </Button>
              {templateContent && (
                <Button 
                  type="link" 
                  size="small"
                  icon={<FileTextOutlined />}
                  onClick={() => {
                    // 显示解析后的内容
                    const parsed = getParsedMessage(templateContent)
                    try {
                      JSON.parse(parsed)
                      message.success('JSON校验通过')
                    } catch (e) {
                      message.error('JSON校验失败: ' + e.message)
                    }
                  }}
                >
                  校验
                </Button>
              )}
            </Space>
            
            {editingTemplate ? (
              /* 编辑模式 - 模板模式支持 {{variable}} 插值语法 */
              <CodeEditor
                value={templateContent}
                onChange={(val) => {
                  setTemplateContent(val)
                  onConfigChange({ selectedTemplateContent: val })
                }}
                height={150}
                templateMode={true}
              />
            ) : (
              /* 预览模式 */
              templateContent ? (
                <>
                  {/* 原始模板 */}
                  <CodeViewer
                    value={templateContent}
                    title="模板内容（原始）"
                    maxHeight={100}
                    showFormat={true}
                    templateMode={true}
                  />
                  {/* 解析后的内容 */}
                  <div style={{ marginTop: 8 }}>
                    <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 2 }}>解析后</Text>
                    <CodeViewer
                      value={getParsedMessage(templateContent)}
                      maxHeight={100}
                      showFormat={true}
                    />
                  </div>
                </>
              ) : (
                <TextArea
                  placeholder="输入自定义消息内容"
                  rows={4}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  style={{ fontFamily: 'monospace' }}
                />
              )
            )}
          </div>

          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={() => handleSendMessage(templateContent || customMessage)}
            block
          >
            发送消息
          </Button>
        </div>
      ),
    },
    {
      key: 'heartbeat-config',
      label: (
        <Space>
          <HeartOutlined />
          <span>心跳配置</span>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 8 }}>
            <Space>
              <Text type="secondary" style={{ fontSize: 12 }}>自动心跳</Text>
              <Switch
                size="small"
                checked={config.heartbeat?.autoEnabled || false}
                onChange={toggleAutoHeartbeat}
              />
            </Space>
          </div>
          {config.heartbeat?.autoEnabled && (
            <>
              <div style={{ marginBottom: 8 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>心跳间隔(毫秒)</Text>
                <Input
                  type="number"
                  placeholder="30000"
                  value={config.heartbeat?.interval || 30000}
                  onChange={(e) => onConfigChange({ heartbeat: { ...config.heartbeat, interval: parseInt(e.target.value) || 30000 } })}
                />
              </div>
              <div style={{ marginBottom: 8 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>心跳模板</Text>
                <Select
                  placeholder="选择心跳模板"
                  style={{ width: '100%' }}
                  allowClear
                  value={config.heartbeatTemplateId}
                  onChange={(value) => {
                    const selected = heartbeatTemplateOptions.find(t => t.value === value)
                    onConfigChange({
                      heartbeatTemplateId: value,
                      heartbeatTemplateContent: selected?.content || '{"type": "heartbeat"}'
                    })
                  }}
                  options={heartbeatTemplateOptions}
                />
              </div>
              {config.heartbeatTemplateContent && (
                <CodeViewer
                  value={config.heartbeatTemplateContent}
                  title="心跳内容"
                  maxHeight={120}
                  showFormat={true}
                  templateMode={true}
                />
              )}
            </>
          )}
          <Button
            icon={<SendOutlined />}
            onClick={handleSendHeartbeat}
            block
          >
            立即发送心跳
          </Button>
        </div>
      ),
    },
    {
      key: 'rule-config',
      label: (
        <Space>
          <ControlOutlined />
          <span>响应规则选择</span>
          {config.selectedRules?.length > 0 && (
            <Tag color="blue" style={{ marginLeft: 8 }}>{config.selectedRules.length}</Tag>
          )}
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          <Select
            placeholder="选择响应规则（可多选）"
            style={{ width: '100%' }}
            allowClear
            mode="multiple"
            maxTagCount={2}
            value={config.selectedRules || []}
            onChange={(values) => onConfigChange({ selectedRules: values })}
            options={ruleOptions}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />
          
          {/* 选中的规则详情展示 */}
          {config.selectedRules?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                已选规则详情
              </Text>
              {config.selectedRules.map((ruleId) => {
                const rule = ruleOptions.find(r => r.value === ruleId)
                if (!rule) return null
                return (
                  <div key={ruleId} style={{ marginBottom: 8, position: 'relative' }}>
                    <Tag 
                      closable 
                      onClose={() => {
                        const newRules = (config.selectedRules || []).filter(id => id !== ruleId)
                        onConfigChange({ selectedRules: newRules })
                      }}
                      style={{ marginBottom: 4 }}
                    >
                      {rule.label}
                    </Tag>
                    {rule.description && (
                      <div style={{ 
                        fontSize: 11, 
                        color: '#888', 
                        padding: '4px 8px',
                        background: '#f5f5f5',
                        borderRadius: 4,
                        marginTop: 2
                      }}>
                        {rule.description}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'global-variables',
      label: (
        <Space>
          <GlobalOutlined />
          <span>全局变量配置</span>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            {/* 一键初始化按钮 */}
            <Button 
              type="primary" 
              size="small" 
              block 
              icon={<SyncOutlined spin />}
              onClick={handleInitVariables}
              style={{ marginBottom: 8 }}
            >
              一键初始化
            </Button>
            
            {/* 必填全局变量 */}
            {['x-trace-id', 'topicId', 'sessionId'].map((key) => (
              <Tag
                key={key}
                style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: '#fff2f0', borderColor: '#ffccc7' }}
              >
                <Text style={{ fontSize: 12 }}>
                  <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                  {key}: {globalVariables[key] || <span style={{ color: '#999' }}>未设置</span>}
                </Text>
              </Tag>
            ))}
            
            {/* 其他全局变量 */}
            {Object.entries(globalVariables).filter(([key]) => 
              !['x-trace-id', 'topicId', 'sessionId'].includes(key)
            ).map(([key, value]) => (
              <Tag
                key={key}
                closable
                onClose={() => removeVariable(key)}
                style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px' }}
              >
                <Text style={{ fontSize: 12 }}>{key}: {value}</Text>
              </Tag>
            ))}
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input
                placeholder="变量名"
                size="small"
                value={newVarKey}
                onChange={(e) => setNewVarKey(e.target.value)}
              />
              <Input
                placeholder="变量值"
                size="small"
                value={newVarValue}
                onChange={(e) => setNewVarValue(e.target.value)}
              />
              <Button type="dashed" size="small" block onClick={handleAddVariable}>
                添加变量
              </Button>
            </Space>
          </Space>
        </div>
      ),
    },
    {
      key: 'parsed-variables',
      label: (
        <Space>
          <BranchesOutlined />
          <span>响应解析变量</span>
        </Space>
      ),
      children: (
        <div style={{ padding: '8px 0' }}>
          {Object.keys(parsedVariables).length > 0 ? (
            <Space direction="vertical" style={{ width: '100%' }}>
              {Object.entries(parsedVariables).map(([key, value]) => (
                <Tag key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px' }}>
                  <Text style={{ fontSize: 12 }}>{key}: {typeof value === 'object' ? JSON.stringify(value) : value}</Text>
                </Tag>
              ))}
            </Space>
          ) : (
            <Empty description="暂无解析变量" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          )}
        </div>
      ),
    },
  ]

  return (
    <Sider
      collapsible
      collapsed={isCollapsed}
      onCollapse={onCollapse}
      width={300}
      collapsedWidth={48}
      style={{
        background: 'var(--ant-color-bg-container)',
        margin: 16,
        borderRadius: 8,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
      trigger={null}
    >
      <div style={{ padding: '8px 0', flexShrink: 0 }}>
        <Button
          type="text"
          onClick={() => onCollapse(!isCollapsed)}
          style={{ width: '100%', textAlign: 'center' }}
          icon={<SettingOutlined rotate={isCollapsed ? 0 : 90} />}
        >
          {!isCollapsed && '配置面板'}
        </Button>
      </div>
      {!isCollapsed && (
        <div style={{
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <Collapse
            style={{
              flex: 1,
              overflow: 'auto',
            }}
            defaultActiveKey={['ws-config', 'message-config']}
            ghost
            items={collapseItems}
            expandIconPosition="end"
          />
        </div>
      )}
    </Sider>
  )
}
