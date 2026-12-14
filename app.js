import {resetPager,move} from "./fleet.js"
import {menus, stamp, date} from './data.js'
import {db, device, online, activate, $, all, esc, icon, ibtn, btn, nameOf, popup, details, save, toast} from './ui.js'
import {dashboard, resetPreview, previewAction, pending, showStats, showEvent} from './dashboard.js'
import {operations, operate, onSelection, stopVoice} from './operations.js'
import {management, manage} from './management.js'

const isMobile=()=>matchMedia('(max-width: 760px)').matches
let page, tab, expanded=true
const parents=Object.keys(menus).slice(0,8)
const children=Object.keys(menus).slice(8)
const admin=['settings',...children]
const navEntry=key=>db.hidden.includes(key)?'':`<a href="#${key}" ${page===key?'aria-current="page"':''} title="${nameOf(key)}">${icon(menus[key][1],20)}<span>${nameOf(key)}</span></a>`
function sidebar() {
  $('#sidebar').innerHTML=`<a class="brand" href="#dashboard" aria-label="万机 智巡 oneg 首页">
      <img src="./assets/oneg-cn.webp" alt="ONE-G 万机智能"><img class="brand-icon" src="./assets/oneg.svg" alt=""></a>
    <nav>${parents.map(navEntry).join('')}
      <button class="group" aria-expanded="${expanded}" data-action="group" title="系统管理">${icon('Settings2',20)}<span>系统管理</span>${icon('ChevronDown',15)}</button>
      <div class="children" ${expanded?'':'hidden'}>${children.map(navEntry).join('')}</div>
    </nav>
    <div class="system-status"><i class="led on"></i><span>系统运行正常</span>${icon('Activity',17)}</div>`
}

function clock() {
  const now=new Date()
  if ($('#clock')) $('#clock').innerHTML=`<span>${date(now).replace('-','年').replace('-','月')}日</span> ${stamp(now)}`
}
function header() {
  const small=document.body.classList.contains('folded') !== matchMedia('(min-width:761px) and (max-width:1060px)').matches
  const unread=db.preferences.notify && pending().length
  $('#top').innerHTML=`<div class="top-left">${ibtn('collapse',isMobile()||small?'展开菜单':'收起菜单',isMobile()?'Menu':small?'PanelLeftOpen':'PanelLeftClose',20)}
    <div class="crumb"><strong>万机 智巡</strong>${icon("ChevronRight",16)}<h1>${nameOf(page)}</h1></div></div>
    <div class="top-right">
      <time id="clock"></time>
      <div class="finder">${icon('Search',17)}<input type="search" id="query" aria-label="搜索设备编号或名称" autocomplete="off" placeholder="搜索设备编号或名称"><div class="popover" id="matches" hidden></div></div>
      ${ibtn('mobileSearch','搜索设备','Search',19,'icon-btn mobile-search')}
      <div class="anchor">${ibtn('bell','消息中心','Bell',20,'icon-btn bell'+(unread?' unread':''))}<div class="popover" id="notices" hidden></div></div>
      <div class="anchor account"><button data-action="profile" aria-label="超级管理员" class="profile"><span class="avatar">${icon('UserRound',20)}</span><span>超级管理员</span>${icon('ChevronDown',15)}</button>
      <div id="account-menu" class="popover" hidden>${btn('personal','个人信息','CircleUserRound','option')}${btn('go:settings','系统设置','Settings','option')}${btn('go:settings/logs','操作日志','FileClock','option')}</div></div>
    </div>`
  clock()
}

function render() {
  sidebar()
  header()
  $('#main').innerHTML=page==='dashboard'?dashboard():admin.includes(page)?management(page,tab):operations(page,tab)
  document.title=(db.labels[page]||menus[page][0])+' · 万机 智巡 | oneg'
}

function route() {
  const [path,section='']=location.hash.slice(1).split('/')
  page=Object.hasOwn(menus,path)?path:'dashboard'
  tab=section
  if(children.includes(page)) expanded=true
  document.body.classList.remove('drawer')
  if(matchMedia('(max-width:1060px)').matches)document.body.classList.remove('folded')
  $('#modal').close()
  stopVoice()
  resetPreview()
  render()
  window.scrollTo(0,0)
}
const go=path=>{if(location.hash==='#'+path)route();else location.hash=path}
const hidePopups=()=>all('.popover').forEach(e=>e.hidden=true)
function search(input) {
  const q=input.value.trim().toLowerCase()
  const box=$('#matches')
  const found=db.devices.map((d,i)=>({...d,i})).filter(d=>[d.name,d.code,d.place].some(s=>s.toLowerCase().includes(q)))
  box.innerHTML=found.map(d=>`<button class="option" data-action="choose:${d.i}"><i class="led ${online(d)?'on':'off'}"></i><span>${esc(d.code)} · ${esc(d.place)}<small>${esc(d.name)}</small></span></button>`).join('')||'<div class="empty">未找到匹配的设备</div>'
  box.hidden=false
}
function choose(id) {
  activate(id)
  resetPager()
  resetPreview()
  document.body.classList.remove('searching')
  if (!['devices','dashboard','routes','voice'].includes(page)) go('devices')
  else {render();window.scrollTo(0,0)}
}

document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]')
  if(!event.target.closest('.finder,.anchor')) {
    hidePopups()
    document.body.classList.remove('searching')
  }
  if(event.target.closest('a')) {
    document.body.classList.remove('drawer')
    if(matchMedia('(max-width:1060px)').matches)document.body.classList.remove('folded')
  }
  if(event.target===$('#modal')){
    const rect=event.target.getBoundingClientRect()
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom)event.target.close()
  }
  if(!el||el.disabled)return
  const [act,arg,extra]=el.dataset.action.split(':')
  const id=Number(arg)
  switch(act){
    case 'group': expanded=!expanded;sidebar();break
    case 'collapse':
      if (isMobile()) document.body.classList.toggle('drawer')
      else {document.body.classList.toggle('folded');header()}
      break
    case 'go': go(arg); break
    case 'close': $('#modal').close(); break
    case 'mobileSearch':document.body.classList.add('searching');$('#query').focus();break
    case 'choose':choose(id);break
    case 'profile':
    case 'bell': {
      const box=$(act==='profile'?'#account-menu':'#notices')
      const show=box.hidden
      hidePopups()
      if(act==='bell')box.innerHTML=`<b class="pop-title">待办消息 · ${pending().length}</b>`+
        (pending().map(e=>btn('event:'+db.events.indexOf(e),`<span>${e.type} · ${esc(db.devices[e.id].place)}<small>${stamp(e.time)} · ${e.status}</small></span>`,'BellRing','option')).join('')||'<div class="empty">当前没有待办</div>')+
        btn('go:services/events','全部记录','FileText','option')
      box.hidden=!show
      break
    }
    case 'personal':hidePopups();popup('个人信息',details([['当前账号','admin'],['平台角色','超级管理员'],['权限范围','全部菜单'],['工作空间','万机 智巡 · oneg']]));break
    case 'stats':showStats();break
    case 'event':hidePopups();showEvent(id,render);break
    case 'screen':case 'slide':case 'expand':case 'home':previewAction(act,id);break
    case 'refresh':{
      if(online(device()))device().sync=Date.now()
      save(); render()
      all('[data-action=refresh] svg').forEach(e=>e.classList.add('rotating'))
      toast('已刷新 · '+stamp())
      break
    }
    default:
      if(admin.includes(page))manage(page,act,arg,extra,render)
      else operate(page,tab,act,arg,extra,render,go)
  }
})
document.addEventListener('focusin',e=>{
  if(e.target.id==='query'){ hidePopups();search(e.target) }
  else if(!e.target.closest('.finder,.anchor'))hidePopups()
})
document.addEventListener('input',e=>{
  if(e.target.id==='query')search(e.target)
  if(e.target.type==='range')e.target.nextElementSibling.textContent=e.target.value+'%'
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.name==='device') choose(+el.value)
  else onSelection(el,render)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    hidePopups()
    document.body.classList.remove('drawer','searching')
    if(e.target.id==='query')e.target.blur()
  }
  if(e.target.id==='query' && ['Enter','ArrowDown'].includes(e.key)){
    const first=$('#matches .option')
    if(first) e.key==='Enter'?first.click():first.focus()
  }
  if(e.target.closest('#matches') && ['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||$('#query')
    next?.focus()
  }
  if($('#modal').open && $('#control-pad') && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault(); if(!e.repeat)move(e.key.slice(5))
  }
})
window.addEventListener('hashchange',route)
for (const breakpoint of ['(max-width:760px)','(max-width:1060px)']) {
  matchMedia(breakpoint).addEventListener('change',()=>{
    document.body.classList.remove('drawer','searching','folded')
    header()
  })
}
setInterval(clock,1000)
setInterval(()=>{
  if(db.preferences.refresh && online(device()) && !document.hidden && !device().dirty){
    device().sync=Date.now()
    const time=$('.facts > div:last-child b')
    if(time)time.textContent=stamp()
  }
},30000)
if(db.preferences.refresh && online(device()))device().sync=Date.now()
route()
