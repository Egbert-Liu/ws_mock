"""
规则匹配引擎
"""
import json
from typing import Optional, Dict, Any, Tuple
from sqlalchemy.orm import Session
from models.response_rule import ResponseRule
from models.message_template import MessageTemplate
from models.strategy import Strategy
from utils.json_path import JSONPathExtractor
from .variable_parser import VariableParser
from utils.logger import rule_logger, LogContext, log_rule_match


class RuleMatcher:
    """响应规则匹配引擎"""
    
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id
    
    def match_rule(self, json_data: Any) -> Optional[Dict[str, Any]]:
        """
        匹配响应规则
        
        Args:
            json_data: 响应JSON数据
            
        Returns:
            匹配结果，包含响应的内容或策略执行结果
        """
        rule_logger.info("-" * 40)
        rule_logger.info("🎯 开始规则匹配流程")
        
        # 获取用户的所有规则
        rules = self.db.query(ResponseRule).filter(
            ResponseRule.create_by == self.user_id
        ).all()
        
        rule_logger.info(f"   用户规则总数: {len(rules)}")
        
        for i, rule in enumerate(rules):
            rule_logger.debug(f"   检查规则 [{i+1}/{len(rules)}]: {rule.name}")
            
            match_result = self._check_rule(rule, json_data)
            
            if match_result:
                rule_logger.info(f"✓ 规则匹配成功: {rule.name} (ID={rule.rule_id})")
                result = self._execute_rule_action(rule, json_data)
                rule_logger.info(f"   执行结果类型: {'策略' if rule.is_use_strategy else '模板'}")
                return result
            else:
                rule_logger.debug(f"○ 规则不匹配: {rule.name}")
                
        rule_logger.info("○ 未匹配到任何规则")
        return None
    
    def _check_rule(self, rule: ResponseRule, json_data: Any) -> bool:
        """
        检查规则条件是否匹配
        
        Args:
            rule: 响应规则
            json_data: JSON数据
            
        Returns:
            是否匹配
        """
        try:
            # 解析触发条件
            conditions = json.loads(rule.trigger_condition)
            
            # 解析条件组
            condition_groups = conditions.get("condition_groups", [])
            logic = conditions.get("logic", "AND")  # AND 或 OR
            
            if not condition_groups:
                rule_logger.debug(f"   规则无条件组，跳过")
                return False
            
            rule_logger.debug(f"   条件组数: {len(condition_groups)}, 逻辑: {logic}")
            
            results = []
            for i, group in enumerate(condition_groups):
                group_result = self._check_condition_group(group, json_data)
                results.append(group_result)
                rule_logger.debug(f"     条件组[{i+1}] 结果: {group_result}")
            
            if logic == "AND":
                final_result = all(results)
            else:  # OR
                final_result = any(results)
            
            rule_logger.debug(f"   最终结果 ({logic}): {final_result}")
            return final_result
                
        except (json.JSONDecodeError, KeyError) as e:
            rule_logger.warning(f"   条件解析失败: {e}")
            return False
    
    def _check_condition_group(self, group: Dict[str, Any], json_data: Any) -> bool:
        """
        检查条件组
        
        Args:
            group: 条件组
            json_data: JSON数据
            
        Returns:
            是否匹配
        """
        conditions = group.get("conditions", [])
        logic = group.get("logic", "AND")
        
        rule_logger.debug(f"     条件数: {len(conditions)}, 逻辑: {logic}")
        
        results = []
        for condition in conditions:
            result = self._check_single_condition(condition, json_data)
            results.append(result)
            
            # 记录单个条件检查结果
            json_path = condition.get("path", "")
            operator = condition.get("operator", "eq")
            expected_value = condition.get("value")
            rule_logger.debug(f"       条件: path={json_path}, op={operator}, expect={expected_value} -> {result}")
        
        if logic == "AND":
            return all(results)
        else:
            return any(results)
    
    def _check_single_condition(self, condition: Dict[str, Any], json_data: Any) -> bool:
        """
        检查单个条件
        
        Args:
            condition: 条件
            json_data: JSON数据
            
        Returns:
            是否匹配
        """
        json_path = condition.get("path", "")
        operator = condition.get("operator", "eq")
        expected_value = condition.get("value")
        
        # 提取实际值
        actual_value = JSONPathExtractor.extract(json_data, json_path)
        rule_logger.debug(f"         提取值: {actual_value}")
        
        # 比较
        result = self._compare_values(actual_value, operator, expected_value)
        return result
    
    def _compare_values(self, actual: Any, operator: str, expected: Any) -> bool:
        """
        比较值
        
        Args:
            actual: 实际值
            operator: 操作符
            expected: 期望值
            
        Returns:
            比较结果
        """
        if actual is None:
            rule_logger.debug(f"           实际值为None，不匹配")
            return False
            
        operators = {
            "eq": lambda a, e: a == e,
            "ne": lambda a, e: a != e,
            "gt": lambda a, e: a > e,
            "ge": lambda a, e: a >= e,
            "lt": lambda a, e: a < e,
            "le": lambda a, e: a <= e,
            "contains": lambda a, e: e in str(a),
            "startswith": lambda a, e: str(a).startswith(str(e)),
            "endswith": lambda a, e: str(a).endswith(str(e)),
            "exists": lambda a, e: True,
            "not_exists": lambda a, e: a is None,
            "in": lambda a, e: a in e if isinstance(e, list) else False,
            "regex": lambda a, e: self._regex_match(str(a), e)
        }
        
        compare_func = operators.get(operator, operators["eq"])
        
        try:
            result = compare_func(actual, expected)
            rule_logger.debug(f"           比较: {actual} {operator} {expected} = {result}")
            return result
        except Exception as e:
            rule_logger.warning(f"           比较失败: {e}")
            return False
    
    def _regex_match(self, text: str, pattern: str) -> bool:
        """正则匹配"""
        import re
        try:
            result = bool(re.search(pattern, text))
            rule_logger.debug(f"           正则匹配: {pattern} in {text[:30]}... = {result}")
            return result
        except re.error as e:
            rule_logger.warning(f"           正则表达式错误: {e}")
            return False
    
    def _execute_rule_action(self, rule: ResponseRule, json_data: Any) -> Dict[str, Any]:
        """
        执行规则动作
        
        Args:
            rule: 匹配到的规则
            json_data: JSON数据
            
        Returns:
            执行结果
        """
        rule_logger.info("-" * 40)
        rule_logger.info("⚙️  执行规则动作")
        rule_logger.info(f"   规则名称: {rule.name}")
        rule_logger.info(f"   使用策略: {rule.is_use_strategy}")
        rule_logger.info(f"   策略ID: {rule.strategy_id}")
        rule_logger.info(f"   模板ID: {rule.template_id}")
        
        # 更新全局变量
        with LogContext(rule_logger, "更新全局变量"):
            VariableParser.update_global_variables(json_data)
            variables = VariableParser.get_global_variables()
            rule_logger.debug(f"   全局变量: {list(variables.keys())}")
        
        if rule.is_use_strategy and rule.strategy_id:
            # 执行策略
            rule_logger.info("📜 执行策略")
            return self._execute_strategy(rule.strategy_id, json_data)
        elif rule.template_id:
            # 使用模板
            rule_logger.info("📄 使用模板")
            return self._use_template(rule.template_id)
        else:
            rule_logger.warning("⚠️ 规则未配置响应动作")
            return {"error": "规则未配置响应动作"}
    
    def _execute_strategy(self, strategy_id: int, json_data: Any) -> Dict[str, Any]:
        """
        执行策略
        
        Args:
            strategy_id: 策略ID
            json_data: JSON数据
            
        Returns:
            策略执行结果
        """
        rule_logger.info(f"-" * 40)
        rule_logger.info(f"📜 策略执行")
        rule_logger.info(f"   策略ID: {strategy_id}")
        
        strategy = self.db.query(Strategy).filter(
            Strategy.strategy_id == strategy_id,
            Strategy.create_by == self.user_id
        ).first()
        
        if not strategy:
            rule_logger.error(f"✗ 策略不存在: {strategy_id}")
            return {"error": "策略不存在"}
        
        rule_logger.info(f"   策略名称: {strategy.name}")
        
        # 获取策略参数
        params = strategy.script_param or {}
        params.update({"input_data": json_data})
        rule_logger.debug(f"   策略参数: {list(params.keys())}")
        
        # 渲染脚本中的变量
        script_content = VariableParser.render_template(
            strategy.script_content or "",
            VariableParser.get_global_variables()
        )
        rule_logger.debug(f"   脚本长度: {len(script_content)} 字符")
        
        # 执行脚本（这里使用简单的exec，后续可以扩展）
        try:
            rule_logger.info("🔄 执行脚本...")
            local_vars = {}
            exec(script_content, {"input_data": json_data, "params": params}, local_vars)
            
            result = local_vars.get("result", {})
            rule_logger.info(f"✓ 策略执行成功")
            rule_logger.debug(f"   结果: {str(result)[:100]}...")
            
            if isinstance(result, str):
                result = json.loads(result)
            return result
        except Exception as e:
            rule_logger.error(f"✗ 策略执行失败: {e}")
            return {"error": f"策略执行失败: {str(e)}"}
    
    def _use_template(self, template_id: int) -> Dict[str, Any]:
        """
        使用模板
        
        Args:
            template_id: 模板ID
            
        Returns:
            渲染后的模板内容
        """
        rule_logger.info(f"-" * 40)
        rule_logger.info(f"📄 模板渲染")
        rule_logger.info(f"   模板ID: {template_id}")
        
        template = self.db.query(MessageTemplate).filter(
            MessageTemplate.template_id == template_id,
            MessageTemplate.create_by == self.user_id
        ).first()
        
        if not template:
            rule_logger.error(f"✗ 模板不存在: {template_id}")
            return {"error": "模板不存在"}
        
        rule_logger.info(f"   模板名称: {template.name}")
        rule_logger.debug(f"   模板内容: {template.content[:100]}...")
        
        # 渲染模板中的变量
        rendered_content = VariableParser.render_template(
            template.content,
            VariableParser.get_global_variables()
        )
        rule_logger.info(f"✓ 模板渲染完成")
        rule_logger.debug(f"   渲染结果: {rendered_content[:100]}...")
        
        try:
            result = json.loads(rendered_content)
            rule_logger.debug(f"   JSON解析成功")
            return result
        except json.JSONDecodeError:
            rule_logger.debug(f"   非JSON内容，直接返回")
            return {"content": rendered_content}
