import {db, device, online, $, all, esc, icon, btn, head, table, row, tile, badge, toggle, field, select, input, area, indexed, popup, save, toast, deviceSelect, refreshBtn, addBtn, numbered} from './ui.js'
import {eventTable, activeStories} from './dashboard.js'
import {devices, linkage, fleetAction, fleetChange} from './fleet.js'
import {voices, voiceAction, stopVoice} from './voice.js'
export {stopVoice}

const edit=(n)=>btn('edit:'+n,'编辑','','link')
const syncBtn=()=>btn('sync','同步到设备','RefreshCw')
const tabs=(page,tab,list)=>`<div class="tabs">${list.map(([key,label],i)=>`<a href="#${page}/${key}" ${tab===key||(!tab&&!i)?'aria-current="page"':''}>${label}</a>`).join('')}</div>`
const covers=['雷峰夕照','苏堤春晓','曲院风荷','三潭印月']
const actionButtons=(id)=>edit(id)+btn('delete:'+id,'删除','','link danger')
let eventFilter=''
function content(){
  return `<section class="card">${head('首页宣传',syncBtn()+addBtn('新增内容'))}
    <div class="stories">${db.stories.map((s,i)=>`<article>
      <button class="cover" data-action="story:${i}"><img src="./assets/lake-${s.art}.webp" alt="${esc(s.title)}">${icon('Maximize2')}</button>
      <div class="split"><h3>${esc(s.title)}</h3>${toggle('live:'+i,s.live,s.title)}</div><p>${esc(s.desc)}</p>
      <div class="split">${badge(s.live?'已发布':'草稿')}<div>${actionButtons(i)}</div></div>
    </article>`).join('')}</div></section>
    <section class="card">${head('设备首页配置',deviceSelect())}
      <div class="split"><div class="inline">${tile('GalleryHorizontalEnd','首屏内容')}${select('featured',activeStories().map(i=>[i,db.stories[i].title]),device().cover,'首屏内容')}</div>
      ${btn('go:dashboard','查看机器人端预览','Eye','btn primary')}</div>
    </section>`
}
function routes(){
  const d=device(), r=db.routes[d.route]
  return `<section class="card">${head('设备地图与线路',deviceSelect()+btn('syncMap','同步地图','RefreshCw'))}
    <div class="route-plan">
      <div class="route-poster"><img src="./assets/lake-${d.cover==null?0:db.stories[d.cover].art}.webp" alt=""><div><small>西湖景区 · ${esc(d.place)}</small><h2>${esc(r.title)}</h2></div></div>
      <div class="route-info"><div class="split"><h3>${esc(r.title)}</h3>${badge(online(d)?'已同步':'待同步')}</div>
      <div class="route-meta">${tile('Route',r.type+'线路')}${tile('Footprints',r.km+' 公里')}${tile('Clock3',r.min+' 分钟')}</div>
      <div class="stops">${r.stops.split('、').map((v,i)=>`<span><b>${numbered(i+1)}</b>${esc(v)}</span>`).join('')}</div></div>
    </div></section>
    <section class="card">${head('线路管理',addBtn('新增线路'))}
      ${table(['线路名称','类型','途经点','距离','预计时长','操作'],db.routes.map((r,i)=>row([
        tile('Route',esc(r.title)),r.type+'线路',r.stops.split('、').length+' 站',r.km+' 公里',r.min+' 分钟',
        edit(i)+(i===d.route?btn('noop','使用中','','link','disabled'):btn('assign:'+i,'应用','','link'))
      ])))}</section>`
}
function services(tab){
  const list=[['lost','失物招领'],['info','便民服务'],['help','游客求助'],['events','求助与告警']]
  let body
  if(tab==='info'){
    body=head('便民服务',syncBtn()+addBtn('新增服务'))+table(['服务名称','服务说明','启用','操作'],db.help.map((h,i)=>row([
      tile(h.icon,esc(h.title)),`<span class="wrap">${esc(h.desc)}</span>`,toggle('live:'+i,h.live,h.title),actionButtons(i)
    ])))
  }else if(tab==='events'||tab==='help'){
    const items=db.events.filter(e=>(tab!=='help'||e.type==='游客求助')&&(!eventFilter||e.status===eventFilter))
    body=head(tab==='events'?'求助与设备告警':'游客求助记录',select('eventFilter',[['','全部状态'],'待处理','处理中','已完成'],eventFilter,'处理状态')+refreshBtn())+eventTable(items)
  }else{
    body=head('失物招领管理',syncBtn()+addBtn('新增物品'))+table(['物品名称','拾取地点','招领地址','状态','操作'],db.lost.map((v,i)=>row([
      tile(v.icon,esc(v.title)),esc(v.place),esc(v.at),badge(v.status),edit(i)+btn('claim:'+i,v.status==='待认领'?'确认认领':'撤销认领','','link')
    ])))
  }
  return tabs('services',tab,list)+`<section class="card">${body}</section>`
}
export function operations(page,tab){
  switch(page){
    case 'devices':return devices()
    case 'linkage':return linkage()
    case 'content':return content()
    case 'routes':return routes()
    case 'voice':return tabs(page,tab,[['resources','媒体资源库'],['strategies','媒体播放策略'],['reminders','文明提醒']])+voices(tab)
    case 'services':return services(tab)
  }
}
export function onSelection(el,render){
  switch(el.name){
    case 'volume':db.preferences.volume=+el.value;save('默认音量已更新');break
    case 'eventFilter':eventFilter=el.value;render();break
    case 'featured':
      device().cover=+el.value
      if(online(device()))device().sync=Date.now()
      save('已更新 '+device().code+' 首屏内容');render();break
    case 'link':case 'deviceFilter':fleetChange(el,render);break
  }
}

function configure(key,id,render){
  const item=db[key][id]||{}, isNew=id==null
  const noun={stories:'宣传内容',routes:'线路',help:'服务',lost:'物品'}[key]
  let fields=field(noun+'名称',input('title',item.title),true)
  if(key==='stories'){
    fields+=field('导览文案',area('desc',item.desc),true)+
      field('封面',select('art',covers.map((v,i)=>[i,v]),item.art||0,'封面'))+
      field('状态',select('publishing',['已发布','草稿'],item.live===false?'草稿':'已发布','状态'))
  }
  if(key==='routes'){
    fields+=field('线路类型',select('type',['导览','巡检'],item.type,'线路类型'),true)+
      field('距离（公里）',input('km',item.km,'type="number" min="0.1" max="500" step="0.1"'))+
      field('时长（分钟）',input('min',item.min,'type="number" min="1" max="1440"'))+
      field('途经点（用顿号分隔）',area('stops',item.stops),true)
  }
  if(key==='help')fields+=field('服务说明',area('desc',item.desc),true)
  if(key==='lost')fields+=field('拾取地点',input('place',item.place))+field('招领地址',input('at',item.at))+
    field('物品分类',select('icon',[['Package','其他物品'],['Umbrella','雨伞'],['Headphones','耳机'],['Luggage','箱包'],['GlassWater','水杯'],['KeyRound','钥匙'],['Smartphone','手机']],item.icon,'物品分类'))+
    field('状态',select('status',['待认领','已认领'],item.status,'状态'))
  popup((isNew?'新增':'编辑')+noun,`<div class="form-grid">${fields}</div>`,v=>{
    if(key==='routes'){
      const stops=v.stops.split(/[、,，\n]/).map(s=>s.trim()).filter(Boolean)
      if(stops.length<2){toast('请填写至少两个途经点');return false}
      v.stops=stops.join('、')
    }
    if(key==='stories'){
      v.art=+v.art
      v.live=v.publishing==='已发布'
      if(!v.live && !isNew && cannotRemove(id))return false
    }
    if(key==='help'&&isNew) Object.assign(v,{icon:'HandHeart',live:true})
    if(isNew) db[key].push(v)
    else Object.assign(item,v)
    fixCovers()
    save(noun+'已保存 · '+v.title);render()
  })
}
function cannotRemove(n){
  if(db.stories[n].live && activeStories().length===1){toast('请至少保留一条已发布内容');return true}
  return false
}
function fixCovers(){
  const live=activeStories()
  for (const d of db.devices)if(!live.includes(d.cover))d.cover=live[0]
}
function syncGroup(render) {
  const devices=db.devices.map((d,i)=>`<label><input type="checkbox" name="ids" value="${i}" ${online(d)?'checked':'disabled'}>${esc(d.code)} · ${esc(d.place)}</label>`).join('')
  popup('同步到设备',`<div class="checks">${devices}</div>`,(_,fd)=>{
    const ids=fd.getAll('ids')
    if(!ids.length) {toast('请至少选择一台在线设备');return false}
    ids.forEach(id=>{db.devices[id].sync=Date.now()})
    save('内容已同步至 '+ids.length+' 台设备');render()
  },'开始同步')
}

export function operate(page,tab,act,arg,extra,render,go){
  if(['devices','linkage'].includes(page))return fleetAction(act,arg,render)
  if(page==='voice')return voiceAction(act,arg,render)
  const key=page==='content'?'stories':page==='routes'?'routes':tab==='info'?'help':'lost'
  const i=Number(arg),item=db[key][i]
  switch(act){
    case 'new':return configure(key,null,render)
    case 'edit':return configure(key,i,render)
    case 'sync':return syncGroup(render)
    case 'syncMap':
      if(!online(device()))return toast('设备离线，暂时无法同步地图')
      device().sync=Date.now()
      save(device().code+' · 西湖景区地图已同步');break
    case 'assign':
      device().route=i
      if(online(device()))device().sync=Date.now()
      save('已应用线路 · '+item.title);break
    case 'story':return popup(esc(item.title),`<img class="story-image" src="./assets/lake-${item.art}.webp" alt=""><p class="story-desc">${esc(item.desc)}</p>`)
    case 'live':
      if(key==='stories' && cannotRemove(i))return
      item.live=!item.live
      fixCovers()
      save(item.title+(item.live?' 已启用':' 已停用'));break
    case 'delete':
      if(key==='stories' && cannotRemove(i))return
      return popup('删除确认',`确认删除「${esc(item.title)}」？`,()=>{
        db[key].splice(i,1)
        if(key==='stories'){
          for(const d of db.devices){
            if(d.cover===i)d.cover=activeStories()[0]
            else if(d.cover>i)d.cover--
          }
        }
        save('已删除 · '+item.title);render()
      },'确认删除')
    case 'claim':{
      const claim=item.status==='待认领'
      return popup(claim?'确认认领':'撤销认领',`将「${esc(item.title)}」标记为${claim?'已认领':'待认领'}？`,()=>{
        item.status=claim?'已认领':'待认领';save(item.title+' · '+item.status);render()
      },'确认')
    }
  }
  render()
}
