import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Button, Space, message, Popconfirm, Tag, Modal, Descriptions } from 'antd'
import { EyeOutlined, EditOutlined, DeleteOutlined, CopyOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons'
import PageLayout from '../components/common/PageLayout'
import RuleForm from '../components/forms/RuleForm'
import { getRules, createRule, updateRule, deleteRule } from '../api/rules'
import { useAuth } from '../context/AuthContext'

const RuleManage = React.memo(function RuleManage() {
  const { user } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [selectedRow, setSelectedRow] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewRecord, setViewRecord] = useState(null)

  const fetchData = useCallback(async (page = 1, pageSize = 10) => {
    setLoading(true)
    try {
      const res = await getRules({ page, page_size: pageSize })
      setData(res.data || [])
      setPagination((prev) => ({ ...prev, total: res.total || 0, current: page, pageSize }))
    } catch (error) {
      message.error(error.message || '获取数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleTableChange = useCallback((pag) => {
    fetchData(pag.current, pag.pageSize)
  }, [fetchData])

  const handleSave = useCallback(async (values) => {
    setFormLoading(true)
    try {
      if (selectedRow?.rule_id) {
        await updateRule(selectedRow.rule_id, values)
        message.success('更新成功')
      } else {
        await createRule(values)
        message.success('创建成功')
      }
      setSelectedRow(null)
      fetchData(1, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '操作失败')
    } finally {
      setFormLoading(false)
    }
  }, [selectedRow, pagination, fetchData])

  const handleDelete = useCallback(async (id) => {
    try {
      await deleteRule(id)
      message.success('删除成功')
      fetchData(pagination.current, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }, [pagination, fetchData])

  const handleCopy = useCallback((record) => {
    setSelectedRow({ ...record, name: `${record.name} (副本)`, rule_id: undefined })
    message.info('已复制，请修改名称后保存')
  }, [])

  const handleView = useCallback((record) => {
    setViewRecord(record)
    setViewModalVisible(true)
  }, [])

  const handleViewModalClose = useCallback(() => {
    setViewModalVisible(false)
  }, [])

  const columns = useMemo(() => [
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      sorter: (a, b) => a.priority - b.priority,
      render: (val) => (
        <Tag color={val <= 10 ? 'red' : val <= 50 ? 'orange' : val <= 100 ? 'blue' : 'default'}>
          P{val}
        </Tag>
      ),
    },
    {
      title: '规则名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '规则描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '绑定类型',
      dataIndex: 'is_use_strategy',
      key: 'is_use_strategy',
      render: (val) => (
        <Tag color={val ? 'purple' : 'blue'}>
          {val ? '策略' : '模板'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
    },
  ], [])

  const extra = useMemo(() => (
    <Button
      icon={<CopyOutlined />}
      onClick={() => handleCopy(selectedRow)}
      disabled={!selectedRow}
    >
      复制当前
    </Button>
  ), [selectedRow, handleCopy])

  return (
    <PageLayout
      layout="split"
      title="响应规则列表"
      columns={columns}
      dataSource={data}
      loading={loading}
      pagination={pagination}
      onTableChange={handleTableChange}
      selectedRow={selectedRow}
      onSelectRow={setSelectedRow}
      onSave={handleSave}
      onDelete={handleDelete}
      onView={handleView}
      formComponent={RuleForm}
      formLoading={formLoading}
      user={user}
      extra={extra}
    >
      <Modal
        title="规则详情"
        open={viewModalVisible}
        onCancel={handleViewModalClose}
        footer={null}
        width={700}
      >
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="规则ID">{viewRecord?.rule_id}</Descriptions.Item>
          <Descriptions.Item label="规则名称">{viewRecord?.name}</Descriptions.Item>
          <Descriptions.Item label="优先级">
            <Tag color={viewRecord?.priority <= 10 ? 'red' : viewRecord?.priority <= 50 ? 'orange' : viewRecord?.priority <= 100 ? 'blue' : 'default'}>
              P{viewRecord?.priority}（数值越小优先级越高）
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="描述">{viewRecord?.description || '-'}</Descriptions.Item>
          <Descriptions.Item label="绑定类型">
            <Tag color={viewRecord?.is_use_strategy ? 'purple' : 'blue'}>
              {viewRecord?.is_use_strategy ? '策略' : '模板'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{viewRecord?.created_at}</Descriptions.Item>
        </Descriptions>
      </Modal>
    </PageLayout>
  )
})

export default RuleManage
