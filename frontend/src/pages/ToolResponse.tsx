import React from 'react';
import { Card, Empty } from 'antd';

const ToolResponse: React.FC = () => {
  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ color: '#fff', marginBottom: 16 }}>工具响应管理</h2>
      <Card style={{ background: '#141414', border: '1px solid #303030' }}>
        <Empty description={<span style={{ color: '#555' }}>工具响应功能开发中...</span>} />
      </Card>
    </div>
  );
};

export default ToolResponse;
