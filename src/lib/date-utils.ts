/**
 * 日期处理工具函数
 * 用于处理时区相关的日期计算
 */

/**
 * 获取一天的开始时间（00:00:00.000），使用UTC时间以避免时区影响
 * @param date 日期对象
 * @returns 这一天的开始时间
 */
export function getStartOfDay(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

/**
 * 获取一天的结束时间（23:59:59.999），使用UTC时间以避免时区影响
 * @param date 日期对象
 * @returns 这一天的结束时间
 */
export function getEndOfDay(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(23, 59, 59, 999);
  return result;
}

/**
 * 格式化日期为 ISO 字符串（YYYY-MM-DD）
 * @param date 日期对象
 * @returns 格式化后的日期字符串
 */
export function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 从 ISO 字符串创建日期对象，保留本地时间部分
 * @param isoString ISO 字符串
 * @returns 日期对象
 */
export function parseISODate(isoString: string): Date {
  const date = new Date(isoString);
  // 将本地时间转换为 UTC 时间
  const result = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return result;
}
