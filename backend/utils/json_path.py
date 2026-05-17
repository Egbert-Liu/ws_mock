"""
JSON路径提取工具
"""
import json
from typing import Any, Dict, List, Optional, Union


class JSONPathExtractor:
    """JSON路径提取器，支持类似JSONPath的语法"""
    
    @staticmethod
    def extract(data: Union[Dict, List, str], path: str) -> Optional[Any]:
        """
        从数据中提取指定路径的值
        
        支持的语法:
        - $.key 或 key: 获取字典中的键
        - $[0] 或 [0]: 获取列表中的元素
        - $.key1.key2: 嵌套访问
        - $.key[0]: 混合访问
        
        Args:
            data: JSON数据
            path: JSON路径
            
        Returns:
            提取的值，不存在返回None
        """
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except json.JSONDecodeError:
                return None
        
        if not path:
            return data
            
        # 移除开头的$符号
        if path.startswith("$"):
            path = path[1:]
        if path.startswith("."):
            path = path[1:]
            
        # 处理数组索引格式
        path = path.replace("[", ".[").replace("]", "]")
        parts = path.split(".")
        
        current = data
        for part in parts:
            if not part:
                continue
                
            # 处理数组索引
            if part.startswith("[") and part.endswith("]"):
                try:
                    index = int(part[1:-1])
                    if isinstance(current, list) and 0 <= index < len(current):
                        current = current[index]
                    else:
                        return None
                except ValueError:
                    return None
            else:
                # 处理字典键
                if isinstance(current, dict):
                    current = current.get(part)
                else:
                    return None
                    
                if current is None:
                    return None
                    
        return current
    
    @staticmethod
    def extract_all(data: Union[Dict, List, str], path: str) -> List[Any]:
        """
        提取所有匹配路径的值
        
        Args:
            data: JSON数据
            path: JSON路径
            
        Returns:
            所有匹配的值列表
        """
        results = []
        
        def _extract_recursive(obj: Any, path_parts: List[str]):
            if not path_parts:
                results.append(obj)
                return
                
            part = path_parts[0]
            remaining = path_parts[1:]
            
            # 处理通配符
            if part == "*":
                if isinstance(obj, list):
                    for item in obj:
                        _extract_recursive(item, remaining)
                elif isinstance(obj, dict):
                    for value in obj.values():
                        _extract_recursive(value, remaining)
            # 处理数组索引
            elif part.startswith("[") and part.endswith("]"):
                try:
                    index = int(part[1:-1])
                    if isinstance(obj, list) and 0 <= index < len(obj):
                        _extract_recursive(obj[index], remaining)
                except ValueError:
                    pass
            # 处理字典键
            elif isinstance(obj, dict):
                value = obj.get(part)
                if value is not None:
                    _extract_recursive(value, remaining)
            elif isinstance(obj, list):
                try:
                    index = int(part)
                    if 0 <= index < len(obj):
                        _extract_recursive(obj[index], remaining)
                except ValueError:
                    pass
        
        # 解析路径
        if path.startswith("$"):
            path = path[1:]
        if path.startswith("."):
            path = path[1:]
            
        path = path.replace("[", ".[").replace("]", "]")
        path_parts = [p for p in path.split(".") if p]
        
        _extract_recursive(data, path_parts)
        return results
    
    @staticmethod
    def parse_variables(content: str, variables: Dict[str, Any]) -> str:
        """
        使用变量替换内容中的占位符
        
        支持格式:
        - {{variable_name}}
        - {{path.to.variable}}
        
        Args:
            content: 包含占位符的字符串
            variables: 变量字典
            
        Returns:
            替换后的字符串
        """
        import re
        
        pattern = r'\{\{([^}]+)\}\}'
        
        def replacer(match):
            path = match.group(1).strip()
            value = JSONPathExtractor.extract(variables, path)
            if value is not None:
                if isinstance(value, (dict, list)):
                    return json.dumps(value, ensure_ascii=False)
                return str(value)
            return match.group(0)  # 保持原样
            
        return re.sub(pattern, replacer, content)
