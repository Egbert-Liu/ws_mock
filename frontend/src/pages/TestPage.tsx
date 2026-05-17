import React, { useState } from 'react';
import { Select, Button, Tag, Empty, Collapse, Input, Switch, InputNumber, Divider } from 'antd';
import { SendOutlined, LinkOutlined, DisconnectOutlined, SettingOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useWsStore } from '../stores/wsStore';
import { useAuthStore } from '../stores/authStore';
import { connectionApi, templateApi, ruleApi, variableApi } from '../services/api';
import { formatTimestamp, tryParseJson, replaceVariables } from '../utils';
import { useAppMessage } from '../hooks/useAppMessage';
import type { ConnectionInfo, TemplateInfo, RuleInfo, VariableInfo } from '../types';

const { TextArea } = Input;

const TestPage: React.FC = () => {
  const message = useAppMessage();
  const { status, messages, connect, disconnect, sendMessage, clearMessages } = useWsStore();
  const user = useAuthStore((s) => s.user);
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [rules, setRules] = useState<RuleInfo[]>([]);
  const [variables, setVariables] = useState<VariableInfo[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<number | null>(null);
  const [messageContent, setMessageContent] = useState('');
  const [activePanel, setActivePanel] = useState<string | string[]>('');
  const [wsUrl, setWsUrl] = useState('ws://localhost:8080/ws');
  const [authType, setAuthType] = useState<string>('none');
  const [authToken, setAuthToken] = useState('');
  const [heartbeatEnabled, setHeartbeatEnabled] = useState(false);
  const [heartbeatInterval, setHeartbeatInterval] = useState(30);
  const [heartbeatContent, setHeartbeatContent] = useState('{"type":"ping"}');
  const [selectedRules, setSelectedRules] = useState<number[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const [filterConnection, setFilterConnection] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const [newVarName, setNewVarName] = useState('');
  const [newVarValue, setNewVarValue] = useState('');

  React.useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [connRes, tplRes, ruleRes, varRes] = await Promise.all([
        connectionApi.list(),
        templateApi.list(),
        ruleApi.list(),
        variableApi.list(),
      ]);
      setConnections(connRes.data?.data || []);
      setTemplates(tplRes.data?.data || []);
      setRules(ruleRes.data?.data || []);
      setVariables(varRes.data?.data || []);
    } catch {
      // silently fail
    }
  };

  const handleConnect = () => {
    if (status === 'connected') {
      disconnect();
    } else {
      connect(wsUrl);
    }
  };

  const handleSend = () => {
    if (!messageContent.trim()) {
      message.warning('请输入消息内容');
      return;
    }
    const varMap: Record<string, string> = {};
    variables.forEach((v) => {
      varMap[v.name] = v.value;
    });
    const finalContent = replaceVariables(messageContent, varMap);
    sendMessage(finalContent);
  };

  const handleTemplateSelect = (tplId: number) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setMessageContent(tpl.content);
    }
  };

  const handleConnectionSelect = (connId: number) => {
    const conn = connections.find((c) => c.id === connId);
    if (conn) {
      setSelectedConnection(connId);
      setWsUrl(conn.ws_url);
      setAuthType(conn.auth_type);
    }
  };

  const addVariable = async () => {
    if (!newVarName.trim() || !newVarValue.trim()) return;
    try {
      await variableApi.create({ name: newVarName, value: newVarValue });
      setNewVarName('');
      setNewVarValue('');
      loadData();
      message.success('变量添加成功');
    } catch {
      message.error('变量添加失败');
    }
  };

  const deleteVariable = async (id: number) => {
    try {
      await variableApi.delete(id);
      loadData();
      message.success('变量删除成功');
    } catch {
      message.error('变量删除失败');
    }
  };

  const filteredMessages = messages.filter((msg) => {
    if (filterType !== 'all' && msg.type !== filterType) return false;
    return true;
  });

  const statusColor = status === 'connected' ? '#52c41a' : status === 'connecting' ? '#faad14' : '#ff4d4f';
  const statusText = status === 'connected' ? '已连接' : status === 'connecting' ? '连接中...' : '未连接';

  const panelItems = [
    {
      key: '1',
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', paddingRight: 8 }}>
          <span style={{ color: '#fff', fontWeight: 500 }}>1. WebSocket 连接配置</span>
          <Tag color={status === 'connected' ? 'success' : 'error'}>{statusText}</Tag>
        </div>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Select
              placeholder="选择已保存的连接"
              style={{ flex: 1 }}
              value={selectedConnection}
              onChange={handleConnectionSelect}
              options={connections.map((c) => ({ label: c.name, value: c.id }))}
              allowClear
            />
          </div>
          <Input
            placeholder="WebSocket URL (e.g., ws://localhost:8080/ws)"
            value={wsUrl}
            onChange={(e) => setWsUrl(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ color: '#999', fontSize: 12 }}>超时:</span>
            <InputNumber min={1} max={300} defaultValue={30} style={{ width: 80 }} />
            <span style={{ color: '#999', fontSize: 12 }}>秒</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Switch checked={true} size="small" />
            <span style={{ color: '#999', fontSize: 12 }}>自动重连</span>
          </div>
          <Button
            type="primary"
            danger={status === 'connected'}
            icon={status === 'connected' ? <DisconnectOutlined /> : <LinkOutlined />}
            onClick={handleConnect}
            block
          >
            {status === 'connected' ? '断开连接' : '建立连接'}
          </Button>
        </div>
      ),
    },
    {
      key: '2',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>2. 认证配置</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Select
            value={authType}
            onChange={setAuthType}
            options={[
              { label: '无认证', value: 'none' },
              { label: 'Token 认证', value: 'token' },
              { label: 'Basic 认证', value: 'basic' },
            ]}
          />
          {authType === 'token' && (
            <Input.Password placeholder="请输入 Token" value={authToken} onChange={(e) => setAuthToken(e.target.value)} />
          )}
          {authType === 'basic' && (
            <>
              <Input placeholder="用户名" />
              <Input.Password placeholder="密码" />
            </>
          )}
        </div>
      ),
    },
    {
      key: '3',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>3. 消息发送</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Select
            placeholder="选择消息模板"
            style={{ width: '100%' }}
            value={selectedTemplate}
            onChange={handleTemplateSelect}
            options={templates.map((t) => ({ label: t.name, value: t.id }))}
            allowClear
          />
          <TextArea
            rows={6}
            placeholder='输入消息内容 (JSON 格式)'
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            style={{ fontFamily: 'monospace' }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              size="small"
              onClick={() => {
                const { formatted } = tryParseJson(messageContent);
                setMessageContent(formatted);
              }}
            >
              格式化
            </Button>
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={handleSend}
              disabled={status !== 'connected'}
            >
              发送
            </Button>
          </div>
        </div>
      ),
    },
    {
      key: '4',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>4. 心跳配置</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Switch checked={heartbeatEnabled} onChange={setHeartbeatEnabled} size="small" />
            <span style={{ color: '#999', fontSize: 12 }}>启用自动心跳</span>
          </div>
          {heartbeatEnabled && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ color: '#999', fontSize: 12 }}>间隔:</span>
                <InputNumber min={1} max={3600} value={heartbeatInterval} onChange={(v) => setHeartbeatInterval(v || 30)} style={{ width: 100 }} />
                <span style={{ color: '#999', fontSize: 12 }}>秒</span>
              </div>
              <Select
                placeholder="选择心跳模板"
                style={{ width: '100%' }}
                options={templates.map((t) => ({ label: t.name, value: t.id }))}
              />
              <TextArea
                rows={3}
                placeholder="心跳消息内容"
                value={heartbeatContent}
                onChange={(e) => setHeartbeatContent(e.target.value)}
                style={{ fontFamily: 'monospace' }}
              />
            </>
          )}
        </div>
      ),
    },
    {
      key: '5',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>5. 响应规则选择</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rules.length === 0 ? (
            <div style={{ color: '#666', textAlign: 'center', padding: '12px 0' }}>暂无响应规则</div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  background: '#1a1a1a',
                  borderRadius: 4,
                  border: '1px solid #303030',
                }}
              >
                <span style={{ color: '#ccc', fontSize: 13 }}>{rule.name}</span>
                <Switch
                  size="small"
                  checked={selectedRules.includes(rule.id)}
                  onChange={(checked) => {
                    setSelectedRules(checked ? [...selectedRules, rule.id] : selectedRules.filter((id) => id !== rule.id));
                  }}
                />
              </div>
            ))
          )}
        </div>
      ),
    },
    {
      key: '6',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>6. 全局变量配置</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {variables.map((v) => (
            <div
              key={v.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 12px',
                background: '#1a1a1a',
                borderRadius: 4,
                border: '1px solid #303030',
              }}
            >
              <div>
                <span style={{ color: '#1677ff', fontSize: 12 }}>{`{{${v.name}}}`}</span>
                <span style={{ color: '#999', fontSize: 12, marginLeft: 8 }}> = {v.value}</span>
              </div>
              <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => deleteVariable(v.id)} />
            </div>
          ))}
          <Divider style={{ margin: '8px 0', borderColor: '#303030' }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <Input placeholder="变量名" value={newVarName} onChange={(e) => setNewVarName(e.target.value)} style={{ flex: 1 }} />
            <Input placeholder="变量值" value={newVarValue} onChange={(e) => setNewVarValue(e.target.value)} style={{ flex: 1 }} />
            <Button type="primary" icon={<PlusOutlined />} onClick={addVariable} size="small" />
          </div>
        </div>
      ),
    },
    {
      key: '7',
      label: <span style={{ color: '#fff', fontWeight: 500 }}>7. 响应解析变量</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input placeholder="变量名" />
          <Input placeholder="JSONPath 表达式 (e.g., $.data.token)" />
          <Button type="dashed" icon={<PlusOutlined />} block>添加解析规则</Button>
          <div style={{ color: '#666', fontSize: 12, textAlign: 'center', marginTop: 8 }}>
            从接收到的消息中自动提取变量值
          </div>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden', height: 'calc(100vh - 96px)' }}>
      {/* 左侧主区域 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid #1a1a1a', overflow: 'hidden' }}>
        {/* 筛选栏 */}
        <div style={{
          display: 'flex',
          gap: 12,
          padding: '12px 16px',
          borderBottom: '1px solid #1a1a1a',
          background: '#0a0a0a',
          alignItems: 'center',
        }}>
          <Select
            value={filterConnection}
            onChange={setFilterConnection}
            style={{ width: 150 }}
            options={[{ label: '全部连接', value: 'all' }, ...connections.map((c) => ({ label: c.name, value: String(c.id) }))]}
            size="small"
          />
          <Select
            value={filterType}
            onChange={setFilterType}
            style={{ width: 120 }}
            options={[
              { label: '全部', value: 'all' },
              { label: '发送', value: 'send' },
              { label: '接收', value: 'receive' },
              { label: '系统', value: 'system' },
              { label: '错误', value: 'error' },
            ]}
            size="small"
          />
          <div style={{ flex: 1 }} />
          <Button size="small" onClick={clearMessages}>清空</Button>
        </div>

        {/* 消息展示区 */}
        <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
          {filteredMessages.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              height: '100%',
              color: '#555',
            }}>
              <Empty
                description={<span style={{ color: '#555' }}>暂无消息</span>}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 4,
                    background: msg.type === 'send' ? '#111a2c' : msg.type === 'receive' ? '#0d1117' : msg.type === 'error' ? '#2a1215' : '#141414',
                    border: '1px solid',
                    borderColor: msg.type === 'send' ? '#1a3050' : msg.type === 'receive' ? '#1a2332' : msg.type === 'error' ? '#3a1a1a' : '#1a1a1a',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Tag
                      color={msg.type === 'send' ? 'blue' : msg.type === 'receive' ? 'green' : msg.type === 'error' ? 'red' : 'default'}
                      style={{ margin: 0, fontSize: 11 }}
                    >
                      {msg.type === 'send' ? '发送' : msg.type === 'receive' ? '接收' : msg.type === 'error' ? '错误' : '系统'}
                    </Tag>
                    <span style={{ color: '#555', fontSize: 11 }}>{formatTimestamp(msg.timestamp)}</span>
                  </div>
                  <pre style={{
                    margin: 0,
                    color: '#ddd',
                    fontSize: 12,
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}>
                    {msg.content}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 右侧配置面板 */}
      <div style={{
        width: 380,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: '#0a0a0a',
      }}>
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid #1a1a1a',
          fontWeight: 600,
          color: '#fff',
          fontSize: 14,
        }}>
          <SettingOutlined style={{ marginRight: 8 }} />
          配置面板
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <Collapse
            activeKey={activePanel}
            onChange={(keys) => setActivePanel(keys)}
            ghost
            expandIconPosition="end"
            style={{ background: 'transparent' }}
            items={panelItems}
          />
        </div>
      </div>
    </div>
  );
};

export default TestPage;
