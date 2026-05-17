import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Tag, Popconfirm } from 'antd';
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { caseApi, connectionApi } from '../services/api';
import { useAppMessage } from '../hooks/useAppMessage';
import type { CaseInfo, CaseCreate, ConnectionInfo } from '../types';

const CaseManagement: React.FC = () => {
  const message = useAppMessage();
  const [cases, setCases] = useState<CaseInfo[]>([]);
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<CaseInfo | null>(null);
  const [form] = Form.useForm();

  const loadCases = async () => {
    setLoading(true);
    try {
      const res = await caseApi.list();
      setCases(res.data?.data || []);
    } catch {
      message.error('加载用例失败');
    } finally {
      setLoading(false);
    }
  };

  const loadConnections = async () => {
    try {
      const res = await connectionApi.list();
      setConnections(res.data?.data || []);
    } catch {
      // silently fail
    }
  };

  useEffect(() => {
    loadCases();
    loadConnections();
  }, []);

  const handleCreate = () => {
    setEditingCase(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: CaseInfo) => {
    setEditingCase(record);
    form.setFieldsValue({
      name: record.name,
      description: record.description,
      connection_id: record.connection_id,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: CaseCreate = {
        ...values,
        steps: [{ type: 'send', content: '' }],
      };
      if (editingCase) {
        await caseApi.update(editingCase.id, data);
        message.success('用例更新成功');
      } else {
        await caseApi.create(data);
        message.success('用例创建成功');
      }
      setModalOpen(false);
      loadCases();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await caseApi.delete(id);
      message.success('用例删除成功');
      loadCases();
    } catch {
      message.error('删除失败');
    }
  };

  const handleExecute = async (id: number) => {
    try {
      await caseApi.execute(id);
      message.success('用例开始执行');
    } catch {
      message.error('执行失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '用例名称', dataIndex: 'name', key: 'name' },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '步骤数',
      key: 'steps',
      width: 80,
      render: (_: unknown, record: CaseInfo) => <Tag>{record.steps?.length || 0}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: unknown, record: CaseInfo) => (
        <Space>
          <Button type="primary" size="small" icon={<PlayCircleOutlined />} onClick={() => handleExecute(record.id)}>
            执行
          </Button>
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
        <h2 style={{ color: '#fff', margin: 0 }}>用例管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建用例
        </Button>
      </div>
      <Table
        dataSource={cases}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
      />
      <Modal
        title={editingCase ? '编辑用例' : '新建用例'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={500}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="用例名称" rules={[{ required: true, message: '请输入用例名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="connection_id" label="关联连接">
            <Select
              allowClear
              placeholder="选择连接"
              options={connections.map((c) => ({ label: c.name, value: c.id }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CaseManagement;
