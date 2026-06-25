import styles from './Loading.module.css';

interface LoadingProps {
  text?: string;
}

export default function Loading({ text = '正在比对中...' }: LoadingProps) {
  return (
    <div className={styles.overlay}>
      <div className={styles.container}>
        <div className={styles.spinner} />
        <p className={styles.text}>{text}</p>
      </div>
    </div>
  );
}
