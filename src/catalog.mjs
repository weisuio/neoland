import {unified} from 'unified'
import markdown from 'remark-parse'
import {toString} from 'mdast-util-to-string'

export function parse(source){
  const records = new Map()
  let category='', section=''
  function visit(node){
    if(node.type==='heading'){
      section = toString(node).trim()
      if(node.depth===2) category=section
    }
    if(node.type==='listItem' && category && !['Contents','External Resource','Wishlist'].includes(category)){
      const line=node.children[0]
      const link=line.children?.[0]
      if(link?.type==='link' && /^https:\/\/github\.com\/[^/]+\/[^/]+/i.test(link.url)){
        const [owner,repo]=new URL(link.url).pathname.split('/').slice(1)
        const label=toString(link)
        const name=label.includes('#')?label.split('#').pop():repo
        const id=owner+'/'+repo+(label.includes('#')?'#'+name:'')
        const description=toString(line).slice(label.length).replace(/^\s*[-–—:]\s*/,'')
        const item=records.get(id)??{id,owner,repo,name,url:link.url,description,tags:[]}
        item.tags=[...new Set([...item.tags,category,section])]
        records.set(id,item)
      }
    }
    node.children?.forEach(visit)
  }
  visit(unified().use(markdown).parse(source))
  if(records.size<500) throw Error('Unexpected catalog size. Check the upstream format.')
  return [...records.values()].map(item => {
    const slug = item.id.replace('#','/')
    if (slug.split('/').some(part => !/^[a-z0-9_.-]+$/i.test(part) || part==='.' || part==='..')) {
      throw Error('Invalid plugin path: '+slug)
    }
    return {...item,slug}
  })
}
