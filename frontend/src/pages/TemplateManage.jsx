import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Button, Space, message, Popconfirm, Modal, Descriptions } from 'antd'
import { EyeOutlined, EditOutlined, DeleteOutlined, CopyOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons'
import PageLayout from '../components/common/PageLayout'
import TemplateForm from '../components/forms/TemplateForm'
import { getTemplates, createTemplate, updateTemplate, deleteTemplate } from '../api/templates'
import { useAuth } from '../context/AuthContext'
import { useTemplates } from '../context/TemplateContext'

const TemplateManage = React.memo(function TemplateManage() {
  const { user } = useAuth()
  const { refreshTemplates } = useTemplates()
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
      const res = await getTemplates({ page, page_size: pageSize })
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
      if (selectedRow?.template_id) {
        await updateTemplate(selectedRow.template_id, values)
        message.success('更新成功')
      } else {
        await createTemplate(values)
        message.success('创建成功')
      }
      setSelectedRow(null)
      fetchData(1, pagination.pageSize)
      refreshTemplates()
    } catch (error) {
      message.error(error.message || '操作失败')
    } finally {
      setFormLoading(false)
    }
  }, [selectedRow, pagination, fetchData, refreshTemplates])

  const handleDelete = useCallback(async (id) => {
    try {
      await deleteTemplate(id)
      message.success('删除成功')
      fetchData(pagination.current, pagination.pageSize)
      refreshTemplates()
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }, [pagination, fetchData, refreshTemplates])

  const handleCopy = useCallback((record) => {
    setSelectedRow({ ...record, name: `${record.name} (副本)`, template_id: undefined })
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
      title: '模板名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '报文预览',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (text) => <code style={{ fontSize: 12 }}>{text}</code>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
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
      title="消息模板列表"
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
      formComponent={TemplateForm}
      formLoading={formLoading}
      user={user}
      extra={extra}
    >
      <Modal
        title="模板详情"
        open={viewModalVisible}
        onCancel={handleViewModalClose}
        footer={null}
        width={600}
      >
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="模板ID">{viewRecord?.template_id}</Descriptions.Item>
          <Descriptions.Item label="模板名称">{viewRecord?.name}</Descriptions.Item>
          <Descriptions.Item label="描述">{viewRecord?.description || '-'}</Descriptions.Item>
          <Descriptions.Item label="报文内容">
            <pre style={{ maxHeight: 300, overflow: 'auto', margin: 0 }}>
              {viewRecord?.content}
            </pre>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{viewRecord?.created_at}</Descriptions.Item>
        </Descriptions>
      </Modal>
    </PageLayout>
  )
})

export default TemplateManage
