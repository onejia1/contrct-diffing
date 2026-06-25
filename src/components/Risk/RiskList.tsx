import type { RiskItem, RiskLevel } from '../../types';
import styles from './RiskList.module.css';

interface RiskListProps {
  risks: RiskItem[];
  onIgnore: (id: string) => void;
  onLocate: (segmentId?: string) => void;
}

const LEVEL_CONFIG: Record<RiskLevel, { label: string; className: string }> = {
  high: { label: '高', className: styles.levelHigh },
  medium: { label: '中', className: styles.levelMedium },
  low: { label: '低', className: styles.levelLow },
};

export default function RiskList({ risks, onIgnore, onLocate }: RiskListProps) {
  if (risks.length === 0) {
    return (
      <div className={styles.empty}>
        <p>未发现风险项</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>风险提示</span>
        <span className={styles.count}>共 {risks.length} 项</span>
      </div>
      <div className={styles.list}>
        {risks.map((risk) => {
          const levelCfg = LEVEL_CONFIG[risk.level];
          return (
            <div key={risk.id} className={styles.item}>
              <div className={styles.itemHeader}>
                <span className={`${styles.levelBadge} ${levelCfg.className}`}>
                  {levelCfg.label}
                </span>
                <span className={styles.itemTitle}>{risk.title}</span>
                <div className={styles.itemActions}>
                  {risk.relatedSegmentId && (
                    <button
                      className={styles.actionBtn}
                      onClick={() => onLocate(risk.relatedSegmentId)}
                    >
                      定位
                    </button>
                  )}
                  <button
                    className={styles.actionBtn}
                    onClick={() => onIgnore(risk.id)}
                  >
                    忽略
                  </button>
                </div>
              </div>
              <p className={styles.itemDesc}>{risk.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
