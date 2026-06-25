import { useRef, useEffect } from 'react';
import type { DiffSegment, CharDiff } from '../../types';
import styles from './DiffViewer.module.css';

interface DiffViewerProps {
  segments: DiffSegment[];
  filter: string;
  onFilterChange: (filter: string) => void;
  templateFileName: string;
  checkFileName: string;
}

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'added', label: '新增' },
  { key: 'deleted', label: '删除' },
  { key: 'modified', label: '修改' },
];

export default function DiffViewer({
  segments,
  filter,
  onFilterChange,
  templateFileName,
  checkFileName,
}: DiffViewerProps) {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const leftEl = leftRef.current;
    const rightEl = rightRef.current;
    if (!leftEl || !rightEl) return;

    const syncScroll = (source: HTMLDivElement, target: HTMLDivElement) => {
      target.scrollTop = source.scrollTop;
    };

    const handleLeftScroll = () => syncScroll(leftEl, rightEl);
    const handleRightScroll = () => syncScroll(rightEl, leftEl);

    leftEl.addEventListener('scroll', handleLeftScroll);
    rightEl.addEventListener('scroll', handleRightScroll);

    return () => {
      leftEl.removeEventListener('scroll', handleLeftScroll);
      rightEl.removeEventListener('scroll', handleRightScroll);
    };
  }, []);

  const renderCharDiffsLeft = (charDiffs: CharDiff[] | undefined) => {
    if (!charDiffs) return null;
    return charDiffs
      .filter((d) => d.type !== 'added')
      .map((d, i) => (
        <span key={i} className={d.type === 'removed' ? styles.charRemoved : ''}>
          {d.value}
        </span>
      ));
  };

  const renderCharDiffsRight = (charDiffs: CharDiff[] | undefined) => {
    if (!charDiffs) return null;
    return charDiffs
      .filter((d) => d.type !== 'removed')
      .map((d, i) => (
        <span key={i} className={d.type === 'added' ? styles.charAdded : ''}>
          {d.value}
        </span>
      ));
  };

  if (segments.length === 0) {
    return (
      <div className={styles.empty}>
        <p>该筛选条件下没有差异项</p>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.filterBar}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`${styles.filterBtn} ${filter === f.key ? styles.filterBtnActive : ''}`}
            onClick={() => onFilterChange(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className={styles.viewer}>
        <div className={styles.paneHeader}>
          <span className={styles.paneLabel}>{templateFileName}</span>
          <span className={styles.paneHint}>模版（基准）</span>
        </div>
        <div className={styles.paneHeader}>
          <span className={styles.paneLabel}>{checkFileName}</span>
          <span className={styles.paneHint}>待校验文件</span>
        </div>

        <div className={styles.paneBody} ref={leftRef}>
          {segments.map((seg) => (
            <div
              key={seg.id}
              className={`${styles.block} ${
                seg.type === 'deleted'
                  ? styles.blockDeleted
                  : seg.type === 'added'
                  ? styles.blockAdded
                  : seg.type === 'modified'
                  ? styles.blockModified
                  : styles.blockEqual
              }`}
            >
              <div className={styles.blockHeader}>
                <span
                  className={`${styles.typeTag} ${
                    seg.type === 'deleted'
                      ? styles.tagDeleted
                      : seg.type === 'added'
                      ? styles.tagAdded
                      : seg.type === 'modified'
                      ? styles.tagModified
                      : styles.tagEqual
                  }`}
                >
                  {seg.type === 'deleted'
                    ? '删除'
                    : seg.type === 'added'
                    ? '新增'
                    : seg.type === 'modified'
                    ? '修改'
                    : '一致'}
                </span>
                <span className={styles.clauseNo}>{seg.clauseNo}</span>
              </div>
              <div className={styles.blockText}>
                {seg.type !== 'added' &&
                  (seg.charDiffs ? renderCharDiffsLeft(seg.charDiffs) : seg.templateText || '(空)')}
              </div>
            </div>
          ))}
        </div>

        <div className={styles.paneBody} ref={rightRef}>
          {segments.map((seg) => (
            <div
              key={seg.id}
              className={`${styles.block} ${
                seg.type === 'deleted'
                  ? styles.blockDeleted
                  : seg.type === 'added'
                  ? styles.blockAdded
                  : seg.type === 'modified'
                  ? styles.blockModified
                  : styles.blockEqual
              }`}
            >
              <div className={styles.blockHeader}>
                <span
                  className={`${styles.typeTag} ${
                    seg.type === 'deleted'
                      ? styles.tagDeleted
                      : seg.type === 'added'
                      ? styles.tagAdded
                      : seg.type === 'modified'
                      ? styles.tagModified
                      : styles.tagEqual
                  }`}
                >
                  {seg.type === 'deleted'
                    ? '—'
                    : seg.type === 'added'
                    ? '新增'
                    : seg.type === 'modified'
                    ? '修改'
                    : '一致'}
                </span>
                <span className={styles.clauseNo}>{seg.clauseNo}</span>
              </div>
              <div className={styles.blockText}>
                {seg.type !== 'deleted' &&
                  (seg.charDiffs ? renderCharDiffsRight(seg.charDiffs) : seg.checkText || '(空)')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
