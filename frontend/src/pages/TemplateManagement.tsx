import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Popconfirm, Tag } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { templateApi } from '../services/api';
import { useAppMessage } from '../hooks/useAppMessage';
import type { TemplateInfo, TemplateCreate } from '../types';

const TemplateManagement: React.FC = () => {
  const message = useAppMessage();
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<TemplateInfo | null>(null);
  const [form] = Form.useForm();

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const res = await templateApi.list();
      setTemplates(res.data?.data || []);
    } catch {
      message.error('加载模板失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTemplates(); }, []);

  const handleCreate = () => {
    setEditingTpl(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: TemplateInfo) => {
    setEditingTpl(record);
    form.setFieldsValue({
      name: record.name,
      content: record.content,
      category: record.category,
      description: record.description,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: TemplateCreate = values;
      if (editingTpl) {
        await templateApi.update(editingTpl.id, data);
        message.success('模板更新成功');
      } else {
        await templateApi.create(data);
        message.success('模板创建成功');
      }
      setModalOpen(false);
      loadTemplates();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await templateApi.delete(id);
      message.success('模板删除成功');
      loadTemplates();
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '模板名称', dataIndex: 'name', key: 'name' },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (cat: string) => <Tag>{cat}</Tag>,
    },
    {
      title: '内容预览',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (content: string) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#999' }}>
          {content.length > 80 ? content.substring(0, 80) + '...' : content}
        </span>
      ),
    },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: TemplateInfo) => (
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
        <h2 style={{ color: '#fff', margin: 0 }}>消息模板管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建模板
        </Button>
      </div>
      <Table dataSource={templates} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20 }} />
      <Modal
        title={editingTpl ? '编辑模板' : '新建模板'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="模板名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="分类" initialValue="default">
            <Select options={[
              { label: '默认', value: 'default' },
              { label: '心跳', value: 'heartbeat' },
              { label: '认证', value: 'auth' },
              { label: '业务', value: 'business' },
            ]} />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item name="content" label="消息内容" rules={[{ required: true }]}>
            <Input.TextArea rows={8} style={{ fontFamily: 'monospace' }} placeholder='{"type":"ping"}' />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TemplateManagement;
