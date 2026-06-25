import type { ExtractedInfo } from '../../types';
import styles from './KeyInfoCards.module.css';

interface KeyInfoCardsProps {
  info: ExtractedInfo;
}

export default function KeyInfoCards({ info }: KeyInfoCardsProps) {
  const { partyA, partyB, totalAmount, keyDates, coreClauses } = info;

  return (
    <div className={styles.grid}>
      <Card title="甲方信息">
        <InfoRow label="名称" value={partyA.name} />
        <InfoRow label="法定代表人" value={partyA.legalRep} />
        <InfoRow label="地址" value={partyA.address} />
        <InfoRow label="联系方式" value={partyA.contact} />
      </Card>

      <Card title="乙方信息">
        <InfoRow label="名称" value={partyB.name} />
        <InfoRow label="法定代表人" value={partyB.legalRep} />
        <InfoRow label="地址" value={partyB.address} />
        <InfoRow label="联系方式" value={partyB.contact} />
      </Card>

      <Card title="合同金额">
        <InfoRow label="金额" value={totalAmount.lowercase ? `¥${totalAmount.lowercase}` : ''} />
        <InfoRow label="币种" value={totalAmount.currency} />
        <InfoRow label="大写" value={totalAmount.uppercase} />
        <InfoRow label="付款方式" value={totalAmount.paymentTerms} />
        {totalAmount.paymentSchedule.length > 0 && (
          <div className={styles.schedule}>
            <span className={styles.scheduleLabel}>付款安排</span>
            <ul className={styles.scheduleList}>
              {totalAmount.paymentSchedule.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        <div className={styles.consistencyRow}>
          <span>金额大小写一致性</span>
          <span className={totalAmount.isConsistent ? styles.consistent : styles.inconsistent}>
            {totalAmount.isConsistent ? '✓ 一致' : '✗ 不一致'}
          </span>
        </div>
      </Card>

      <Card title="关键日期">
        {keyDates.length > 0 ? (
          keyDates.map((d, i) => (
            <InfoRow key={i} label={d.label} value={d.dateStr} />
          ))
        ) : (
          <InfoRow label="" value="未提取到日期信息" />
        )}
      </Card>

      <Card title="核心条款">
        {coreClauses.length > 0 ? (
          coreClauses.map((c, i) => (
            <div key={i} className={styles.clauseItem}>
              <span className={styles.clauseLabel}>{c.label}</span>
              <span className={styles.clauseContent}>{c.content}</span>
            </div>
          ))
        ) : (
          <InfoRow label="" value="未提取到核心条款" />
        )}
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>{title}</h3>
      <div className={styles.cardBody}>{children}</div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value || value === 'undefined') return null;
  return (
    <div className={styles.row}>
      {label && <span className={styles.rowLabel}>{label}</span>}
      <span className={styles.rowValue}>{value || '—'}</span>
    </div>
  );
}
