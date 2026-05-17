import { JSONPath } from 'jsonpath-plus'

/**
 * 从JSON对象中提取指定路径的值
 * @param {object|string} json - JSON对象或字符串
 * @param {string} path - JSONPath路径
 * @returns {*} 提取的值
 */
export function extractByJsonPath(json, path) {
  try {
    const jsonObj = typeof json === 'string' ? JSON.parse(json) : json
    const result = JSONPath({ path, json: jsonObj })
    return result.length === 1 ? result[0] : result
  } catch (error) {
    console.error('JSONPath extraction error:', error)
    return null
  }
}

/**
 * 从响应中提取多个变量
 * @param {object|string} json - JSON对象或字符串
 * @param {array} pathMappings - 路径映射 [{key: 'varName', path: '$.data.name'}]
 * @returns {object} 变量对象
 */
export function extractVariables(json, pathMappings) {
  const variables = {}
  try {
    const jsonObj = typeof json === 'string' ? JSON.parse(json) : json
    pathMappings.forEach(({ key, path }) => {
      const value = extractByJsonPath(jsonObj, path)
      if (value !== null) {
        variables[key] = typeof value === 'object' ? JSON.stringify(value) : value
      }
    })
  } catch (error) {
    console.error('Variable extraction error:', error)
  }
  return variables
}

/**
 * 应用变量插值到模板
 * @param {string} template - 模板字符串
 * @param {object} variables - 变量对象
 * @returns {string} 替换后的字符串
 */
export function applyInterpolation(template, variables) {
  if (!template || !variables) return template
  let result = template
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value)
  })
  return result
}

/**
 * 验证JSONPath路径
 * @param {string} path - JSONPath路径
 * @returns {boolean} 是否有效
 */
export function isValidJsonPath(path) {
  try {
    JSONPath({ path, json: {} })
    return true
  } catch {
    return false
  }
}
