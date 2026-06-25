import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistoryList, getHistoryResult, deleteHistoryRecord, clearAllHistory, formatTime } from '../utils/storage';
import type { StoredHistoryRecord, AnalysisResult } from '../types';
import styles from './HistoryPage.module.css';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<StoredHistoryRecord[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadRecords = useCallback(() => {
    setRecords(getHistoryList());
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleView = useCallback(
    (id: string) => {
      const result: AnalysisResult | null = getHistoryResult(id);
      const meta = records.find((r) => r.id === id);
      if (result && meta) {
        navigate('/result', {
          state: {
            saved: result,
            templateFileName: meta.templateFileName,
            checkFileName: meta.checkFileName,
          },
        });
      }
    },
    [records, navigate]
  );

  const handleDelete = useCallback(
    (id: string) => {
      setDeletingId(id);
      deleteHistoryRecord(id);
      loadRecords();
      setDeletingId(null);
    },
    [loadRecords]
  );

  const handleClearAll = useCallback(() => {
    clearAllHistory();
    setRecords([]);
    setConfirmClear(false);
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerRow}>
            <button className={styles.backBtn} onClick={() => navigate('/')}>
              ← 返回上传
            </button>
            <h1 className={styles.title}>历史比对记录</h1>
            {records.length > 0 && (
              <>
                {confirmClear ? (
                  <div className={styles.confirmClear}>
                    <span>确认清空？</span>
                    <button className={styles.confirmYes} onClick={handleClearAll}>
                      确认
                    </button>
                    <button
                      className={styles.confirmNo}
                      onClick={() => setConfirmClear(false)}
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    className={styles.clearBtn}
                    onClick={() => setConfirmClear(true)}
                  >
                    清空全部
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {records.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>📋</div>
            <p className={styles.emptyText}>暂无历史比对记录</p>
            <p className={styles.emptyHint}>完成一次合同比对后，记录将自动保存在这里</p>
            <button className={styles.goBtn} onClick={() => navigate('/')}>
              开始新的比对
            </button>
          </div>
        ) : (
          <div className={styles.list}>
            {records.map((record) => (
              <div key={record.id} className={styles.card}>
                <div className={styles.cardMain} onClick={() => handleView(record.id)}>
                  <div className={styles.cardInfo}>
                    <div className={styles.cardFiles}>
                      <span className={styles.tplName}>{record.templateFileName}</span>
                      <span className={styles.cardVs}>VS</span>
                      <span className={styles.chkName}>{record.checkFileName}</span>
                    </div>
                    <div className={styles.cardTime}>{formatTime(record.createdAt)}</div>
                  </div>
                  <div className={styles.cardStats}>
                    <div className={styles.statItem}>
                      <span className={styles.statNum} style={{ color: '#22c55e' }}>
                        +{record.summary.added}
                      </span>
                      <span className={styles.statLabel}>新增</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statNum} style={{ color: '#ef4444' }}>
                        -{record.summary.deleted}
                      </span>
                      <span className={styles.statLabel}>删除</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statNum} style={{ color: '#f59e0b' }}>
                        ~{record.summary.modified}
                      </span>
                      <span className={styles.statLabel}>修改</span>
                    </div>
                    {record.riskCount > 0 && (
                      <div className={styles.statItem}>
                        <span
                          className={styles.statNum}
                          style={{ color: record.highRiskCount > 0 ? '#ef4444' : '#f59e0b' }}
                        >
                          ⚠{record.riskCount}
                        </span>
                        <span className={styles.statLabel}>风险</span>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  className={styles.deleteBtn}
                  title="删除此记录"
                  onClick={() => handleDelete(record.id)}
                  disabled={deletingId === record.id}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
