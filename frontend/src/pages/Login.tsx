import React from 'react';
import { Form, Input, Button, Card } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { useAppMessage } from '../hooks/useAppMessage';
import type { LoginRequest } from '../types';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const message = useAppMessage();
  const [loading, setLoading] = React.useState(false);

  const onFinish = async (values: LoginRequest) => {
    setLoading(true);
    try {
      const res = await authApi.login(values);
      const data = (res.data?.data || res.data) as import('../types').TokenResponse;
      setAuth(
        { id: 0, username: values.username, email: null, role_id: 1, is_active: true },
        data.access_token,
        data.refresh_token
      );
      message.success('登录成功');
      navigate('/');
    } catch {
      message.error('登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: '#000',
    }}>
      <Card
        style={{
          width: 400,
          background: '#141414',
          border: '1px solid #303030',
          borderRadius: 8,
        }}
        styles={{ body: { padding: '40px 32px' } }}
      >
        <h1 style={{
          color: '#fff',
          textAlign: 'center',
          marginBottom: 40,
          fontSize: 24,
          fontWeight: 600,
        }}>
          WebSocket 测试平台
        </h1>
        <Form<LoginRequest> onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input
              prefix={<UserOutlined style={{ color: '#666' }} />}
              placeholder="用户名"
              style={{ background: '#1a1a1a', borderColor: '#303030', color: '#fff' }}
            />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#666' }} />}
              placeholder="密码"
              style={{ background: '#1a1a1a', borderColor: '#303030', color: '#fff' }}
            />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{
                height: 44,
                fontSize: 16,
                background: '#1677ff',
                borderRadius: 6,
              }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>
        <div style={{ textAlign: 'center', color: '#666', fontSize: 12 }}>
          默认账号: admin / admin123
        </div>
      </Card>
    </div>
  );
};

export default Login;
