import type { ExtractedInfo, PartyInfo, AmountInfo, DateInfo, ClauseInfo } from '../types';

function extractPartyA(text: string): PartyInfo {
  const result: PartyInfo = { name: '', legalRep: '', address: '', contact: '' };

  result.name = matchFirst(text, [
    /甲方[：:\s]*[（(]?([^)）\n]{2,40}?)[)）]?[，,\n]/,
    /甲方[：:\s]*[（(【]?\s*([^)）】\n]{2,40}?)\s*[)）】]?\n/,
    /甲方[：:\s]*\n?\s*名称[：:\s]*([^\n]{2,40})/,
  ]);

  result.legalRep = matchFirst(text, [
    /法定代表人[：:\s]*([^\n]{2,20})/,
    /法定代表[：:\s]*([^\n]{2,20})/,
  ]);

  result.address = matchFirst(text, [
    /地址[：:\s]*([^\n]{5,80})/,
    /住所[：:\s]*([^\n]{5,80})/,
  ]);

  result.contact = matchFirst(text, [
    /联系电话[：:\s]*([^\n]{7,20})/,
    /电话[：:\s]*([^\n]{7,20})/,
  ]);

  return result;
}

function extractPartyB(text: string): PartyInfo {
  const result: PartyInfo = { name: '', legalRep: '', address: '', contact: '' };

  result.name = matchFirst(text, [
    /乙方[：:\s]*[（(]?([^)）\n]{2,40}?)[)）]?[，,\n]/,
    /乙方[：:\s]*[（(【]?\s*([^)）】\n]{2,40}?)\s*[)）】]?\n/,
    /乙方[：:\s]*\n?\s*名称[：:\s]*([^\n]{2,40})/,
  ]);

  result.legalRep = matchFirst(text, [
    /法定代表人[：:\s]*([^\n]{2,20})/,
    /法定代表[：:\s]*([^\n]{2,20})/,
  ]);

  result.address = matchFirst(text, [
    /地址[：:\s]*([^\n]{5,80})/,
    /住所[：:\s]*([^\n]{5,80})/,
  ]);

  result.contact = matchFirst(text, [
    /联系电话[：:\s]*([^\n]{7,20})/,
    /电话[：:\s]*([^\n]{7,20})/,
  ]);

  return result;
}

function extractAmount(text: string): AmountInfo {
  const result: AmountInfo = {
    value: 0,
    currency: '人民币',
    uppercase: '',
    lowercase: '',
    isConsistent: true,
    paymentTerms: '',
    paymentSchedule: [],
  };

  result.lowercase = matchFirst(text, [
    /总?(?:合同)?(?:金额|价款|总价)[：:\s]*[￥¥]?\s*([\d,]+\.?\d*)\s*元?/,
    /(?:金额|价款|总价)(?:为|总计)[：:\s]*[￥¥]?\s*([\d,]+\.?\d*)\s*元?/,
    /[￥¥]\s*([\d,]+\.?\d*)\s*元?/,
  ]);

  result.value = parseFloat(result.lowercase?.replace(/,/g, '') || '0');

  result.currency = matchFirst(text, [
    /(?:币种|币别)[：:\s]*(人民币|美元|欧元|日元|港币)/,
  ]) || '人民币';

  result.uppercase = matchFirst(text, [
    /大写[：:\s]*([零壹贰叁肆伍陆柒捌玖拾佰仟万亿元整角分]+)/,
    /([壹贰叁肆伍陆柒捌玖拾佰仟万亿元整角分]+)整/i,
  ]);

  if (result.uppercase && result.lowercase) {
    result.isConsistent = checkAmountConsistency(result.uppercase, result.value);
  }

  result.paymentTerms = matchFirst(text, [
    /付款方式[：:\s]*([^\n]{5,60})/,
    /支付方式[：:\s]*([^\n]{5,60})/,
  ]) || '未提取';

  const scheduleMatch = text.match(/(?:付款|支付)(?:节点|计划|安排)[：:\s]*([^。；\n]+(?:[。；\n][^。；\n]{3,40}){0,4})/);
  if (scheduleMatch) {
    result.paymentSchedule = scheduleMatch[1]
      .split(/[。；\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return result;
}

function extractDates(text: string): DateInfo[] {
  const dates: DateInfo[] = [];

  const patterns: { label: string; pattern: RegExp }[] = [
    {
      label: '签署日期',
      pattern: /(?:签(?:署|订|约)|签订)\s*日期[：:\s]*[（(]?(\d{4})[年.\-/](\d{1,2})[月.\-/](\d{1,2})[日)）]?/,
    },
    {
      label: '生效日期',
      pattern: /(?:生效|开始)\s*日期[：:\s]*[（(]?(\d{4})[年.\-/](\d{1,2})[月.\-/](\d{1,2})[日)）]?/,
    },
    {
      label: '到期日期',
      pattern: /(?:到期|终止|截止|届满)\s*日期[：:\s]*[（(]?(\d{4})[年.\-/](\d{1,2})[月.\-/](\d{1,2})[日)）]?/,
    },
  ];

  for (const { label, pattern } of patterns) {
    const match = text.match(pattern);
    if (match) {
      dates.push({
        label,
        dateStr: `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`,
      });
    }
  }

  const periodMatch = text.match(/合同(?:有效)?期(?:限|为)[：:\s]*[自]?.*?(\d{4}[年.\-/]\d{1,2}[月.\-/]\d{1,2}[日]?)\s*[至起]\s*(\d{4}[年.\-/]\d{1,2}[月.\-/]\d{1,2}[日]?)/);
  if (periodMatch) {
    if (!dates.find((d) => d.label === '生效日期')) {
      dates.push({ label: '生效日期(从期限推算)', dateStr: periodMatch[1] });
    }
    if (!dates.find((d) => d.label === '到期日期')) {
      dates.push({ label: '到期日期(从期限推算)', dateStr: periodMatch[2] });
    }
  }

  return dates;
}

function extractCoreClauses(text: string): ClauseInfo[] {
  const clauses: ClauseInfo[] = [];

  const patterns: { label: string; pattern: RegExp }[] = [
    {
      label: '违约金',
      pattern: /(?:违约金|违约[金责]).*?[：:\s]*([^。\n]{10,80})/,
    },
    {
      label: '争议解决',
      pattern: /(?:争议解决|争议.*?解决|管辖).*?[：:\s]*([^。\n]{10,80})/,
    },
    {
      label: '保密条款',
      pattern: /(?:保密|商业秘密|保密义务).*?[：:\s]*([^。\n]{10,80})/,
    },
    {
      label: '知识产权',
      pattern: /(?:知识产权|著作权|专利权|商标权).*?[：:\s]*([^。\n]{10,80})/,
    },
    {
      label: '不可抗力',
      pattern: /(?:不可抗力).*?[：:\s]*([^。\n]{10,80})/,
    },
  ];

  for (const { label, pattern } of patterns) {
    const match = text.match(pattern);
    if (match) {
      clauses.push({ label, content: match[1]?.trim() || match[0].trim() });
    }
  }

  return clauses;
}

function extractPartyBFromB(text: string): PartyInfo {
  const b = extractPartyB(text);
  if (b.name) return b;

  const fallback = extractPartyA(text);
  if (fallback.name) {
    const second = matchSecond(text, [
      /(?:甲方|乙方)[：:\s]*[（(]?([^)）\n]{2,40}?)[)）]?[，,\n]/g,
    ]);
    if (second && second !== fallback.name) {
      return { ...fallback, name: second };
    }
  }
  return b;
}

function matchFirst(text: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) return match[1].trim();
  }
  return '';
}

function matchSecond(text: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length >= 2) return matches[1][1]?.trim() || '';
  }
  return '';
}

function checkAmountConsistency(uppercase: string, value: number): boolean {
  if (!uppercase || value <= 0) return true;
  try {
    const expected = numberToChinese(value);
    const cleaned = uppercase.replace(/整$/, '').replace(/\s/g, '');
    return cleaned === expected;
  } catch {
    return true;
  }
}

const CN_NUMS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
const CN_UNITS = ['', '拾', '佰', '仟'];
const CN_BIG_UNITS = ['', '万', '亿', '万亿'];

function numberToChinese(num: number): string {
  if (num === 0) return '零元';
  const str = String(Math.floor(num));
  const len = str.length;
  const result: string[] = [];
  let hasZero = false;

  for (let i = 0; i < len; i++) {
    const digit = Number(str[i]);
    const pos = len - i - 1;
    const unitPos = pos % 4;
    const bigUnitPos = Math.floor(pos / 4);

    if (digit !== 0) {
      if (hasZero) {
        result.push('零');
        hasZero = false;
      }
      result.push(CN_NUMS[digit]);
      result.push(CN_UNITS[unitPos]);
    } else {
      hasZero = true;
    }

    if (unitPos === 0 && bigUnitPos > 0 && pos > 0) {
      result.push(CN_BIG_UNITS[bigUnitPos]);
    }
  }

  return result.join('') + '元';
}

export function extractInfo(text: string): ExtractedInfo {
  return {
    partyA: extractPartyA(text),
    partyB: extractPartyBFromB(text),
    totalAmount: extractAmount(text),
    keyDates: extractDates(text),
    coreClauses: extractCoreClauses(text),
  };
}
