import { readFileSync } from 'node:fs'
import { parse } from './catalog.mjs'
import { categoryPath, pagePath, pageSize } from './paths'

export const catalog = parse(readFileSync('upstream.md','utf8'))
export const categories = [...new Set<string>(catalog.flatMap(p => p.tags))].sort()
export const groups = new Map(['', ...categories].map(tag =>
  [tag, tag ? catalog.filter(p => p.tags.includes(tag)) : catalog] as const
))
export const pages = [...groups].flatMap(([tag, items]) =>
  Array.from({length: Math.ceil(items.length/pageSize)}, (_,i) => ({
    tag, page: i+1, path: pagePath(categoryPath(tag),i+1)
  }))
)
