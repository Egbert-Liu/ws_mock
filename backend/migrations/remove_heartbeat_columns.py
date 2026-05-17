"""
删除心跳列迁移脚本
从 test_cases 表删除 heartbeat_enabled, heartbeat_interval, heartbeat_template_id 列
"""
import pymysql
import os
import re
from dotenv import load_dotenv

load_dotenv()

def parse_database_url(url):
    """解析 mysql+pymysql://user:pass@host:port/dbname 格式"""
    pattern = r'mysql\+pymysql://(.+?):(.+?)@(.+?):(\d+)/(.+?)(?:\?.*)?$'
    match = re.match(pattern, url)
    if match:
        return {
            'user': match.group(1),
            'password': match.group(2),
            'host': match.group(3),
            'port': int(match.group(4)),
            'database': match.group(5)
        }
    raise ValueError(f"无法解析 DATABASE_URL: {url}")

def migrate():
    db_url = os.getenv("DATABASE_URL", "")
    db_config = parse_database_url(db_url)
    
    print(f"连接到数据库: {db_config['host']}:{db_config['port']}/{db_config['database']}")
    
    connection = pymysql.connect(
        host=db_config['host'],
        port=db_config['port'],
        user=db_config['user'],
        password=db_config['password'],
        database=db_config['database']
    )
    
    try:
        with connection.cursor() as cursor:
            columns_to_drop = [
                ('heartbeat_enabled', 'heartbeat_enabled'),
                ('heartbeat_interval', 'heartbeat_interval'),
                ('heartbeat_template_id', 'heartbeat_template_id')
            ]
            
            for col_name, description in columns_to_drop:
                try:
                    cursor.execute(f"ALTER TABLE test_cases DROP COLUMN {col_name}")
                    print(f"✅ 删除 {description} 列成功")
                except pymysql.err.OperationalError as e:
                    error_msg = str(e)
                    if "Unknown column" in error_msg or "check that column/key exists" in error_msg:
                        print(f"⚠️  {description} 列不存在，跳过")
                    else:
                        raise
            
        connection.commit()
        print("\n🎉 迁移完成！旧列已删除。")
        
    finally:
        connection.close()

if __name__ == "__main__":
    migrate()
