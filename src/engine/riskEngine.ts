import type { RiskRule, RiskItem, DiffSegment, ExtractedInfo } from '../types';

function generateId(): string {
  return `risk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const rules: RiskRule[] = [
  {
    name: 'missingConfidentiality',
    description: '模版中存在保密条款但在校验文件中缺失',
    level: 'high',
    check: (diffs: DiffSegment[]) => {
      const deleted = diffs.filter(
        (d) => d.type === 'deleted' && /保密|商业秘密|保密义务|秘密/.test(d.templateText)
      );
      if (deleted.length > 0) {
        return {
          id: generateId(),
          level: 'high',
          title: '缺少保密条款',
          description: `模版中的"${deleted[0].clauseNo}"条款在校验文件中被删除，请确认是否可接受`,
          relatedSegmentId: deleted[0].id,
          rule: 'missingConfidentiality',
        };
      }
      return null;
    },
  },
  {
    name: 'missingLiability',
    description: '模版中存在违约条款但在校验文件中缺失',
    level: 'high',
    check: (diffs: DiffSegment[]) => {
      const deleted = diffs.filter(
        (d) => d.type === 'deleted' && /违约|赔偿|损失/.test(d.templateText)
      );
      if (deleted.length > 0) {
        return {
          id: generateId(),
          level: 'high',
          title: '缺少违约责任条款',
          description: `模版中的"${deleted[0].clauseNo}"违约条款在校验文件中被删除，这可能带来重大法律风险`,
          relatedSegmentId: deleted[0].id,
          rule: 'missingLiability',
        };
      }
      return null;
    },
  },
  {
    name: 'amountChanged',
    description: '金额数值发生变化',
    level: 'high',
    check: (diffs: DiffSegment[], info: ExtractedInfo) => {
      const modified = diffs.filter(
        (d) =>
          d.type === 'modified' && /[\d,]+\.?\d*\s*[元万]|[￥¥\$]/.test(d.templateText + d.checkText)
      );
      if (modified.length > 0 && info.totalAmount.value > 0) {
        const amountStr = info.totalAmount.lowercase;
        return {
          id: generateId(),
          level: 'high',
          title: '合同金额发生变更',
          description: `校验文件中金额相关条款发生变化，当前金额为${amountStr ? '¥' + amountStr : '无法识别'}，请仔细核对`,
          relatedSegmentId: modified[0].id,
          rule: 'amountChanged',
        };
      }
      return null;
    },
  },
  {
    name: 'penaltyIncreased',
    description: '违约金比例提高超过基准',
    level: 'high',
    check: (diffs: DiffSegment[]) => {
      const modified = diffs.filter(
        (d) =>
          d.type === 'modified' &&
          /违约|违约金/.test(d.templateText + d.checkText) &&
          /\d+\s*[%％]/.test(d.templateText + d.checkText)
      );
      if (modified.length > 0) {
        const tMatch = modified[0].templateText.match(/(\d+)\s*[%％]/);
        const cMatch = modified[0].checkText.match(/(\d+)\s*[%％]/);
        if (tMatch && cMatch && Number(cMatch[1]) > Number(tMatch[1]) * 1.5) {
          return {
            id: generateId(),
            level: 'high',
            title: '违约金比例显著提高',
            description: `违约金比例从${tMatch[0]}变更为${cMatch[0]}，提高超过50%，请审慎评估`,
            relatedSegmentId: modified[0].id,
            rule: 'penaltyIncreased',
          };
        }
      }
      return null;
    },
  },
  {
    name: 'dateShortened',
    description: '关键期限缩短超过30%',
    level: 'medium',
    check: (diffs: DiffSegment[]) => {
      const modified = diffs.filter(
        (d) =>
          d.type === 'modified' &&
          /日内|天内|期限|期间/.test(d.templateText + d.checkText) &&
          /\d+/.test(d.templateText + d.checkText)
      );
      if (modified.length > 0) {
        const tNums = modified[0].templateText.match(/(\d+)\s*[日个]/);
        const cNums = modified[0].checkText.match(/(\d+)\s*[日个]/);
        if (tNums && cNums && Number(cNums[1]) < Number(tNums[1]) * 0.7) {
          return {
            id: generateId(),
            level: 'medium',
            title: '履行期限缩短',
            description: `期限从${tNums[0]}缩短为${cNums[0]}，缩短超过30%，请确认是否影响履约`,
            relatedSegmentId: modified[0].id,
            rule: 'dateShortened',
          };
        }
      }
      return null;
    },
  },
  {
    name: 'vagueExpression',
    description: '存在模糊兜底表述',
    level: 'low',
    check: (diffs: DiffSegment[]) => {
      const vaguePatterns = [
        /合理期限/,
        /适当补偿/,
        /必要.*?费用/,
        /协商解决/,
        /友好协商/,
        /另行约定/,
        /以.*?为准/,
        /等(?:其他|相关)?.*?情形/,
      ];

      for (const seg of diffs) {
        const text = seg.checkText || seg.templateText;
        for (const pattern of vaguePatterns) {
          if (pattern.test(text)) {
            return {
              id: generateId(),
              level: 'low',
              title: '存在模糊表述',
              description: `"${seg.clauseNo}"中包含了模糊表述，可能在实际履行时产生争议`,
              relatedSegmentId: seg.id,
              rule: 'vagueExpression',
            };
          }
        }
      }
      return null;
    },
  },
  {
    name: 'amountMismatch',
    description: '合同金额大小写不一致',
    level: 'high',
    check: (_diffs: DiffSegment[], info: ExtractedInfo) => {
      if (
        info.totalAmount.uppercase &&
        info.totalAmount.lowercase &&
        !info.totalAmount.isConsistent
      ) {
        return {
          id: generateId(),
          level: 'high',
          title: '金额大小写不一致',
          description: `合同金额大写"${info.totalAmount.uppercase}"与小写"${info.totalAmount.lowercase}"不匹配，请核实`,
          rule: 'amountMismatch',
        };
      }
      return null;
    },
  },
  {
    name: 'unilateralTermination',
    description: '存在单方任意解除权',
    level: 'high',
    check: (diffs: DiffSegment[]) => {
      const patterns = [
        /甲方.*?有权.*?单方.*?(?:解除|终止)/,
        /(?:甲方|乙方).*?任意.*?(?:解除|终止)/,
        /有权.*?随时.*?(?:解除|终止)/,
      ];

      for (const seg of diffs) {
        const text = seg.checkText || seg.templateText;
        for (const pattern of patterns) {
          if (pattern.test(text)) {
            return {
              id: generateId(),
              level: 'high',
              title: '单方任意解除权',
              description: `"${seg.clauseNo}"中存在单方任意解除权表述，这可能导致合同稳定性风险`,
              relatedSegmentId: seg.id,
              rule: 'unilateralTermination',
            };
          }
        }
      }
      return null;
    },
  },
];

export function runRiskAnalysis(diffs: DiffSegment[], info: ExtractedInfo): RiskItem[] {
  const risks: RiskItem[] = [];
  for (const rule of rules) {
    const result = rule.check(diffs, info);
    if (result) {
      risks.push(result);
    }
  }

  risks.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.level] - order[b.level];
  });

  return risks;
}
