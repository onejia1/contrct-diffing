export type DiffType = 'equal' | 'added' | 'deleted' | 'modified';

export interface CharDiff {
  value: string;
  type: 'added' | 'removed' | 'unchanged';
}

export interface DiffSegment {
  id: string;
  clauseNo: string;
  type: DiffType;
  templateText: string;
  checkText: string;
  similarity: number;
  charDiffs?: CharDiff[];
}

export interface PartyInfo {
  name: string;
  legalRep: string;
  address: string;
  contact: string;
}

export interface AmountInfo {
  value: number;
  currency: string;
  uppercase: string;
  lowercase: string;
  isConsistent: boolean;
  paymentTerms: string;
  paymentSchedule: string[];
}

export interface DateInfo {
  label: string;
  dateStr: string;
}

export interface ClauseInfo {
  label: string;
  content: string;
}

export interface ExtractedInfo {
  partyA: PartyInfo;
  partyB: PartyInfo;
  totalAmount: AmountInfo;
  keyDates: DateInfo[];
  coreClauses: ClauseInfo[];
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface RiskItem {
  id: string;
  level: RiskLevel;
  title: string;
  description: string;
  relatedSegmentId?: string;
  rule: string;
}

export interface RiskRule {
  name: string;
  description: string;
  level: RiskLevel;
  check: (diffResult: DiffSegment[], extractedInfo: ExtractedInfo) => RiskItem | null;
}

export interface TemplateInfo {
  name: string;
  filename: string;
  url: string;
}

export interface DiffResult {
  segments: DiffSegment[];
  summary: DiffSummary;
}

export interface DiffSummary {
  added: number;
  deleted: number;
  modified: number;
  equal: number;
  total: number;
}

export interface AnalysisResult {
  diffResult: DiffResult;
  extractedInfo: ExtractedInfo;
  risks: RiskItem[];
}

export type TabKey = 'diff' | 'info' | 'risk';

export interface HistoryRecord {
  id: string;
  createdAt: string;
  templateFileName: string;
  checkFileName: string;
  summary: DiffSummary;
  riskCount: number;
  highRiskCount: number;
  result: AnalysisResult;
}

export interface StoredHistoryRecord {
  id: string;
  createdAt: string;
  templateFileName: string;
  checkFileName: string;
  summary: DiffSummary;
  riskCount: number;
  highRiskCount: number;
}
