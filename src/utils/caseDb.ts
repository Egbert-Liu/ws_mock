import { TestCase } from '@/types';
import { loadCases, saveCase, deleteCase, setActiveCase, getActiveCaseId } from './database';

export async function exportCaseToJson(employeeId: string, caseId: string): Promise<string | null> {
  const cases = await loadCases(employeeId);
  const testCase = cases.find(c => c.id === caseId);
  
  if (testCase) {
    return JSON.stringify(testCase, null, 2);
  }
  return null;
}

export async function exportAllCasesToJson(employeeId: string): Promise<string> {
  const cases = await loadCases(employeeId);
  return JSON.stringify(cases, null, 2);
}

export async function importCasesFromJson(employeeId: string, jsonData: string): Promise<number> {
  const cases = JSON.parse(jsonData) as TestCase[];
  let count = 0;

  for (const testCase of cases) {
    const { id, createdAt, updatedAt, ...rest } = testCase;
    const newCase: TestCase = {
      ...rest,
      name: rest.name || 'Imported Case',
      description: rest.description || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveCase(employeeId, newCase);
    count++;
  }

  return count;
}
