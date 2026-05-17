import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Space, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { strategyApi } from '../services/api';
import { useAppMessage } from '../hooks/useAppMessage';
import type { StrategyInfo, StrategyCreate } from '../types';

const StrategyManagement: React.FC = () => {
  const message = useAppMessage();
  const [strategies, setStrategies] = useState<StrategyInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<StrategyInfo | null>(null);
  const [form] = Form.useForm();

  const loadStrategies = async () => {
    setLoading(true);
    try {
      const res = await strategyApi.list();
      setStrategies(res.data?.data || []);
    } catch {
      message.error('加载策略失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStrategies(); }, []);

  const handleCreate = () => {
    setEditingStrategy(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: StrategyInfo) => {
    setEditingStrategy(record);
    form.setFieldsValue({ name: record.name, script: record.script, description: record.description });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: StrategyCreate = values;
      if (editingStrategy) {
        await strategyApi.update(editingStrategy.id, data);
        message.success('策略更新成功');
      } else {
        await strategyApi.create(data);
        message.success('策略创建成功');
      }
      setModalOpen(false);
      loadStrategies();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await strategyApi.delete(id);
      message.success('策略删除成功');
      loadStrategies();
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '策略名称', dataIndex: 'name', key: 'name' },
    {
      title: '脚本预览',
      dataIndex: 'script',
      key: 'script',
      ellipsis: true,
      render: (script: string) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#999' }}>
          {script.length > 100 ? script.substring(0, 100) + '...' : script}
        </span>
      ),
    },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: StrategyInfo) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ color: '#fff', margin: 0 }}>策略管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建策略</Button>
      </div>
      <Table dataSource={strategies} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20 }} />
      <Modal
        title={editingStrategy ? '编辑策略' : '新建策略'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={700}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="策略名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item name="script" label="Python 脚本" rules={[{ required: true }]}>
            <Input.TextArea
              rows={12}
              style={{ fontFamily: 'monospace', fontSize: 13 }}
              placeholder={`# 策略脚本示例\ndef handle_message(message):\n    data = json.loads(message)\n    if data.get("type") == "ping":\n        return {"type": "pong"}\n    return None`}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StrategyManagement;
