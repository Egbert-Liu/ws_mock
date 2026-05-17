import { useState, useEffect, useCallback } from 'react'
import { message } from 'antd'

/**
 * 通用 CRUD 页面 Hook
 * @param {Object} options
 * @param {Function} options.getList - 获取列表 API
 * @param {Function} options.createItem - 创建项 API
 * @param {Function} options.updateItem - 更新项 API
 * @param {Function} options.deleteItem - 删除项 API
 * @param {Function} options.getItem - 获取单项 API（可选）
 * @param {string} options.idField - ID 字段名（默认 'id'）
 * @param {number} options.defaultPageSize - 默认每页条数（默认 10）
 * @param {Function} options.onAfterSave - 保存后回调（可选）
 * @param {Function} options.onAfterDelete - 删除后回调（可选）
 */
export default function useCrudPage({
  getList,
  createItem,
  updateItem,
  deleteItem,
  getItem,
  idField = 'id',
  defaultPageSize = 10,
  onAfterSave,
  onAfterDelete,
} = {}) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: defaultPageSize,
    total: 0,
  })
  const [selectedRow, setSelectedRow] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewRecord, setViewRecord] = useState(null)

  // 获取列表数据
  const fetchData = useCallback(async (page = 1, pageSize = defaultPageSize) => {
    if (!getList) return
    
    setLoading(true)
    try {
      const res = await getList({ page, page_size: pageSize })
      setData(res.data || res.items || [])
      setPagination((prev) => ({
        ...prev,
        total: res.total || 0,
        current: page,
        pageSize,
      }))
    } catch (error) {
      message.error(error.message || '获取数据失败')
    } finally {
      setLoading(false)
    }
  }, [getList, defaultPageSize])

  // 初始化加载
  useEffect(() => {
    fetchData()
  }, [fetchData])

  // 表格变化处理
  const handleTableChange = useCallback((pag) => {
    fetchData(pag.current, pag.pageSize)
  }, [fetchData])

  // 保存（创建或更新）
  const handleSave = useCallback(async (values) => {
    if (!createItem || !updateItem) return
    
    setFormLoading(true)
    try {
      const id = selectedRow?.[idField]
      if (id) {
        await updateItem(id, values)
        message.success('更新成功')
      } else {
        await createItem(values)
        message.success('创建成功')
      }
      setSelectedRow(null)
      fetchData(1, pagination.pageSize)
      onAfterSave?.()
    } catch (error) {
      message.error(error.message || '操作失败')
    } finally {
      setFormLoading(false)
    }
  }, [selectedRow, idField, createItem, updateItem, fetchData, pagination.pageSize, onAfterSave])

  // 删除
  const handleDelete = useCallback(async (id) => {
    if (!deleteItem) return
    
    try {
      await deleteItem(id)
      message.success('删除成功')
      fetchData(pagination.current, pagination.pageSize)
      onAfterDelete?.()
    } catch (error) {
      message.error(error.message || '删除失败')
    }
  }, [deleteItem, fetchData, pagination.current, pagination.pageSize, onAfterDelete])

  // 复制
  const handleCopy = useCallback((record, additionalFields = {}) => {
    setSelectedRow({
      ...record,
      [idField]: undefined,
      ...additionalFields,
    })
    message.info('已复制，请修改后保存')
  }, [idField])

  // 查看
  const handleView = useCallback((record) => {
    setViewRecord(record)
    setViewModalVisible(true)
  }, [])

  // 编辑
  const handleEdit = useCallback((record) => {
    setSelectedRow(record)
  }, [])

  // 新增
  const handleCreate = useCallback(() => {
    setSelectedRow({})
  }, [])

  // 取消编辑
  const handleCancel = useCallback(() => {
    setSelectedRow(null)
  }, [])

  // 获取单项详情（如果需要）
  const loadItemDetail = useCallback(async (id) => {
    if (!getItem) return null
    
    try {
      const res = await getItem(id)
      return res.data || res
    } catch (error) {
      message.error(error.message || '获取数据详情失败')
      return null
    }
  }, [getItem])

  return {
    // 状态
    data,
    loading,
    pagination,
    selectedRow,
    formLoading,
    viewModalVisible,
    viewRecord,
    
    // 状态设置函数
    setData,
    setLoading,
    setPagination,
    setSelectedRow,
    setFormLoading,
    setViewModalVisible,
    setViewRecord,
    
    // 操作函数
    fetchData,
    handleTableChange,
    handleSave,
    handleDelete,
    handleCopy,
    handleView,
    handleEdit,
    handleCreate,
    handleCancel,
    loadItemDetail,
    
    // 辅助函数
    isEditing: !!selectedRow,
    isCreating: selectedRow && !selectedRow?.[idField],
    isUpdating: selectedRow && !!selectedRow?.[idField],
  }
}
