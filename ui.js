import {initial, menus, stamp, date} from './data.js'

export const $ = query => document.querySelector(query)
export const all = query => [...document.querySelectorAll(query)]
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c])
export const icon = (name, size = 18) => `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`
export const btn = (action, label, symbol='', style='btn', attrs='') => `<button type="button" class="${style}" data-action="${action}" ${attrs}>${symbol?icon(symbol,16):''}${label}</button>`
export const ibtn = (action, label, symbol, size=19, style='icon-btn') => `<button type="button" class="${style}" data-action="${action}" aria-label="${label}" title="${label}">${icon(symbol,size)}</button>`
export const head = (name, controls='') => `<div class="card-head"><h2>${name}</h2><div class="actions">${controls}</div></div>`
export const table = (titles, rows, cls='') => `<div class="scroll"><table class="${cls}"><thead><tr>${titles.map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${titles.length}" class="empty">暂无记录</td></tr>`}</tbody></table></div>`
export const row = (cells, attrs='') => `<tr ${attrs}>${cells.map(v=>`<td>${v}</td>`).join('')}</tr>`
export const badge = (s, marked=true) => {
  const color = ['已同步','已完成','在线','已启用','已发布','已认领','已执行'].includes(s) ? 'good' :
    ['待处理','待认领','待同步'].includes(s) ? 'warm' : ['处理中','执行中'].includes(s) ? 'info' : s==='离线' ? 'bad' : 'muted'
  return `<span class="badge ${color}">${marked?'<i></i>':''}${s}</span>`
}
export const tile = (symbol, name, color='purple') => `<span class="tile"><span class="tile-icon ${color}">${icon(symbol,16)}</span>${name}</span>`
export function options(items, value) {
  return items.map((item,i)=>{
    const [key,label]=Array.isArray(item)?item:[item,item]
    return `<option value="${esc(key)}" ${String(key)===String(value)?'selected':''}>${esc(label)}</option>`
  }).join('')
}
export const select = (name, items, value, label, attrs='') => `<span class="select"><select name="${name}" aria-label="${label}" ${attrs}>${options(items,value)}</select>${icon('ChevronDown',15)}</span>`
export const field = (label, control, wide=false) => `<label class="field ${wide?'wide':''}"><span>${label}</span>${control}</label>`
export const input = (name,value='',attrs='') => `<input name="${name}" value="${esc(value)}" required maxlength="36" ${attrs}>`
export const area = (name,value='',rows=3) => `<textarea rows="${rows}" name="${name}" required maxlength="300">${esc(value)}</textarea>`
export const toggle = (action,checked,label,disabled=false) => `<button type="button" role="switch" aria-label="${esc(label)}" aria-checked="${!!checked}" class="switch" data-action="${action}" ${disabled?'disabled':''}></button>`

const storageKey='oneg:console:1'
function load() {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey))
    if(saved) return saved
  } catch { /* Storage may be restricted by browser settings. */ }
  return initial()
}
export const db = load()
export const device = () => db.devices[db.current]
export const nameOf = page => esc(db.labels[page] || menus[page][0])
export const online = d => !!d.battery
export const deviceSelect = () => select('device',db.devices.map((d,i)=>[i,d.code+' · '+d.place]),db.current,'当前设备')
export const refreshBtn = () => btn('refresh','刷新','RefreshCw','btn soft')
export const addBtn = label => btn('new',label,'Plus','btn primary')
export const activate = id => {
  db.current=id
  if (online(device()) && db.preferences.refresh) device().sync=Date.now()
  save()
}
export const recordTime = time => (date(time)===date()?'':date(time).slice(5)+' ')+stamp(time)
let timer
export function toast(message) {
  const el=$('#toast')
  const parent=$("#modal").open ? $("#modal") : document.body
  if (el.parentElement!==parent)parent.append(el)
  el.textContent=message
  el.classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>el.classList.remove('visible'),2400)
}
export function save(message='') {
  if (message) {
    db.logs.unshift({time:Date.now(),message})
    db.logs.splice(100)
    toast(message)
  }
  try { localStorage.setItem(storageKey, JSON.stringify(db)) }
  catch {toast('浏览器存储不可用，当前改动仅在本次访问中有效')}
}

export function popup(title,body,submit=null,submitText='保存',style='') {
  const dlg=$('#modal')
  if (dlg.contains($("#toast")))document.body.append($("#toast"))
  dlg.className=style
  dlg.innerHTML=`<form><div class="modal-head"><h2 id="modalTitle">${title}</h2>${ibtn('close','关闭','X')}</div>
    <div class="modal-body">${body}</div>${submit?`<div class="modal-actions">${btn('close','取消')}<button class="btn primary">${submitText}</button></div>`:''}</form>`
  dlg.querySelector('form').onsubmit=event=>{
    event.preventDefault()
    if(!submit) return
    const form=event.currentTarget
    for (const el of form.querySelectorAll('input[required],textarea[required]')) {
      if (!el.value.trim()) { el.focus(); toast('请填写有效内容'); return }
    }
    const fd=new FormData(form)
    const values=Object.fromEntries([...fd].map(([k,v])=>[k,typeof v==='string'?v.trim():v]))
    if(submit(values,fd)!==false) {
      if (dlg.contains($('#toast')))document.body.append($('#toast'))
      dlg.close()
    }
  }
  if(!dlg.open) dlg.showModal()
  $('.modal-body').scrollTop=0
}
export const details = pairs=>`<dl>${pairs.map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`
export const indexed = items => items.map((item,index)=>[index,item.title])
export const numbered = n => String(n).padStart(2,'0')
