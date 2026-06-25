import type { HistoryRecord, StoredHistoryRecord, AnalysisResult } from '../types';

const STORAGE_KEY = 'contract-diff-history';
const RESULT_PREFIX = 'contract-diff-result-';
const MAX_RECORDS = 50;

export function getHistoryList(): StoredHistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StoredHistoryRecord[];
  } catch {
    return [];
  }
}

export function saveHistoryRecord(record: HistoryRecord): void {
  try {
    const meta: StoredHistoryRecord = {
      id: record.id,
      createdAt: record.createdAt,
      templateFileName: record.templateFileName,
      checkFileName: record.checkFileName,
      summary: record.summary,
      riskCount: record.riskCount,
      highRiskCount: record.highRiskCount,
    };

    const list = getHistoryList();
    list.unshift(meta);

    while (list.length > MAX_RECORDS) {
      const removed = list.pop();
      if (removed) {
        localStorage.removeItem(RESULT_PREFIX + removed.id);
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    localStorage.setItem(RESULT_PREFIX + record.id, JSON.stringify(record.result));
  } catch (e) {
    console.warn('保存历史记录失败，可能是 localStorage 空间不足', e);
  }
}

export function getHistoryResult(id: string): AnalysisResult | null {
  try {
    const raw = localStorage.getItem(RESULT_PREFIX + id);
    if (!raw) return null;
    return JSON.parse(raw) as AnalysisResult;
  } catch {
    return null;
  }
}

export function deleteHistoryRecord(id: string): void {
  try {
    const list = getHistoryList();
    const filtered = list.filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    localStorage.removeItem(RESULT_PREFIX + id);
  } catch (e) {
    console.warn('删除历史记录失败', e);
  }
}

export function clearAllHistory(): void {
  try {
    const list = getHistoryList();
    for (const record of list) {
      localStorage.removeItem(RESULT_PREFIX + record.id);
    }
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn('清空历史记录失败', e);
  }
}

export function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
