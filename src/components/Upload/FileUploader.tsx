import styles from './FileUploader.module.css';
import type { FileInfo } from '../../pages/UploadPage';

interface FileUploaderProps {
  label: string;
  subLabel: string;
  file: FileInfo | null;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  accept: string;
}

export default function FileUploader({
  label,
  subLabel,
  file,
  onFileSelect,
  onRemove,
  accept,
}: FileUploaderProps) {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      onFileSelect(droppedFile);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      onFileSelect(selectedFile);
    }
    e.target.value = '';
  };

  if (file) {
    return (
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>{label}</span>
          <button className={styles.removeBtn} onClick={onRemove} title="移除文件">
            ✕
          </button>
        </div>
        <div className={styles.fileInfo}>
          <span className={styles.fileIcon}>📄</span>
          <div className={styles.fileMeta}>
            <span className={styles.fileName}>{file.name}</span>
            <span className={styles.fileSize}>{formatSize(file.size)}</span>
          </div>
          {file.loaded && <span className={styles.checkBadge}>✓</span>}
        </div>
      </div>
    );
  }

  return (
    <div
      className={styles.dropzone}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept={accept}
        onChange={handleChange}
        className={styles.input}
        id={`upload-${label}`}
      />
      <label htmlFor={`upload-${label}`} className={styles.dropLabel}>
        <div className={styles.icon}>📤</div>
        <div className={styles.title}>{label}</div>
        <div className={styles.subLabel}>{subLabel}</div>
        <div className={styles.hint}>拖拽文件到此处 或 点击上传</div>
      </label>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
