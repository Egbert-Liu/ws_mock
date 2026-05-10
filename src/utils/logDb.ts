import { exportLogs } from './database';

export async function exportLogsToJson(employeeId: string): Promise<string> {
  return await exportLogs(employeeId);
}
