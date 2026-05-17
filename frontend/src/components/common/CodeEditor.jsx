/**
 * 代码/JSON 编辑器组件
 * 支持：格式化、校验、语法高亮
 * 
 * @param {boolean} templateMode - 模板模式，开启后禁用 JSON 校验（用于支持 {{variable}} 等插值语法）
 */

import { useState, useMemo, useEffect } from 'react'
import { Button, Space, Tag, message } from 'antd'
import { 
  CopyOutlined, 
  ExpandOutlined,
  AlignLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ThunderboltOutlined,
  EditOutlined
} from '@ant-design/icons'

// 格式化 JSON
const formatJSON = (str, indent = 2) => {
  try {
    if (typeof str === 'string') {
      const parsed = JSON.parse(str)
      return { success: true, result: JSON.stringify(parsed, null, indent) }
    }
    return { success: true, result: JSON.stringify(str, null, indent) }
  } catch (e) {
    return { success: false, result: e.message }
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

export default function CodeEditor({ 
  value, 
  onChange,
  placeholder = '输入 JSON 内容...',
  height = 200,
  language = 'json',
  templateMode = false,  // 新增：模板模式
}) {
  const [localValue, setLocalValue] = useState(value || '')
  const [isValid, setIsValid] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [isFormatted, setIsFormatted] = useState(false)

  // 同步外部值
  useEffect(() => {
    if (value !== undefined) {
      setLocalValue(value)
      // 非模板模式下才进行 JSON 校验
      if (language === 'json' && !templateMode) {
        validateJSON(value)
      }
    }
  }, [value])

  // 验证 JSON（非模板模式）
  const validateJSON = (str) => {
    if (!str || !str.trim()) {
      setIsValid(true)
      setErrorMsg('')
      return true
    }
    try {
      JSON.parse(str)
      setIsValid(true)
      setErrorMsg('')
      return true
    } catch (e) {
      setIsValid(false)
      setErrorMsg(e.message)
      return false
    }
  }

  // 处理输入
  const handleChange = (e) => {
    const newValue = e.target.value
    setLocalValue(newValue)
    
    // 非模板模式下才进行校验
    if (language === 'json' && !templateMode) {
      validateJSON(newValue)
    }
    
    onChange?.(newValue)
  }

  // 格式化
  const handleFormat = () => {
    if (language !== 'json' || templateMode) return
    
    const result = formatJSON(localValue)
    if (result.success) {
      setLocalValue(result.result)
      setIsFormatted(true)
      onChange?.(result.result)
      message.success('格式化成功')
    } else {
      message.error('格式化失败: ' + result.result)
    }
  }

  // 压缩
  const handleCompress = () => {
    if (language !== 'json' || templateMode) return
    
    try {
      const parsed = JSON.parse(localValue)
      const compressed = JSON.stringify(parsed)
      setLocalValue(compressed)
      setIsFormatted(false)
      onChange?.(compressed)
      message.success('压缩成功')
    } catch (e) {
      message.error('压缩失败: ' + e.message)
    }
  }

  // 计算行数
  const lineCount = localValue.split('\n').length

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
          {templateMode && (
            <Tag color="orange" icon={<EditOutlined />} style={{ margin: 0 }}>
              模板模式
            </Tag>
          )}
          {language === 'json' && !templateMode && (
            <Tag 
              color={isValid ? 'green' : 'red'} 
              icon={isValid ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
              style={{ margin: 0 }}
            >
              {isValid ? 'Valid JSON' : 'Invalid'}
            </Tag>
          )}
          {language === 'python' && (
            <Tag color="blue" style={{ margin: 0 }}>Python</Tag>
          )}
          {language === 'code' && (
            <Tag color="purple" style={{ margin: 0 }}>Code</Tag>
          )}
          <span style={{ color: '#888', fontSize: 12 }}>
            {lineCount} 行
          </span>
        </Space>
        
        <Space size="small">
          {language === 'json' && !templateMode && (
            <>
              <Button 
                type="text" 
                size="small"
                icon={<AlignLeftOutlined />}
                style={{ color: '#fff' }}
                onClick={handleFormat}
                title="格式化"
              />
              <Button 
                type="text" 
                size="small"
                icon={<ThunderboltOutlined />}
                style={{ color: '#fff' }}
                onClick={handleCompress}
                title="压缩"
              />
            </>
          )}
          
          <Button 
            type="text" 
            size="small"
            icon={<CopyOutlined />}
            style={{ color: '#fff' }}
            onClick={() => copyToClipboard(localValue)}
            title="复制"
          />
        </Space>
      </div>

      {/* 编辑区域 */}
      <textarea
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        style={{
          width: '100%',
          minHeight: height,
          padding: '12px',
          margin: 0,
          border: 'none',
          outline: 'none',
          resize: 'vertical',
          fontFamily: 'Consolas, Monaco, "Courier New", monospace',
          fontSize: 13,
          lineHeight: 1.5,
          color: '#d4d4d4',
          background: '#1e1e1e',
        }}
      />

      {/* 错误信息（非模板模式） */}
      {errorMsg && !templateMode && (
        <div style={{
          padding: '8px 12px',
          background: '#2d1f1f',
          color: '#ff7875',
          fontSize: 12,
          borderTop: '1px solid #753333',
        }}>
          {errorMsg}
        </div>
      )}
    </div>
  )
}
