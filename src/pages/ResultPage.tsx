import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { segmentText } from '../engine/segmenter';
import { diffSegments } from '../engine/differ';
import { extractInfo } from '../engine/extractor';
import { runRiskAnalysis } from '../engine/riskEngine';
import { saveHistoryRecord } from '../utils/storage';
import DiffViewer from '../components/Diff/DiffViewer';
import KeyInfoCards from '../components/InfoExtract/KeyInfoCards';
import RiskList from '../components/Risk/RiskList';
import DiffSummaryPanel from '../components/Dashboard/DiffSummaryPanel';
import type { AnalysisResult, TabKey } from '../types';
import styles from './ResultPage.module.css';

interface LocationState {
  templateText?: string;
  checkText?: string;
  templateFileName: string;
  checkFileName: string;
  saved?: AnalysisResult;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'diff', label: '差异对比' },
  { key: 'info', label: '关键信息' },
  { key: 'risk', label: '风险提示' },
];

export default function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  const [activeTab, setActiveTab] = useState<TabKey>('diff');
  const [diffFilter, setDiffFilter] = useState<string>('all');
  const [ignoredRisks, setIgnoredRisks] = useState<Set<string>>(new Set());
  const hasSaved = useRef(false);

  const analysis: AnalysisResult | null = useMemo(() => {
    if (!state) return null;
    if (state.saved) return state.saved;

    if (!state.templateText || !state.checkText) return null;

    const templateSegs = segmentText(state.templateText);
    const checkSegs = segmentText(state.checkText);
    const diffResult = diffSegments(templateSegs, checkSegs);
    const extractedInfo = extractInfo(state.checkText);
    const risks = runRiskAnalysis(diffResult.segments, extractedInfo);

    return { diffResult, extractedInfo, risks };
  }, [state]);

  useEffect(() => {
    if (!state || !analysis || state.saved || hasSaved.current) return;
    if (!state.templateText && !state.checkText) return;

    hasSaved.current = true;

    const highCount = analysis.risks.filter((r) => r.level === 'high').length;
    saveHistoryRecord({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      templateFileName: state.templateFileName,
      checkFileName: state.checkFileName,
      summary: analysis.diffResult.summary,
      riskCount: analysis.risks.length,
      highRiskCount: highCount,
      result: analysis,
    });
  }, [state, analysis]);

  if (!state || !analysis) {
    return (
      <div className={styles.page}>
        <div className={styles.placeholder}>
          <p>没有比对数据，请先上传合同文件</p>
          <button className={styles.backBtn} onClick={() => navigate('/')}>
            返回上传页
          </button>
        </div>
      </div>
    );
  }

  const { diffResult, extractedInfo, risks } = analysis;

  const filteredSegments = useMemo(() => {
    if (diffFilter === 'all') return diffResult.segments;
    return diffResult.segments.filter((s) => s.type === diffFilter);
  }, [diffResult.segments, diffFilter]);

  const visibleRisks = risks.filter((r) => !ignoredRisks.has(r.id));

  const handleIgnoreRisk = (id: string) => {
    setIgnoredRisks((prev) => new Set([...prev, id]));
  };

  const handleRiskLocate = (segmentId?: string) => {
    if (segmentId) {
      const seg = diffResult.segments.find((s) => s.id === segmentId);
      if (seg) {
        setDiffFilter(seg.type);
        setActiveTab('diff');
      }
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topBarLeft}>
          <button className={styles.backBtn} onClick={() => navigate('/')}>
            ← 重新上传
          </button>
          <button className={styles.backBtn} onClick={() => navigate('/history')}>
            历史记录
          </button>
        </div>
        <h1 className={styles.pageTitle}>比对结果</h1>
        <div className={styles.fileNames}>
          <span className={styles.templateName}>{state.templateFileName}</span>
          <span className={styles.vsText}>vs</span>
          <span className={styles.checkName}>{state.checkFileName}</span>
        </div>
      </header>

      <DiffSummaryPanel summary={diffResult.summary} risks={visibleRisks} />

      <div className={styles.tabBar}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`${styles.tabBtn} ${activeTab === tab.key ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
            {tab.key === 'risk' && visibleRisks.length > 0 && (
              <span className={styles.tabBadge}>{visibleRisks.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {activeTab === 'diff' && (
          <DiffViewer
            segments={filteredSegments}
            filter={diffFilter}
            onFilterChange={setDiffFilter}
            templateFileName={state.templateFileName}
            checkFileName={state.checkFileName}
          />
        )}
        {activeTab === 'info' && <KeyInfoCards info={extractedInfo} />}
        {activeTab === 'risk' && (
          <RiskList
            risks={visibleRisks}
            onIgnore={handleIgnoreRisk}
            onLocate={handleRiskLocate}
          />
        )}
      </div>
    </div>
  );
}
