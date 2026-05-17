"""
添加优先级字段到响应规则表
"""
import pymysql
import sys
import os
from sqlalchemy import text

# 添加项目根目录到路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import engine


def run_migration():
    """添加 priority 字段"""
    print("Start migration: Add priority column to response_rules table")
    
    with engine.connect() as conn:
        # 检查字段是否已存在
        result = conn.execute(text("SHOW COLUMNS FROM response_rules LIKE 'priority'"))
        if result.fetchone():
            print("SKIP: priority column already exists")
            return True
        
        # 添加 priority 字段，默认值为 100
        conn.execute(text("ALTER TABLE response_rules ADD COLUMN priority INT NOT NULL DEFAULT 100 AFTER description"))
        conn.commit()
        print("SUCCESS: Added priority column")
        
        return True


if __name__ == "__main__":
    try:
        success = run_migration()
        if success:
            print("\nMigration completed!")
        else:
            print("\nMigration failed")
            exit(1)
    except pymysql.err.OperationalError as e:
        error_msg = str(e)
        if "Duplicate column name" in error_msg:
            print("SKIP: priority column already exists")
        elif "Unknown column" in error_msg or "check that column/key exists" in error_msg:
            print("SKIP: related column does not exist")
        else:
            print(f"ERROR: Database error: {error_msg}")
            exit(1)
    except Exception as e:
        print(f"ERROR: Migration failed: {e}")
        exit(1)
