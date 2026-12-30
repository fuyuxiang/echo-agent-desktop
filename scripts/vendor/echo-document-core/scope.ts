export function requestedPages(question: string) {
  const digit = (s: string) => '零一二三四五六七八九'.indexOf(s)
  question = question.normalize('NFKC').replace(/([第到至–—~-])\s*([一二三四五六七八九十]{1,3})(?=\s*[页到至–—~-])/g,
    (_, prefix, n: string) => {
      const [a,b] = n.split('十')
      return prefix + (b == null ? digit(a) : (a ? digit(a) : 1) * 10 + digit(b))
    })
  const pages = new Set<number>()
  for (const match of question.matchAll(/第\s*(\d{1,6})\s*(?:页?\s*[-–—~至到]\s*第?\s*(\d{1,6})\s*)?页/g)) {
    const first = Number(match[1]), last = Number(match[2] ?? match[1])
    if (!first || first > last || last - first >= 100) return []
    for (let page = first; page <= last; page++) pages.add(page)
    if (pages.size > 100) return []
  }
  if (pages.size) return [...pages].sort((a, b) => a - b)
}

export function pageList(pages: number[]) {
  const ranges: string[] = []
  for (let i = 0; i < pages.length; i++) {
    const start = pages[i]
    while (pages[i + 1] === pages[i] + 1) i++
    ranges.push(start === pages[i] ? String(start) : start + (pages[i] === start + 1 ? '、' : '–') + pages[i])
  }
  return ranges.join('、')
}
