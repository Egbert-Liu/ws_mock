import { Modal, Form, Input, Button, Space } from 'antd'

const { TextArea } = Input

export default function FormModal({
  open,
  onCancel,
  onOk,
  title,
  form,
  width = 600,
  loading = false,
}) {
  return (
    <Modal
      title={title}
      open={open}
      onCancel={onCancel}
      footer={null}
      width={width}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onOk}
        style={{ marginTop: 16 }}
      >
        {FormModal.children}
      </Form>
    </Modal>
  )
}

FormModal.Form = ({ form, onFinish, children }) => (
  <Form form={form} layout="vertical" onFinish={onFinish}>
    {children}
  </Form>
)

FormModal.Footer = ({ onCancel, loading, okText = '确定', cancelText = '取消' }) => (
  <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
    <Button onClick={onCancel}>{cancelText}</Button>
    <Button type="primary" htmlType="submit" loading={loading}>
      {okText}
    </Button>
  </Space>
)
