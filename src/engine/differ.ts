import { diffChars, diffWords } from 'diff';
import type { DiffSegment, CharDiff, DiffSummary } from '../types';
import type { Segment } from './segmenter';

function calculateSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;

  const changes = diffWords(a, b);
  let changedLen = 0;
  let totalLen = 0;

  for (const c of changes) {
    totalLen += c.value.length;
    if (c.added || c.removed) {
      changedLen += c.value.length;
    }
  }

  if (totalLen === 0) return 1;
  return 1 - changedLen / totalLen;
}

function generateCharDiffs(a: string, b: string): CharDiff[] {
  const changes = diffChars(a, b);
  return changes.map((c) => ({
    value: c.value,
    type: c.added ? 'added' : c.removed ? 'removed' : 'unchanged',
  }));
}

function alignSegments(template: Segment[], check: Segment[]): {
  template: (Segment | null)[];
  check: (Segment | null)[];
} {
  const tAligned: (Segment | null)[] = [];
  const cAligned: (Segment | null)[] = [];
  const used = new Set<number>();

  for (const tSeg of template) {
    let bestIdx = -1;
    let bestScore = 0;

    for (let j = 0; j < check.length; j++) {
      if (used.has(j)) continue;
      const score = calculateSimilarity(
        (tSeg.clauseNo + ' ' + tSeg.text).slice(0, 200),
        (check[j].clauseNo + ' ' + check[j].text).slice(0, 200)
      );
      if (score > bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }

    if (bestIdx >= 0 && bestScore > 0.3) {
      tAligned.push(tSeg);
      cAligned.push(check[bestIdx]);
      used.add(bestIdx);
    } else {
      tAligned.push(tSeg);
      cAligned.push(null);
    }
  }

  for (let j = 0; j < check.length; j++) {
    if (!used.has(j)) {
      tAligned.push(null);
      cAligned.push(check[j]);
    }
  }

  return { template: tAligned, check: cAligned };
}

export function diffSegments(template: Segment[], check: Segment[]): {
  segments: DiffSegment[];
  summary: DiffSummary;
} {
  const { template: tAligned, check: cAligned } = alignSegments(template, check);
  const segments: DiffSegment[] = [];
  const summary: DiffSummary = { added: 0, deleted: 0, modified: 0, equal: 0, total: 0 };

  for (let i = 0; i < tAligned.length; i++) {
    const tSeg = tAligned[i];
    const cSeg = cAligned[i];

    if (tSeg && !cSeg) {
      segments.push({
        id: `diff-${i}`,
        clauseNo: tSeg.clauseNo,
        type: 'deleted',
        templateText: tSeg.text,
        checkText: '',
        similarity: 0,
      });
      summary.deleted++;
    } else if (!tSeg && cSeg) {
      segments.push({
        id: `diff-${i}`,
        clauseNo: cSeg.clauseNo,
        type: 'added',
        templateText: '',
        checkText: cSeg.text,
        similarity: 0,
      });
      summary.added++;
    } else if (tSeg && cSeg) {
      const sim = calculateSimilarity(tSeg.text, cSeg.text);

      if (sim >= 0.95) {
        segments.push({
          id: `diff-${i}`,
          clauseNo: tSeg.clauseNo,
          type: 'equal',
          templateText: tSeg.text,
          checkText: cSeg.text,
          similarity: sim,
        });
        summary.equal++;
      } else {
        segments.push({
          id: `diff-${i}`,
          clauseNo: tSeg.clauseNo,
          type: 'modified',
          templateText: tSeg.text,
          checkText: cSeg.text,
          similarity: sim,
          charDiffs: generateCharDiffs(tSeg.text, cSeg.text),
        });
        summary.modified++;
      }
    }
  }

  summary.total = segments.length;
  return { segments, summary };
}
