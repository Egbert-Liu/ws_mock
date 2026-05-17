import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Popconfirm, Switch, InputNumber, Tag } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { ruleApi, connectionApi, templateApi, strategyApi } from '../services/api';
import { useAppMessage } from '../hooks/useAppMessage';
import type { RuleInfo, RuleCreate, ConnectionInfo, TemplateInfo, StrategyInfo } from '../types';

const RuleManagement: React.FC = () => {
  const message = useAppMessage();
  const [rules, setRules] = useState<RuleInfo[]>([]);
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [strategies, setStrategies] = useState<StrategyInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleInfo | null>(null);
  const [form] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    try {
      const [ruleRes, connRes, tplRes, stratRes] = await Promise.all([
        ruleApi.list(),
        connectionApi.list(),
        templateApi.list(),
        strategyApi.list(),
      ]);
      setRules(ruleRes.data?.data || []);
      setConnections(connRes.data?.data || []);
      setTemplates(tplRes.data?.data || []);
      setStrategies(stratRes.data?.data || []);
    } catch {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = () => {
    setEditingRule(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: RuleInfo) => {
    setEditingRule(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: RuleCreate = values;
      if (editingRule) {
        await ruleApi.update(editingRule.id, data);
        message.success('规则更新成功');
      } else {
        await ruleApi.create(data);
        message.success('规则创建成功');
      }
      setModalOpen(false);
      loadData();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await ruleApi.delete(id);
      message.success('规则删除成功');
      loadData();
    } catch {
      message.error('删除失败');
    }
  };

  const handleToggle = async (id: number, enabled: boolean) => {
    try {
      await ruleApi.update(id, { enabled });
      loadData();
    } catch {
      message.error('操作失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '规则名称', dataIndex: 'name', key: 'name' },
    {
      title: '匹配类型',
      dataIndex: 'match_type',
      key: 'match_type',
      width: 100,
      render: (type: string) => <Tag>{type}</Tag>,
    },
    { title: '匹配模式', dataIndex: 'match_pattern', key: 'match_pattern', ellipsis: true },
    {
      title: '响应类型',
      dataIndex: 'response_type',
      key: 'response_type',
      width: 100,
      render: (type: string) => <Tag color={type === 'template' ? 'blue' : type === 'strategy' ? 'green' : 'default'}>{type}</Tag>,
    },
    { title: '优先级', dataIndex: 'priority', key: 'priority', width: 80 },
    {
      title: '启用',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 80,
      render: (enabled: boolean, record: RuleInfo) => (
        <Switch size="small" checked={enabled} onChange={(v) => handleToggle(record.id, v)} />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: RuleInfo) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const responseType = Form.useWatch('response_type', form);

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ color: '#fff', margin: 0 }}>响应规则管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建规则</Button>
      </div>
      <Table dataSource={rules} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20 }} />
      <Modal
        title={editingRule ? '编辑规则' : '新建规则'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={550}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="规则名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="match_type" label="匹配类型" rules={[{ required: true }]}>
            <Select options={[
              { label: '包含 (contains)', value: 'contains' },
              { label: '正则 (regex)', value: 'regex' },
              { label: '精确 (exact)', value: 'exact' },
              { label: 'JSONPath', value: 'json_path' },
            ]} />
          </Form.Item>
          <Form.Item name="match_pattern" label="匹配模式" rules={[{ required: true }]}>
            <Input placeholder="输入匹配内容或正则表达式" />
          </Form.Item>
          <Form.Item name="response_type" label="响应类型">
            <Select options={[
              { label: '无', value: 'none' },
              { label: '模板响应', value: 'template' },
              { label: '策略响应', value: 'strategy' },
            ]} />
          </Form.Item>
          {responseType === 'template' && (
            <Form.Item name="response_ref_id" label="关联模板">
              <Select options={templates.map((t) => ({ label: t.name, value: t.id }))} />
            </Form.Item>
          )}
          {responseType === 'strategy' && (
            <Form.Item name="response_ref_id" label="关联策略">
              <Select options={strategies.map((s) => ({ label: s.name, value: s.id }))} />
            </Form.Item>
          )}
          <Form.Item name="priority" label="优先级">
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="connection_id" label="关联连接">
            <Select allowClear options={connections.map((c) => ({ label: c.name, value: c.id }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default RuleManagement;
