export interface Selection {
  block?: 'paragraph' | 'table'
  sheet?: string
  rows?: [number, number]
  cols?: [number, number]
  error?: string
}

function col(name: string) {
  return Array.from(name.toUpperCase()).reduce((sum, c) => sum * 26 + c.charCodeAt(0) - 64, 0)
}

export function includes(range: [number,number] | undefined, n: number) {
  return !range || (range[0] <= n && n <= range[1])
}

// Reject contradictory locations instead of extending the selection to the entire file.
export function selection(question: string, ext: string): Selection {
  const result: Selection = {}
  const bad = { error: '不能确定所选范围，请单独指定文件、段落、行号或单元格范围。' }
  const q = question.normalize('NFKC')
  const blocks = [...q.matchAll(/第\s*(\d+)\s*(?:[-至到–~]\s*第?\s*(\d+)\s*)?(?:个|张)?(段落?|表格?|行|条记录)/g)]
  const cells = [...q.matchAll(/(?:^|[^A-Za-z0-9])([A-Za-z]{1,3})(\d{1,7})(?:\s*:\s*([A-Za-z]{1,3})(\d{1,7}))?(?![A-Za-z0-9])/g)]
  const sheet = q.match(/(?:工作表|sheet)\s*[「“"'《]([^」”"'》]+)[」”"'》]/i)?.[1] ??
    q.replace(/^(?:只|仅)?(?:看|读|查|读取|提取|分析)/, '').match(/(?:^|\s)(?:'([^']+)'|([^\s'!]+?))!(?=[a-z]+\d)/i)?.slice(1).find(Boolean)
  if (sheet) result.sheet = sheet
  const tabular = ext === '.xlsx' || ext === '.csv'
  if (sheet && ext !== '.xlsx' || blocks.length > 1 || sheet && (q.split('!').length > 2 || /[」”"'》]\s*[、和与]/.test(q))) return bad
  if (blocks.length) {
    const [, a, b, kind] = blocks[0]
    if (/^[表段]/.test(kind)) {
      if (ext !== '.docx') return bad
      result.block = kind.startsWith('表') ? 'table' : 'paragraph'
    } else if (!tabular && !['.txt','.md'].includes(ext)) return bad
    result.rows = [+a, +(b ?? a)]
  }
  if (tabular && cells.length) {
    if (cells.length > 1 || blocks.length) return bad
    const [, c, a, d, b] = cells[0]
    result.cols = [col(c), col(d ?? c)]
    result.rows = [+a, +(b ?? a)]
  }
  if (result.rows && (result.rows[0] < 1 || result.rows[1] < result.rows[0]) ||
    result.cols && result.cols[1] < result.cols[0]) return bad
  if (/(?:仅|只|跳过|排除|除外|不要读).{0,15}(?:工作表|第.{1,6}(?:段|表|行)|表格|单元格|列)/.test(q)
    && (!result.rows && !sheet || /跳过|排除|除外|不要读/.test(q))) return bad
  return result
}
