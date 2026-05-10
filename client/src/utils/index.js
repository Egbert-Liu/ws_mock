export function replaceVariables(template, variables) {
  if (!template) return ''
  let result = template
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    result = result.replace(regex, value ?? '')
  }
  return result
}

export function extractVariablesFromResponse(responseStr, extractionRules) {
  if (!extractionRules || !extractionRules.length) return {}
  const vars = {}
  try {
    const data = typeof responseStr === 'string' ? JSON.parse(responseStr) : responseStr
    for (const rule of extractionRules) {
      const { name, path } = rule
      const value = getNestedValue(data, path)
      if (value !== undefined) {
        vars[name] = value
      }
    }
  } catch {
    for (const rule of extractionRules) {
      try {
        const regex = new RegExp(rule.regex || rule.path)
        const match = responseStr.match(regex)
        if (match) vars[rule.name] = match[1] || match[0]
      } catch {}
    }
  }
  return vars
}

function getNestedValue(obj, path) {
  if (!path) return undefined
  const keys = path.split('.')
  let current = obj
  for (const key of keys) {
    if (current == null) return undefined
    current = current[key]
  }
  return current
}

export function evaluateCondition(condition, data) {
  const { operator, field, value } = condition
  const fieldValue = getNestedValue(data, field)
  
  switch (operator) {
    case '==':
      return String(fieldValue) === String(value)
    case '!=':
      return String(fieldValue) !== String(value)
    case '>':
      return Number(fieldValue) > Number(value)
    case '>=':
      return Number(fieldValue) >= Number(value)
    case '<':
      return Number(fieldValue) < Number(value)
    case '<=':
      return Number(fieldValue) <= Number(value)
    case 'contains':
      return String(fieldValue).includes(String(value))
    case '!contains':
      return !String(fieldValue).includes(String(value))
    case 'exists':
      return fieldValue !== undefined && fieldValue !== null
    case '!exists':
      return fieldValue === undefined || fieldValue === null
    default:
      return false
  }
}

export function evaluateRule(rule, messageStr) {
  if (!rule || !rule.conditions || rule.conditions.length === 0) return false
  
  try {
    const data = typeof messageStr === 'string' ? JSON.parse(messageStr) : messageStr
    const logic = rule.conditionLogic || 'AND'
    
    if (logic === 'AND') {
      return rule.conditions.every(cond => evaluateCondition(cond, data))
    } else {
      return rule.conditions.some(cond => evaluateCondition(cond, data))
    }
  } catch {
    return false
  }
}

export function formatJson(str) {
  try {
    return JSON.stringify(JSON.parse(str), null, 2)
  } catch {
    return str
  }
}

export function formatTimestamp(ts) {
  const d = new Date(ts)
  return d.toLocaleTimeString('zh-CN', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0')
}
