import { useState, useRef, useEffect } from 'react'
import { Card, Select, Button, Input, Space, Typography, Empty, message, Tooltip, Tag } from 'antd'
import { DownloadOutlined, DeleteOutlined, ReloadOutlined, SendOutlined, ArrowUpOutlined, ArrowDownOutlined, UndoOutlined, ExpandAltOutlined, ShrinkOutlined } from '@ant-design/icons'
import { useWebSocket } from '../context/WebSocketContext'
import dayjs from 'dayjs'

const { TextArea } = Input
const { Text, Title } = Typography

export default function TestPage() {
  const {
    messages,
    config,
    connect,
    disconnect,
    sendMessage,
    clearMessages,
    restoreMessages,
  } = useWebSocket()

  const [connectionFilter, setConnectionFilter] = useState(null)
  const [messageTypeFilter, setMessageTypeFilter] = useState(null)
  const [contentTypeFilter, setContentTypeFilter] = useState(null)  // 按消息内容中的 type 筛选
  const [inputMessage, setInputMessage] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [rawModeId, setRawModeId] = useState(null)  // 查看原始模式的 ID
  const [isCleared, setIsCleared] = useState(false)  // 标记是否已清空
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  // 提取所有消息内容中的 type 类型
  const contentTypeOptions = [
    { value: null, label: '全部类型' },
    ...Array.from(new Set(
      messages
        .map((m) => {
          try {
            return JSON.parse(m.content)?.type
          } catch {
            return null
          }
        })
        .filter(Boolean)
    )).map((type) => ({
      value: type,
      label: type,
    })),
  ]

  const connectionOptions = [
    { value: null, label: '全部连接' },
    ...Array.from(new Set(messages.map((m) => m.connectionName))).map((name) => ({
      value: name,
      label: name,
    })),
  ]

  const messageTypeOptions = [
    { value: null, label: '全部' },
    { value: 'send', label: '发送' },
    { value: 'receive', label: '接收' },
  ]

  const filteredMessages = messages.filter((msg) => {
    if (connectionFilter && msg.connectionName !== connectionFilter) return false
    if (messageTypeFilter && msg.direction !== messageTypeFilter) return false
    // 按消息内容中的 type 字段筛选
    if (contentTypeFilter) {
      try {
        const parsed = JSON.parse(msg.content)
        if (parsed?.type !== contentTypeFilter) return false
      } catch {
        return false
      }
    }
    return true
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [filteredMessages])

  // 当有新消息时，重置已清空状态
  useEffect(() => {
    if (messages.length > 0 && isCleared) {
      setIsCleared(false)
    }
  }, [messages.length])

  const handleSend = () => {
    if (!inputMessage.trim()) return
    if (!config.url) {
      message.warning('请先配置WebSocket连接地址')
      return
    }
    sendMessage(inputMessage, config.connectionName || 'Default')
    setInputMessage('')
    textareaRef.current?.focus()
  }

  const handleExport = () => {
    const data = filteredMessages.map((msg) => ({
      time: dayjs(msg.timestamp).format('YYYY-MM-DD HH:mm:ss'),
      direction: msg.direction === 'send' ? '发送' : '接收',
      content: msg.content,
      connection: msg.connectionName,
    }))

    const csv = [
      ['时间', '方向', '内容', '连接'].join(','),
      ...data.map((row) => [row.time, row.direction, `"${row.content}"`, row.connection].join(',')),
    ].join('\n')

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `ws-messages-${dayjs().format('YYYYMMDDHHmmss')}.csv`
    link.click()
  }

  const handleClear = () => {
    clearMessages()
    setIsCleared(true)
  }

  const handleRestore = () => {
    const restored = restoreMessages()
    if (restored) {
      setIsCleared(false)
      message.success('已恢复消息')
    } else {
      message.info('没有可恢复的消息')
    }
  }

  const formatContent = (content) => {
    try {
      return JSON.stringify(JSON.parse(content), null, 2)
    } catch {
      return content
    }
  }

  return (
    <Card
      title="WebSocket 测试"
      styles={{ body: { display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)', padding: 0 } }}
    >
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ant-color-border-secondary)' }}>
        <Space wrap>
          <Select
            placeholder="连接筛选"
            style={{ width: 150 }}
            value={connectionFilter}
            onChange={setConnectionFilter}
            options={connectionOptions}
            allowClear
          />
          <Select
            placeholder="消息类型"
            style={{ width: 120 }}
            value={messageTypeFilter}
            onChange={setMessageTypeFilter}
            options={messageTypeOptions}
            allowClear
          />
          <Select
            placeholder="内容类型"
            style={{ width: 140 }}
            value={contentTypeFilter}
            onChange={setContentTypeFilter}
            options={contentTypeOptions}
            allowClear
          />
          <Space>
            <Tooltip title="导出">
              <Button icon={<DownloadOutlined />} onClick={handleExport} />
            </Tooltip>
            <Tooltip title="清空">
              <Button icon={<DeleteOutlined />} onClick={handleClear} />
            </Tooltip>
            <Tooltip title={isCleared ? "恢复消息" : "无可恢复"}>
              <Button 
                icon={<UndoOutlined />} 
                onClick={handleRestore}
                disabled={!isCleared}
                type={isCleared ? 'primary' : 'default'}
              />
            </Tooltip>
          </Space>
        </Space>
      </div>

      <div
        style={{
          flex: 1,
          overflow: 'auto',
          padding: 16,
          background: 'var(--ant-color-bg-layout)',
        }}
      >
        {filteredMessages.length === 0 ? (
          <Empty description="暂无消息" style={{ marginTop: 100 }} />
        ) : (
          <Space direction="vertical" style={{ width: '100%' }} size={12}>
            {filteredMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: msg.direction === 'send' ? 'flex-end' : 'flex-start',
                }}
              >
                <Space size={4} style={{ marginBottom: 4 }}>
                  <Tag color={msg.direction === 'send' ? 'blue' : 'green'}>
                    {msg.direction === 'send' ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                    {msg.direction === 'send' ? '发送' : '接收'}
                  </Tag>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {dayjs(msg.timestamp).format('HH:mm:ss')}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {msg.connectionName}
                  </Text>
                </Space>
                <div
                  onClick={() => setExpandedId(expandedId === msg.id ? null : msg.id)}
                  style={{
                    maxWidth: '70%',
                    padding: '10px 14px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    wordBreak: 'break-all',
                    whiteSpace: expandedId === msg.id ? 'pre-wrap' : 'nowrap',
                    overflow: expandedId === msg.id ? 'visible' : 'hidden',
                    textOverflow: 'ellipsis',
                    background: msg.direction === 'send' ? '#1890ff' : '#fff',
                    color: msg.direction === 'send' ? '#fff' : 'rgba(0,0,0,0.88)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    position: 'relative',
                  }}
                >
                  {expandedId === msg.id && (
                    <Button
                      type="text"
                      size="small"
                      icon={rawModeId === msg.id ? <ExpandAltOutlined /> : <ShrinkOutlined />}
                      onClick={(e) => {
                        e.stopPropagation()
                        setRawModeId(rawModeId === msg.id ? null : msg.id)
                      }}
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        padding: '2px 6px',
                        height: 'auto',
                        opacity: 0.7,
                        color: msg.direction === 'send' ? '#fff' : 'inherit',
                      }}
                      title={rawModeId === msg.id ? '格式化' : '原始'}
                    />
                  )}
                  <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: 13 }}>
                    {expandedId === msg.id
                      ? (rawModeId === msg.id ? msg.content : formatContent(msg.content))
                      : formatContent(msg.content)}
                  </pre>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </Space>
        )}
      </div>

      <div style={{ padding: 12, borderTop: '1px solid var(--ant-color-border-secondary)' }}>
        <Space.Compact style={{ width: '100%' }}>
          <TextArea
            ref={textareaRef}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="输入消息内容，按 Enter 发送，Shift+Enter 换行"
            autoSize={{ minRows: 1, maxRows: 4 }}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSend}
            disabled={!inputMessage.trim()}
          >
            发送
          </Button>
        </Space.Compact>
      </div>
    </Card>
  )
}
