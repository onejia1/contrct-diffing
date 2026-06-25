import type { DiffSummary, RiskItem } from '../../types';
import styles from './DiffSummaryPanel.module.css';

interface DiffSummaryPanelProps {
  summary: DiffSummary;
  risks: RiskItem[];
}

export default function DiffSummaryPanel({ summary, risks }: DiffSummaryPanelProps) {
  const highCount = risks.filter((r) => r.level === 'high').length;
  const mediumCount = risks.filter((r) => r.level === 'medium').length;
  const lowCount = risks.filter((r) => r.level === 'low').length;

  return (
    <div className={styles.panel}>
      <div className={styles.cards}>
        <div className={`${styles.card} ${styles.cardGreen}`}>
          <span className={styles.cardNum}>{summary.added}</span>
          <span className={styles.cardLabel}>新增</span>
        </div>
        <div className={`${styles.card} ${styles.cardRed}`}>
          <span className={styles.cardNum}>{summary.deleted}</span>
          <span className={styles.cardLabel}>删除</span>
        </div>
        <div className={`${styles.card} ${styles.cardYellow}`}>
          <span className={styles.cardNum}>{summary.modified}</span>
          <span className={styles.cardLabel}>修改</span>
        </div>
        <div className={`${styles.card} ${styles.cardBlue}`}>
          <span className={styles.cardNum}>{summary.total}</span>
          <span className={styles.cardLabel}>总计</span>
        </div>
      </div>
      <div className={styles.riskSummary}>
        <span className={styles.riskLabel}>风险分布</span>
        <div className={styles.riskBars}>
          {highCount > 0 && (
            <div className={styles.riskBar} style={{ flex: highCount }}>
              <span className={styles.riskBarInner} style={{ background: '#ef4444' }} />
              <span className={styles.riskBarText}>高 {highCount}</span>
            </div>
          )}
          {mediumCount > 0 && (
            <div className={styles.riskBar} style={{ flex: mediumCount }}>
              <span className={styles.riskBarInner} style={{ background: '#f59e0b' }} />
              <span className={styles.riskBarText}>中 {mediumCount}</span>
            </div>
          )}
          {lowCount > 0 && (
            <div className={styles.riskBar} style={{ flex: lowCount }}>
              <span className={styles.riskBarInner} style={{ background: '#22c55e' }} />
              <span className={styles.riskBarText}>低 {lowCount}</span>
            </div>
          )}
          {risks.length === 0 && <span className={styles.riskNone}>暂未发现风险</span>}
        </div>
      </div>
    </div>
  );
}
