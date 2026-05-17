/**
 * 代码/JSON 展示组件
 * 支持：语法高亮、格式化、折叠/展开、行号
 */

import { useState, useMemo } from 'react'
import { Button, Space, Tooltip, Tag, message } from 'antd'
import { 
  CopyOutlined, 
  ExpandOutlined, 
  CompressOutlined,
  CheckOutlined,
  AlignLeftOutlined
} from '@ant-design/icons'

// 简单的 JSON 格式化函数
const formatJSON = (str, indent = 2) => {
  try {
    if (typeof str === 'string') {
      const parsed = JSON.parse(str)
      return JSON.stringify(parsed, null, indent)
    }
    return JSON.stringify(str, null, indent)
  } catch {
    return str
  }
}

// 复制到剪贴板
const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制到剪贴板')
  } catch {
    message.error('复制失败')
  }
}

export default function CodeViewer({ 
  value, 
  language = 'json',
  showLineNumbers = true,
  showCopy = true,
  showFormat = true,
  defaultCollapsed = false,
  maxHeight = 300,
  title,
  height,
  templateMode = false  // 模板模式下跳过 JSON 格式化
}) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed && maxHeight > 0)
  const [isFormatted, setIsFormatted] = useState(false)

  // 格式化后的内容
  const formattedValue = useMemo(() => {
    if (!value) return ''
    if (isFormatted) return value
    // 模板模式下跳过 JSON 格式化（因为模板可能包含 {{variable}}）
    if (language === 'json' && !templateMode) {
      return formatJSON(value)
    }
    return value
  }, [value, isFormatted, language, templateMode])

  // 检测是否是有效的 JSON
  const isValidJSON = useMemo(() => {
    if (!value) return false
    try {
      JSON.parse(value)
      return true
    } catch {
      return false
    }
  }, [value])

  // 计算行数
  const lines = formattedValue.split('\n')
  const lineCount = lines.length

  // 内容是否需要折叠（超过指定行数）
  const needsCollapse = maxHeight > 0 && lineCount > 20

  return (
    <div style={{ 
      border: '1px solid #d9d9d9', 
      borderRadius: 6,
      overflow: 'hidden',
      background: '#1e1e1e',
    }}>
      {/* 工具栏 */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 12px',
        background: '#2d2d2d',
        borderBottom: '1px solid #3d3d3d',
      }}>
        <Space>
          {title && (
            <Tag color="blue" style={{ margin: 0 }}>{title}</Tag>
          )}
          {language === 'json' && (
            <Tag color={isValidJSON ? 'green' : 'red'} style={{ margin: 0 }}>
              {isValidJSON ? 'JSON' : 'Invalid'}
            </Tag>
          )}
          <span style={{ color: '#888', fontSize: 12 }}>
            {lineCount} 行
          </span>
        </Space>
        
        <Space size="small">
          {language === 'json' && showFormat && (
            <Tooltip title={isFormatted ? '取消格式化' : '格式化 JSON'}>
              <Button 
                type="text" 
                size="small"
                icon={<AlignLeftOutlined />}
                style={{ color: '#fff' }}
                onClick={() => setIsFormatted(!isFormatted)}
              />
            </Tooltip>
          )}
          
          {needsCollapse && (
            <Tooltip title={isCollapsed ? '展开' : '折叠'}>
              <Button 
                type="text" 
                size="small"
                icon={isCollapsed ? <ExpandOutlined /> : <CompressOutlined />}
                style={{ color: '#fff' }}
                onClick={() => setIsCollapsed(!isCollapsed)}
              />
            </Tooltip>
          )}
          
          {showCopy && (
            <Tooltip title="复制">
              <Button 
                type="text" 
                size="small"
                icon={<CopyOutlined />}
                style={{ color: '#fff' }}
                onClick={() => copyToClipboard(formattedValue)}
              />
            </Tooltip>
          )}
        </Space>
      </div>

      {/* 代码区域 */}
      <div style={{ 
        maxHeight: isCollapsed ? maxHeight : 'none',
        overflow: isCollapsed ? 'auto' : 'visible',
        position: 'relative',
      }}>
        <pre style={{ 
          margin: 0, 
          padding: '12px 0',
          fontFamily: 'Consolas, Monaco, "Courier New", monospace',
          fontSize: 13,
          lineHeight: 1.5,
          color: '#d4d4d4',
          overflowX: 'auto',
        }}>
          {showLineNumbers && (
            <div style={{
              display: 'inline-block',
              width: 45,
              textAlign: 'right',
              paddingRight: 16,
              marginRight: 16,
              borderRight: '1px solid #3d3d3d',
              color: '#6e7681',
              userSelect: 'none',
              verticalAlign: 'top',
            }}>
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
          )}
          <code style={{ 
            display: 'inline',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}>
            {formattedValue}
          </code>
        </pre>

        {/* 折叠时的渐变遮罩 */}
        {isCollapsed && needsCollapse && (
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 60,
            background: 'linear-gradient(transparent, #1e1e1e)',
            pointerEvents: 'none',
          }}>
            <Button 
              type="link" 
              size="small"
              onClick={() => setIsCollapsed(false)}
              style={{ 
                position: 'absolute', 
                bottom: 8, 
                left: '50%', 
                transform: 'translateX(-50%)',
                color: '#1890ff',
              }}
            >
              展开全部 {lineCount} 行
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
