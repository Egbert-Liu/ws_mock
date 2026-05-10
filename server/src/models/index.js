const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../database.sqlite'),
  logging: false
});

const TestCase = sequelize.define('TestCase', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  employeeId: {
    type: DataTypes.STRING,
    allowNull: false,
    index: true
  },
  name: {
    type: DataTypes.STRING,
    defaultValue: '新建用例'
  },
  config: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('config');
      return value ? JSON.parse(value) : {};
    },
    set(value) {
      this.setDataValue('config', JSON.stringify(value));
    }
  },
  templates: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('templates');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('templates', JSON.stringify(value));
    }
  },
  variables: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('variables');
      return value ? JSON.parse(value) : {};
    },
    set(value) {
      this.setDataValue('variables', JSON.stringify(value));
    }
  },
  responseRules: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('responseRules');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('responseRules', JSON.stringify(value));
    }
  }
}, {
  timestamps: true,
  tableName: 'test_cases'
});

const OperationLog = sequelize.define('OperationLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  employeeId: {
    type: DataTypes.STRING,
    allowNull: false,
    index: true
  },
  messages: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('messages');
      return value ? JSON.parse(value) : [];
    },
    set(value) {
      this.setDataValue('messages', JSON.stringify(value));
    }
  }
}, {
  timestamps: true,
  tableName: 'operation_logs'
});

async function initDb() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log('SQLite数据库连接成功');
  } catch (err) {
    console.error('SQLite数据库连接失败:', err.message);
    process.exit(1);
  }
}

module.exports = { sequelize, TestCase, OperationLog, initDb };
