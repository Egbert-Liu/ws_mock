import { useState, useEffect } from 'react'
import { Button, Space, message, Popconfirm, Modal, Descriptions } from 'antd'
import { EyeOutlined, EditOutlined, DeleteOutlined, CopyOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons'
import PageLayout from '../components/common/PageLayout'
import ToolResponseForm from '../components/forms/ToolResponseForm'
import { getToolResponses, createToolResponse, updateToolResponse, deleteToolResponse } from '../api/toolResponses'
import { useAuth } from '../context/AuthContext'

export default function ToolResponseManage() {
  const { user } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [selectedRow, setSelectedRow] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewRecord, setViewRecord] = useState(null)

  const fetchData = async (page = 1, pageSize = 10) => {
    setLoading(true)
    try {
      const res = await getToolResponses({ page, page_size: pageSize })
      setData(res.data || [])
      setPagination((prev) => ({ ...prev, total: res.total || 0, current: page, pageSize }))
    } catch (error) {
      message.error(error.message || '获取数据失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleTableChange = (pag) => {
    fetchData(pag.current, pag.pageSize)
  }

  const handleSave = async (values) => {
    setFormLoading(true)
    try {
      if (selectedRow?.id) {
        await updateToolResponse(selectedRow.id, values)
        message.success('更新成功')
      } else {
        await createToolResponse(values)
        message.success('创建成功')
      }
      setSelectedRow(null)
      fetchData(1, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '操作失败')
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteToolResponse(id)
      message.success('删除成功')
      fetchData(pagination.current, pagination.pageSize)
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }

  const handleCopy = (record) => {
    setSelectedRow({ ...record, tool_name: `${record.tool_name} (副本)`, id: undefined })
    message.info('已复制，请修改名称后保存')
  }

  const columns = [
    {
      title: '工具编号',
      dataIndex: 'tool_id',
      key: 'tool_id',
      width: 100,
    },
    {
      title: '工具名称',
      dataIndex: 'tool_name',
      key: 'tool_name',
    },
    {
      title: '工具描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '响应预览',
      dataIndex: 'response',
      key: 'response',
      ellipsis: true,
      render: (text) => <code style={{ fontSize: 12 }}>{text}</code>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
    },
  ]

  return (
    <PageLayout
      layout="split"
      title="工具响应列表"
      columns={columns}
      dataSource={data}
      loading={loading}
      pagination={pagination}
      onTableChange={handleTableChange}
      selectedRow={selectedRow}
      onSelectRow={setSelectedRow}
      onSave={handleSave}
      onDelete={handleDelete}
      onView={(record) => {
        setViewRecord(record)
        setViewModalVisible(true)
      }}
      formComponent={ToolResponseForm}
      formLoading={formLoading}
      user={user}
      extra={
        <Button
          icon={<CopyOutlined />}
          onClick={() => handleCopy(selectedRow)}
          disabled={!selectedRow}
        >
          复制当前
        </Button>
      }
    >
      <Modal
        title="工具响应详情"
        open={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={null}
        width={700}
      >
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="ID">{viewRecord?.id}</Descriptions.Item>
          <Descriptions.Item label="工具编号">{viewRecord?.tool_id}</Descriptions.Item>
          <Descriptions.Item label="工具名称">{viewRecord?.tool_name}</Descriptions.Item>
          <Descriptions.Item label="描述">{viewRecord?.description || '-'}</Descriptions.Item>
          <Descriptions.Item label="响应内容">
            <pre style={{ maxHeight: 300, overflow: 'auto', margin: 0, background: '#f5f5f5', padding: 8 }}>
              {viewRecord?.response}
            </pre>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{viewRecord?.created_at}</Descriptions.Item>
        </Descriptions>
      </Modal>
    </PageLayout>
  )
}
