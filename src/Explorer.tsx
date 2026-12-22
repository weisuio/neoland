import { useState, useMemo, useEffect, useRef } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import MiniSearch from 'minisearch'

type Plugin = {
  slug: string
  id: string
  name: string
  owner: string
  description: string
  tags: string[]
}

const views = ['Plugins', 'Colorschemes']

export default function Explorer({ items }: { items: Plugin[] }) {
  const [view, setView] = useState(0)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState(30)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const previous = history.state?.directory
    if (previous) {
      setView(previous.view)
      setQuery(previous.query)
      setCategory(previous.category)
      setLimit(previous.limit)
      requestAnimationFrame(() => window.scrollTo(0, previous.y))
    }
    function focusSearch(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement === document.body) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const index = useMemo(() => {
    const search = new MiniSearch({fields: ['name','owner','description','tags']})
    search.addAll(items.map(p => ({...p, tags: p.tags.join(' ')})))
    return search
  }, [items])

  const noun = view === 0 ? 'plugin' : 'colorscheme'
  const scope = view === 0 ? items : items.filter(p => p.tags.includes('Colorscheme'))
  const categories = [...new Set(scope.flatMap(p => p.tags))].sort()
  const results = useMemo(() => {
    if (!query.trim()) return items
    const byId = new Map(items.map(p => [p.id,p]))
    return index.search(query, {prefix:true, combineWith:'AND', boost:{name:5,owner:2}})
      .map(hit => byId.get(hit.id)!)
  }, [items, query, index])
  const allowed = new Set(scope)
  const visible = results.filter(p => allowed.has(p) && (!category || p.tags.includes(category)))

  return <>
    <header className="flex items-center justify-between">
      <a href="/"><img src="/neoland.svg" alt="NeoLand" width="128" height="27" /></a>
      <nav className="flex">
        {views.map((label,i) => <button key={label} aria-pressed={view===i}
          onClick={() => {setView(i); setCategory(''); setQuery(''); setLimit(30)}}>
          {label}
        </button>)}
      </nav>
    </header>
    <main>
      <div className="filters flex gap-3">
        <label className="flex items-center gap-3 flex-1 min-w-0">
          <Search size={18} />
          <input ref={input} type="search" aria-label={`Search ${noun}s`} placeholder={`Search ${noun}s…`} value={query}
            onChange={e => {setQuery(e.target.value);setLimit(30)}} />
          {!query && <kbd>/</kbd>}
        </label>
        {categories.length>1 && <label className="relative flex items-center">
          <select aria-label="Category" value={category} onChange={e => {setCategory(e.target.value);setLimit(30)}}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 pointer-events-none" />
        </label>}
      </div>
      <small className="count" role="status">
        {visible.length.toLocaleString('en-US')} {noun}{visible.length === 1 ? '' : 's'}
      </small>
      <ul>
        {visible.slice(0,limit).map(p => <li key={p.id}>
          <div className="min-w-0">
            <a className="inline-flex items-center gap-2" href={'/plugin/'+p.slug+'/'} onClick={() => {
              history.replaceState({...history.state, directory: {view,query,category,limit,y:window.scrollY}}, '')
            }}>
              <span><span className="owner">{p.owner}/</span>{p.name}</span>
            </a>
            <p>{p.description}</p>
          </div>
          <span className="tag">{p.tags.at(-1)}</span>
        </li>)}
      </ul>
      {!visible.length && <p className="py-12 text-center">No matching {noun}s.</p>}
      {visible.length>limit && <button className="more" onClick={() => setLimit(limit+30)}>Show more</button>}
    </main>
  </>
}
