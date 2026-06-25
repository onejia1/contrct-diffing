import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import FileUploader from '../components/Upload/FileUploader';
import Loading from '../components/common/Loading';
import { parseFile } from '../engine/parser';
import type { TemplateInfo } from '../types';
import styles from './UploadPage.module.css';

export interface FileInfo {
  name: string;
  size: number;
  file: File;
  loaded: boolean;
}

const ALLOWED_FORMATS = '.docx,.pdf';
const MAX_SIZE = 20 * 1024 * 1024;

const PRESET_TEMPLATES: TemplateInfo[] = [
  { name: '通用采购合同', filename: '通用采购合同.docx', url: '/templates/通用采购合同.docx' },
  { name: '劳动合同', filename: '劳动合同.docx', url: '/templates/劳动合同.docx' },
  { name: '租赁合同', filename: '租赁合同.docx', url: '/templates/租赁合同.docx' },
];

export default function UploadPage() {
  const navigate = useNavigate();
  const [templateFile, setTemplateFile] = useState<FileInfo | null>(null);
  const [checkFile, setCheckFile] = useState<FileInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const validateFile = (file: File): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'docx' && ext !== 'pdf') {
      return `不支持的文件格式: .${ext}，请上传 .docx 或 .pdf 文件`;
    }
    if (file.size > MAX_SIZE) {
      return '文件大小不能超过 20MB';
    }
    return null;
  };

  const handleTemplateSelect = useCallback((file: File) => {
    const err = validateFile(file);
    if (err) { setError(err); return; }
    setError(null);
    setTemplateFile({ name: file.name, size: file.size, file, loaded: false });
  }, []);

  const handleCheckSelect = useCallback((file: File) => {
    const err = validateFile(file);
    if (err) { setError(err); return; }
    setError(null);
    setCheckFile({ name: file.name, size: file.size, file, loaded: false });
  }, []);

  const handleTemplateRemove = useCallback(() => {
    setTemplateFile(null);
  }, []);

  const handleCheckRemove = useCallback(() => {
    setCheckFile(null);
  }, []);

  const handleTemplateLoad = useCallback(async (fileName: string) => {
    setError(null);
    try {
      const url = `/templates/${fileName}`;
      const response = await fetch(url);
      if (!response.ok) {
        setError(`模版文件 "${fileName}" 未找到，请在 public/templates/ 目录中添加`);
        return;
      }
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      setTemplateFile({ name: fileName, size: file.size, file, loaded: false });
    } catch {
      setError('加载模版文件失败');
    }
  }, []);

  const handleStartCompare = useCallback(async () => {
    if (!templateFile || !checkFile) return;

    setIsLoading(true);
    setError(null);

    try {
      const [templateText, checkText] = await Promise.all([
        parseFile(templateFile.file),
        parseFile(checkFile.file),
      ]);

      navigate('/result', {
        state: {
          templateText,
          checkText,
          templateFileName: templateFile.name,
          checkFileName: checkFile.name,
        },
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : '文件解析失败';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [templateFile, checkFile, navigate]);

  const canStart = templateFile && checkFile;

  return (
    <div className={styles.page}>
      {isLoading && <Loading text="正在解析文件，准备比对..." />}

      <div className={styles.container}>
        <nav className={styles.topNav}>
          <Link to="/history" className={styles.historyLink}>
            📋 历史记录
          </Link>
        </nav>
        <header className={styles.header}>
          <h1 className={styles.title}>合同比对平台</h1>
          <p className={styles.subtitle}>
            上传模版合同与待校验合同，快速发现差异、提取关键信息、识别潜在风险
          </p>
        </header>

        {error && (
          <div className={styles.error}>
            <span>{error}</span>
            <button className={styles.errorClose} onClick={() => setError(null)}>✕</button>
          </div>
        )}

        <div className={styles.uploadRow}>
          <FileUploader
            label="上传模版（基准）"
            subLabel="作为比对的基准文件"
            file={templateFile}
            onFileSelect={handleTemplateSelect}
            onRemove={handleTemplateRemove}
            accept={ALLOWED_FORMATS}
          />
          <div className={styles.vsBadge}>VS</div>
          <FileUploader
            label="上传待校验文件"
            subLabel="需要与模版比对的文件"
            file={checkFile}
            onFileSelect={handleCheckSelect}
            onRemove={handleCheckRemove}
            accept={ALLOWED_FORMATS}
          />
        </div>

        <button
          className={`${styles.startBtn} ${canStart ? styles.startBtnActive : ''}`}
          disabled={!canStart}
          onClick={handleStartCompare}
        >
          开始比对
        </button>

        <div className={styles.templateSection}>
          <p className={styles.templateHint}>— 或选择预设模版 —</p>
          <div className={styles.templateList}>
            {PRESET_TEMPLATES.map((tpl) => (
              <button
                key={tpl.filename}
                className={styles.templateBtn}
                onClick={() => handleTemplateLoad(tpl.filename)}
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
