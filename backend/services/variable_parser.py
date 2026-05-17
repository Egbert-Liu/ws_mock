"""
变量解析服务
"""
import json
from typing import Dict, Any, Optional, List
from utils.json_path import JSONPathExtractor
from utils.logger import variable_logger


class VariableParser:
    """变量解析器，全局缓存解析变量"""
    
    # 全局变量缓存
    _global_variables: Dict[str, Any] = {}
    
    @classmethod
    def parse_json_paths(cls, json_data: Any, json_paths: List[str]) -> Dict[str, Any]:
        """
        从JSON数据中解析多个路径
        
        Args:
            json_data: JSON数据
            json_paths: JSON路径列表
            
        Returns:
            变量字典
        """
        variable_logger.debug(f"📌 解析指定路径: {json_paths}")
        
        variables = {}
        
        for path in json_paths:
            value = JSONPathExtractor.extract(json_data, path)
            if value is not None:
                variables[path] = value
                variable_logger.debug(f"   {path} = {value}")
                
        variable_logger.debug(f"   共解析 {len(variables)} 个变量")
        return variables
    
    @classmethod
    def render_template(cls, content: str, variables: Optional[Dict[str, Any]] = None) -> str:
        """
        使用变量渲染模板
        
        Args:
            content: 模板内容
            variables: 变量字典（如果为None，使用全局变量）
            
        Returns:
            渲染后的内容
        """
        variable_logger.debug(f"📝 渲染模板")
        variable_logger.debug(f"   模板长度: {len(content)} 字符")
        
        if variables is None:
            variables = cls._global_variables
            
        variable_logger.debug(f"   使用变量: {list(variables.keys())}")
        
        result = JSONPathExtractor.parse_variables(content, variables)
        
        # 统计替换次数
        replace_count = content.count("{{") - result.count("{{")
        variable_logger.debug(f"   替换变量: {replace_count} 次")
        variable_logger.debug(f"   结果长度: {len(result)} 字符")
        
        return result
    
    @classmethod
    def update_global_variables(cls, json_data: Any, json_paths: Optional[List[str]] = None):
        """
        更新全局变量
        
        Args:
            json_data: JSON数据
            json_paths: 要解析的路径列表（如果为None，解析所有叶子节点）
        """
        variable_logger.debug("📥 更新全局变量")
        variable_logger.debug(f"   数据类型: {type(json_data).__name__}")
        
        if json_paths:
            variable_logger.debug(f"   指定路径: {json_paths}")
            variables = cls.parse_json_paths(json_data, json_paths)
        else:
            # 解析所有可能的路径
            variable_logger.debug("   解析所有路径")
            variables = cls._extract_all_paths(json_data)
            variable_logger.debug(f"   解析结果: {list(variables.keys())}")
        
        old_count = len(cls._global_variables)
        cls._global_variables.update(variables)
        new_count = len(cls._global_variables)
        
        added = len(variables)
        variable_logger.debug(f"   新增变量: {added} 个")
        variable_logger.debug(f"   全局变量总数: {old_count} -> {new_count}")
        
        # 打印新增的变量
        for key, value in variables.items():
            display_value = str(value)[:30] + "..." if len(str(value)) > 30 else value
            variable_logger.debug(f"     + {key} = {display_value}")
    
    @classmethod
    def _extract_all_paths(cls, data: Any, prefix: str = "") -> Dict[str, Any]:
        """递归提取所有路径"""
        result = {}
        
        if isinstance(data, dict):
            for key, value in data.items():
                path = f"{prefix}.{key}" if prefix else key
                if isinstance(value, (dict, list)):
                    result.update(cls._extract_all_paths(value, path))
                else:
                    result[path] = value
        elif isinstance(data, list):
            for i, item in enumerate(data):
                path = f"{prefix}[{i}]"
                if isinstance(item, (dict, list)):
                    result.update(cls._extract_all_paths(item, path))
                else:
                    result[path] = item
        else:
            if prefix:
                result[prefix] = data
                
        return result
    
    @classmethod
    def get_global_variables(cls) -> Dict[str, Any]:
        """获取全局变量"""
        variables = cls._global_variables.copy()
        variable_logger.debug(f"📤 获取全局变量: {len(variables)} 个")
        for key, value in variables.items():
            display_value = str(value)[:30] + "..." if len(str(value)) > 30 else value
            variable_logger.debug(f"     {key} = {display_value}")
        return variables
    
    @classmethod
    def clear_global_variables(cls):
        """清空全局变量"""
        count = len(cls._global_variables)
        cls._global_variables.clear()
        variable_logger.info(f"🗑️ 清空全局变量: {count} 个")
    
    @classmethod
    def set_variable(cls, key: str, value: Any):
        """设置单个全局变量"""
        cls._global_variables[key] = value
        display_value = str(value)[:30] + "..." if len(str(value)) > 30 else value
        variable_logger.debug(f"   变量设置: {key} = {display_value}")
    
    @classmethod
    def get_variable(cls, key: str) -> Optional[Any]:
        """获取单个全局变量"""
        return cls._global_variables.get(key)
