import { useState, useCallback, useMemo, memo } from 'react'
import { Card, Table, Button, Space, Modal, message, Popconfirm, Tag, Descriptions } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons'

/**
 * 通用页面布局组件
 * @param {Object} props
 * @param {string} props.title - 页面标题
 * @param {Array} props.columns - 表格列定义
 * @param {Array} props.dataSource - 表格数据
 * @param {boolean} props.loading - 加载状态
 * @param {Object} props.pagination - 分页配置
 * @param {Function} props.onTableChange - 表格变化回调
 * @param {Object} props.selectedRow - 当前选中的行（用于编辑）
 * @param {Function} props.onSelectRow - 选择行回调
 * @param {Function} props.onSave - 保存回调
 * @param {Function} props.onDelete - 删除回调
 * @param {Function} props.onView - 查看回调
 * @param {Function} props.onRefresh - 刷新回调
 * @param {Function} props.onCreate - 新增回调
 * @param {React.Component} props.formComponent - 表单组件
 * @param {boolean} props.modalVisible - 模态框可见性
 * @param {Function} props.onModalClose - 模态框关闭回调
 * @param {Object} props.viewRecord - 查看记录
 * @param {string} props.layout - 布局模式：'split' | 'modal'
 * @param {string} props.modalWidth - 模态框宽度
 * @param {Object} props.extra - 额外的操作按钮
 * @param {Array} props.selectedRows - 选中的行
 * @param {Function} props.onSelectRows - 选择行回调
 * @param {Object} props.rowSelection - 行选择配置
 */
const PageLayout = memo(function PageLayout({
  title = '数据管理',
  columns = [],
  dataSource = [],
  loading = false,
  pagination = { current: 1, pageSize: 10, total: 0 },
  onTableChange,
  selectedRow = null,
  onSelectRow,
  onSave,
  onDelete,
  onView,
  onRefresh,
  onCreate,
  formComponent: FormComponent,
  modalVisible = false,
  onModalClose,
  viewRecord = null,
  layout = 'split', // 'split' | 'modal'
  modalWidth = 600,
  extra,
  selectedRows = [],
  onSelectRows,
  rowSelection,
  formLoading = false,
  statusMap = {},
  user,
  children,
}) {
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewData, setViewData] = useState(null)

  const handleView = useCallback((record) => {
    if (onView) {
      onView(record)
    } else {
      setViewData(record)
      setViewModalVisible(true)
    }
  }, [onView])

  const handleEdit = useCallback((record) => {
    onSelectRow?.(record)
  }, [onSelectRow])

  const handleDelete = useCallback(async (id) => {
    try {
      await onDelete?.(id)
      message.success('删除成功')
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }, [onDelete])

  const handleCreate = useCallback(() => {
    onSelectRow?.({})
    onCreate?.()
  }, [onSelectRow, onCreate])

  // 默认操作列（使用 useMemo 缓存）
  const defaultColumns = useMemo(() => [
    ...columns,
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => {
        const isCreator = user && record.create_by === user.user_id
        return (
          <Space>
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleView(record)} title="查看" />
            {isCreator && (
              <>
                <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} title="编辑" />
                <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id || record.template_id || record.rule_id || record.strategy_id)}>
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} title="删除" />
                </Popconfirm>
              </>
            )}
          </Space>
        )
      },
    },
  ], [columns, user, handleView, handleEdit, handleDelete])

  // 查看模态框
  const renderViewModal = () => (
    <Modal
      title="详情"
      open={viewModalVisible}
      onCancel={() => setViewModalVisible(false)}
      footer={null}
      width={modalWidth}
    >
      {viewData && (
        <Descriptions column={1} bordered size="small">
          {Object.entries(viewData).map(([key, value]) => {
            if (key === 'created_at' || key === 'updated_at') {
              return (
                <Descriptions.Item label={key} key={key}>
                  {value}
                </Descriptions.Item>
              )
            }
            if (key === 'status') {
              return (
                <Descriptions.Item label="状态" key={key}>
                  <Tag color={statusMap[value]?.color}>
                    {statusMap[value]?.text || value}
                  </Tag>
                </Descriptions.Item>
              )
            }
            return (
              <Descriptions.Item label={key} key={key}>
                {typeof value === 'object' ? JSON.stringify(value) : String(value)}
              </Descriptions.Item>
            )
          })}
        </Descriptions>
      )}
    </Modal>
  )

  // 表单模态框
  const renderFormModal = () => (
    <Modal
      title={selectedRow?.id || selectedRow?.template_id || selectedRow?.rule_id || selectedRow?.strategy_id ? '编辑' : '新增'}
      open={modalVisible}
      onCancel={onModalClose}
      footer={null}
      width={modalWidth}
    >
      {FormComponent && (
        <FormComponent
          initialValues={selectedRow || {}}
          onFinish={onSave}
          loading={formLoading}
        />
      )}
    </Modal>
  )

  // 右侧表单面板
  const renderFormPanel = () => {
    if (!selectedRow) return null

    return (
      <aside className="config-panel">
        <Card
          title={selectedRow?.id || selectedRow?.template_id || selectedRow?.rule_id || selectedRow?.strategy_id ? '编辑' : '新增'}
          className="config-card"
        >
          {FormComponent && (
            <FormComponent
              initialValues={selectedRow}
              onFinish={(values) => {
                onSave?.(values)
                onSelectRow?.(null)
              }}
              loading={formLoading}
            />
          )}
        </Card>
      </aside>
    )
  }

  // 左侧列表面板
  const renderListPanel = () => (
    <Card
      title={title}
      style={{ flex: 1, margin: 0, display: 'flex', flexDirection: 'column' }}
      styles={{ body: { flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', padding: 0 } }}
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={onRefresh}>
            刷新
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleCreate}
          >
            新增
          </Button>
          {extra}
        </Space>
      }
    >
      <Table
        columns={defaultColumns}
        dataSource={dataSource}
        rowKey="id"
        loading={loading}
        pagination={{ ...pagination, style: { marginBottom: 8, flexShrink: 0 } }}
        onChange={onTableChange}
        rowSelection={rowSelection}
        style={{ flex: 1, overflow: 'auto' }}
      />
    </Card>
  )

  // 布局渲染
  if (layout === 'split') {
    return (
      <div
        style={{
          display: 'flex',
          gap: 16,
          height: '100dvh',
          margin: -16,
          padding: 16,
          boxSizing: 'border-box',
        }}
      >
        {renderListPanel()}
        {renderFormPanel()}
        {renderViewModal()}
      </div>
    )
  }

  // 模态框布局
  return (
    <div style={{ height: '100%' }}>
      <Card
        title={title}
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={onRefresh}>
              刷新
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
              新增
            </Button>
            {extra}
          </Space>
        }
      >
        <Table
          columns={defaultColumns}
          dataSource={dataSource}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          onChange={onTableChange}
        />
      </Card>
      {renderFormModal()}
      {renderViewModal()}
    </div>
  )
})

export default PageLayout;
