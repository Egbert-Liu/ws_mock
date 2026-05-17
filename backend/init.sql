-- WS-MOCK 数据库初始化脚本
-- MySQL 5.7

-- 创建数据库
CREATE DATABASE IF NOT EXISTS ws_mock CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE ws_mock;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. 用例表
CREATE TABLE IF NOT EXISTS test_cases (
    case_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    module VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'idle',
    config JSON NOT NULL,
    description TEXT,
    create_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. 响应规则表
CREATE TABLE IF NOT EXISTS response_rules (
    rule_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    trigger_condition TEXT NOT NULL,
    description TEXT,
    is_use_strategy BOOLEAN DEFAULT FALSE,
    strategy_id INT,
    template_id INT,
    create_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. 消息模板表
CREATE TABLE IF NOT EXISTS message_templates (
    template_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    description TEXT,
    create_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. 策略表
CREATE TABLE IF NOT EXISTS strategies (
    strategy_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    script_content LONGTEXT,
    script_param JSON,
    create_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. 工具响应表
CREATE TABLE IF NOT EXISTS tool_responses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tool_id INT NOT NULL,
    tool_name VARCHAR(100) NOT NULL,
    description TEXT,
    response TEXT NOT NULL,
    create_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. 连接表
CREATE TABLE IF NOT EXISTS connections (
    connection_id INT PRIMARY KEY AUTO_INCREMENT,
    connection_name VARCHAR(100) NOT NULL,
    config JSON NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. 连接日志表
CREATE TABLE IF NOT EXISTS connection_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    connection_id INT NOT NULL,
    message_type VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. 中间关联表 - 用例规则关联表（无主键）
CREATE TABLE IF NOT EXISTS case_rule_relation (
    case_id INT NOT NULL,
    rule_id INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. 中间关联表 - 用例模板关联表（无主键）
CREATE TABLE IF NOT EXISTS case_template_relation (
    case_id INT NOT NULL,
    template_id INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建索引（逻辑关联用）
CREATE INDEX idx_test_cases_create_by ON test_cases(create_by);
CREATE INDEX idx_test_cases_module ON test_cases(module);
CREATE INDEX idx_test_cases_status ON test_cases(status);
CREATE INDEX idx_response_rules_create_by ON response_rules(create_by);
CREATE INDEX idx_message_templates_create_by ON message_templates(create_by);
CREATE INDEX idx_strategies_create_by ON strategies(create_by);
CREATE INDEX idx_tool_responses_create_by ON tool_responses(create_by);
CREATE INDEX idx_connections_user_id ON connections(user_id);
CREATE INDEX idx_connection_logs_user_id ON connection_logs(user_id);
CREATE INDEX idx_connection_logs_connection_id ON connection_logs(connection_id);
CREATE INDEX idx_connection_logs_message_type ON connection_logs(message_type);
CREATE INDEX idx_connection_logs_created_at ON connection_logs(created_at);
CREATE INDEX idx_case_rule_relation_case_id ON case_rule_relation(case_id);
CREATE INDEX idx_case_rule_relation_rule_id ON case_rule_relation(rule_id);
CREATE INDEX idx_case_template_relation_case_id ON case_template_relation(case_id);
CREATE INDEX idx_case_template_relation_template_id ON case_template_relation(template_id);

-- 完成
SELECT 'Database initialized successfully!' AS message;
