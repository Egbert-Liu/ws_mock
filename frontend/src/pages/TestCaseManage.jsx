import { useState, useEffect, useCallback, useMemo, memo } from 'react'
import { Card, Table, Button, Space, Tag, Modal, message, Popconfirm, Descriptions } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, PlayCircleOutlined, CheckCircleOutlined, ExperimentOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons'
import PageHeader from '../components/common/PageHeader'
import TestCaseForm from '../components/forms/TestCaseForm'
import { getTestCases, deleteTestCase, runTestCase, batchRunTestCases, createTestCase, updateTestCase, getTestCase } from '../api/testCases'
import { getTemplates } from '../api/templates'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useWebSocket } from '../context/WebSocketContext'
import { useVariables } from '../hooks/useVariables'

// 生成 UUID
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

const TestCaseManage = memo(function TestCaseManage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { config, globalVariables, updateConfig, connect } = useWebSocket()
  const { addVariables } = useVariables()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [selectedRow, setSelectedRow] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [selectedRows, setSelectedRows] = useState([])
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewRecord, setViewRecord] = useState(null)

  const fetchData = useCallback(async (page = 1, pageSize = 10) => {
    setLoading(true)
    try {
      const res = await getTestCases({ page, page_size: pageSize })
      setData(res.items || res.data || [])
      setPagination((prev) => ({ ...prev, total: res.total || 0, current: page, pageSize }))
    } catch (error) {
      message.error(error.message || '获取数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  // 从当前配置创建新用例
  const handleCreateFromConfig = useCallback(() => {
    // 构建与 TestCaseForm 期望的 initialValues 格式一致的数据
    const configObj = {
      ws_url: config.url || '',
      connection_name: config.connectionName || '',
      auth_token: config.auth?.token || '',
      heartbeat: {
        enabled: config.heartbeat?.autoEnabled || false,
        interval: config.heartbeat?.interval || 30000,
        template_id: config.heartbeatTemplateId || null,
      },
    }
    
    // 全局变量
    const globalVarsObj = globalVariables || {}
    
    // 模板
    const templateId = config.selectedTemplate || null
    const ruleIds = config.selectedRules || []
    
    const newCase = {
      // 空的 case_id 表示新增
      case_id: null,
      title: '',
      module: '',
      status: 'draft',
      description: '',
      // 转换为 TestCaseForm 能识别的格式
      config: configObj,
      template_ids: templateId ? [templateId] : [],
      rule_ids: ruleIds,
      global_variables: globalVarsObj,
    }
    
    setSelectedRow(newCase)
    message.success('已从当前配置创建用例，请填写基本信息后保存')
  }, [config, globalVariables])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleTableChange = useCallback((pag) => {
    fetchData(pag.current, pag.pageSize)
  }, [fetchData])

  const handleSave = useCallback(async (values) => {
    setFormLoading(true)
    try {
      if (selectedRow?.case_id) {
        await updateTestCase(selectedRow.case_id, values)
        message.success('更新成功')
      } else {
        await createTestCase(values)
        message.success('创建成功')
      }
      setSelectedRow(null)
      fetchData(pagination.current, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '操作失败')
    } finally {
      setFormLoading(false)
    }
  }, [selectedRow, pagination, fetchData])

  const handleEdit = useCallback((record) => {
    setSelectedRow(record)
  }, [])

  const handleDelete = useCallback(async (id) => {
    try {
      await deleteTestCase(id)
      message.success('删除成功')
      fetchData(pagination.current, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }, [pagination, fetchData])

  // 一键测试用例
  const handleRun = useCallback(async (id) => {
    try {
      // 1. 获取用例详情
      const caseDetail = await getTestCase(id)
      const caseData = caseDetail.data || caseDetail
      
      // 2. 解析用例配置
      const caseConfig = caseData.config || {}
      const wsUrl = caseConfig.ws_url || caseConfig.url
      const authToken = caseConfig.auth_token || caseConfig.auth?.token || ''
      const connectionName = caseConfig.connection_name || caseConfig.connectionName || 'Test'
      const heartbeatConfig = caseConfig.heartbeat || {}
      
      // 3. 获取全局变量配置（从顶层 global_variables 字段）
      const globalVarsConfig = caseData.global_variables || caseConfig.global_variables || {}
      const requiredVars = ['x-trace-id', 'topicId', 'sessionId']
      
      // 4. 收集所有需要设置的变量
      const varsToAdd = {}
      
      // 为必填变量赋值（如果没有配置则自动生成）
      requiredVars.forEach((key) => {
        if (!globalVarsConfig[key]) {
          // 未配置时自动生成 UUID
          varsToAdd[key] = generateUUID()
        } else {
          // 有配置则在后面加时间戳避免重复
          varsToAdd[key] = globalVarsConfig[key] + '_' + Date.now()
        }
      })
      
      // 应用其他自定义全局变量
      Object.entries(globalVarsConfig).forEach(([key, value]) => {
        if (!requiredVars.includes(key)) {
          if (value === '{{uuid}}') {
            varsToAdd[key] = generateUUID()
          } else if (value === '{{timestamp}}') {
            varsToAdd[key] = Date.now().toString()
          } else {
            varsToAdd[key] = value
          }
        }
      })
      
      // 批量添加变量
      addVariables(varsToAdd)
      
      // 5. 加载模板内容（消息模板和心跳模板）
      let messageTemplateContent = ''
      let heartbeatTemplateContent = ''
      
      const messageTemplateId = caseData.template_ids?.[0] || caseConfig.template_id
      const hbTemplateId = heartbeatConfig.template_id
      
      if (messageTemplateId || hbTemplateId) {
        try {
          const templatesRes = await getTemplates({ page: 1, page_size: 100 })
          const templates = templatesRes.data || templatesRes.items || []
          
          // 获取消息模板内容
          if (messageTemplateId) {
            const msgTemplate = templates.find(t => t.template_id === messageTemplateId)
            if (msgTemplate) {
              messageTemplateContent = msgTemplate.content || ''
            }
          }
          
          // 获取心跳模板内容
          if (hbTemplateId) {
            const hbTemplate = templates.find(t => t.template_id === hbTemplateId)
            if (hbTemplate) {
              heartbeatTemplateContent = hbTemplate.content || ''
            }
          }
        } catch (e) {
          console.error('加载模板失败:', e)
        }
      }
      
      // 6. 获取规则列表
      const selectedRuleIds = caseData.rule_ids || []
      
      // 7. 生成带时间戳的连接名（避免重复）
      const timestamp = new Date().toISOString().replace(/[:.]/g, '').slice(0, 14)
      const uniqueConnectionName = `${connectionName}_${timestamp}`
      
      // 8. 更新 WebSocket 配置（包含全局变量）
      updateConfig({
        url: wsUrl,
        connectionName: uniqueConnectionName,
        auth: authToken ? { token: authToken } : null,
        heartbeat: heartbeatConfig.enabled ? {
          autoEnabled: true,
          interval: heartbeatConfig.interval || 30000,
        } : null,
        heartbeatTemplateId: hbTemplateId,
        heartbeatTemplateContent: heartbeatTemplateContent,
        // 应用选中的规则
        selectedRules: selectedRuleIds,
        // 应用选中的消息模板
        selectedTemplate: messageTemplateId,
        selectedTemplateContent: messageTemplateContent,
        // 应用全局变量
        globalVariables: varsToAdd,
      })
      
      // 9. 执行连接
      if (!wsUrl) {
        message.error('用例未配置 WebSocket 地址')
        return
      }
      
      connect(wsUrl, {
        auth: authToken ? { token: authToken } : null,
        heartbeat: heartbeatConfig.enabled ? {
          interval: heartbeatConfig.interval || 30000,
          content: heartbeatTemplateContent || '{}'
        } : null,
      })
      
      // 10. 跳转到测试页面
      navigate('/test')
      message.success(`正在连接到 ${wsUrl}`)
      
    } catch (error) {
      console.error('测试启动失败:', error)
      message.error(error.message || '测试启动失败')
    }
  }, [getTestCase, getTemplates, addVariables, updateConfig, connect, navigate])

  const handleBatchRun = useCallback(async () => {
    if (selectedRows.length === 0) {
      message.warning('请先选择要测试的用例')
      return
    }
    try {
      await batchRunTestCases(selectedRows.map((r) => r.case_id))
      message.success('批量测试启动成功')
    } catch (error) {
      message.error(error.message || '批量测试启动失败')
    }
  }, [selectedRows])

  const handleView = useCallback((record) => {
    setViewRecord(record)
    setViewModalVisible(true)
  }, [])

  const statusMap = useMemo(() => ({
    draft: { color: 'default', text: '草稿' },
    active: { color: 'success', text: '启用' },
    disabled: { color: 'error', text: '禁用' },
  }), [])

  const columns = useMemo(() => [
    {
      title: '用例标题',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: '所属模块',
      dataIndex: 'module',
      key: 'module',
    },
    {
      title: '执行状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={statusMap[status]?.color}>{statusMap[status]?.text}</Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => text,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => {
        const isCreator = user && record.create_by === user.user_id
        return (
          <Space>
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleView(record)} title="查看" />
            <Button type="text" size="small" icon={<PlayCircleOutlined />} onClick={() => handleRun(record.case_id)} title="测试" />
            {isCreator && (
              <>
                <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} title="编辑" />
                <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.case_id)}>
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} title="删除" />
                </Popconfirm>
              </>
            )}
          </Space>
        )
      },
    },
  ], [user])

  const rowSelection = useMemo(() => ({
    selectedRowKeys: selectedRows.map((r) => r.case_id),
    onChange: (keys, rows) => setSelectedRows(rows),
  }), [selectedRows])

  return (
    <div style={{ 
      display: 'flex', 
      gap: 16, 
      height: '100dvh',
      margin: -16,
      padding: 16,
      boxSizing: 'border-box'
    }}>
      {/* 左侧用例列表 */}
      <Card
        title="用例列表"
        style={{ flex: 1, margin: 0, display: 'flex', flexDirection: 'column' }}
        styles={{ body: { flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', padding: 0 } }}
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => fetchData(1, pagination.pageSize)}>
              刷新
            </Button>
            <Button icon={<ExperimentOutlined />} onClick={handleBatchRun}>
              批量测试
            </Button>
            <Button
              icon={<SaveOutlined />}
              onClick={handleCreateFromConfig}
            >
              从当前配置创建
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setSelectedRow({})}
            >
              新增用例
            </Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={data}
          rowKey="case_id"
          loading={loading}
          pagination={{ ...pagination, style: { marginBottom: 8, flexShrink: 0 } }}
          onChange={handleTableChange}
          rowSelection={rowSelection}
          style={{ flex: 1, overflow: 'auto' }}
        />
      </Card>

      {/* 右侧配置面板 - 独立滚动 */}
      <aside className="config-panel">
        <Card
          title={selectedRow?.case_id ? '编辑用例' : '新增用例'}
          className="config-card"
        >
          <TestCaseForm
            initialValues={selectedRow || {}}
            onFinish={handleSave}
            loading={formLoading}
          />
        </Card>
      </aside>

      <Modal
        title="用例详情"
        open={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={null}
        width={600}
      >
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="用例ID">{viewRecord?.case_id}</Descriptions.Item>
          <Descriptions.Item label="用例标题">{viewRecord?.title}</Descriptions.Item>
          <Descriptions.Item label="所属模块">{viewRecord?.module}</Descriptions.Item>
          <Descriptions.Item label="执行状态">
            <Tag color={statusMap[viewRecord?.status]?.color}>
              {statusMap[viewRecord?.status]?.text}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{viewRecord?.created_at}</Descriptions.Item>
        </Descriptions>
      </Modal>
    </div>
  )
})

export default TestCaseManage
