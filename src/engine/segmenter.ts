export interface Segment {
  id: string;
  clauseNo: string;
  title: string;
  text: string;
}

function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function findClauseHeadings(text: string): { index: number; clauseNo: string; title: string }[] {
  const patterns = [
    /第[零一二三四五六七八九十百千万\d]+条[\s\u3000]*[（(]?[^第\n]{0,50}?[)）]?/g,
    /第[零一二三四五六七八九十百千万\d]+章[\s\u3000]*[（(]?[^第\n]{0,50}?[)）]?/g,
    /第[零一二三四五六七八九十百千万\d]+节[\s\u3000]*[（(]?[^第\n]{0,50}?[)）]?/g,
    /^\d+[\.\、]\s*.+$/gm,
    /^[零一二三四五六七八九十]+[\.\、]\s*.+$/gm,
    /^（[零一二三四五六七八九十\d]+）\s*.+$/gm,
  ];

  const matches: { index: number; clauseNo: string; title: string }[] = [];

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    pattern.lastIndex = 0;
    while ((match = pattern.exec(text)) !== null) {
      const existing = matches.find((m) => m.index === match!.index);
      if (!existing) {
        matches.push({
          index: match.index,
          clauseNo: match[0].replace(/[\s\u3000]+/g, ' ').trim(),
          title: match[0].replace(/[\s\u3000]+/g, ' ').trim(),
        });
      }
    }
  }

  matches.sort((a, b) => a.index - b.index);
  return matches;
}

export function segmentText(text: string): Segment[] {
  const normalized = normalizeText(text);
  const headings = findClauseHeadings(normalized);

  if (headings.length === 0) {
    const paragraphs = normalized.split(/\n+/).filter((p) => p.trim());
    return paragraphs.map((para, idx) => ({
      id: `seg-${idx}`,
      clauseNo: `段落${idx + 1}`,
      title: para.length > 40 ? para.slice(0, 40) + '...' : para,
      text: para.trim(),
    }));
  }

  if (headings[0].index > 0) {
    const preamble = normalized.slice(0, headings[0].index).trim();
    if (preamble) {
      headings.unshift({
        index: 0,
        clauseNo: '前言',
        title: '前言',
      });
    }
  }

  const segments: Segment[] = [];

  for (let i = 0; i < headings.length; i++) {
    const start = headings[i].index;
    const end = i < headings.length - 1 ? headings[i + 1].index : normalized.length;

    let body = normalized.slice(start, end);
    const titleLine = headings[i].clauseNo;
    if (body.startsWith(titleLine)) {
      body = body.slice(titleLine.length).trim();
    }

    segments.push({
      id: `seg-${i}`,
      clauseNo: headings[i].clauseNo,
      title: headings[i].title,
      text: body.trim(),
    });
  }

  return segments;
}
