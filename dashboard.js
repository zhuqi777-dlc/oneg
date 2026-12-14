import {db, device, online, deviceSelect, refreshBtn, esc, icon, btn, ibtn, head, table, row, tile, badge, recordTime, popup, details, save, $, all} from './ui.js'
import {stamp, date} from './data.js'

const shortcuts = [['Map','导览线路'],['Landmark','景点介绍'],['HandHeart','便民服务'],['Headset','游客求助']]
let frame = 0
let subpage = -1
export function resetPreview() {
  frame=device().cover
  subpage=-1
}
export const activeStories = () => db.stories.map((s,i)=>s.live?i:-1).filter(i=>i>=0)
function currentStory() {
  const ids=activeStories()
  if (!ids.includes(frame)) frame=ids[0]
  return db.stories[frame]
}

function screenPage() {
  const d=device(), route=db.routes[d.route], story=currentStory()
  switch(subpage) {
    case 0: return `<b>${esc(route.title)}</b><p>${route.km} 公里 · 约 ${route.min} 分钟</p><p>${esc(route.stops)}</p>`
    case 1: return `<b>${esc(story.title)}</b><p>${esc(story.desc)}</p>`
    case 2: return db.help.filter(h=>h.live).map(h=>`<strong>${esc(h.title)}</strong><p>${esc(h.desc)}</p>`).join('')||'暂无开放服务'
    case 3: return `${icon('Headset',30)}<b>游客服务中心</b><p>当前位置 · ${esc(d.place)}</p><p>如需帮助，请前往附近的游客服务台，或联系现场工作人员。</p>`
  }
}
export function screen() {
  const d=device(), story=currentStory()
  return `<div class="terminal">
    <div class="poster" style="background-image:url(./assets/lake-${story.art}.webp)">
      <div class="screen-bar"><img src="./assets/oneg-en.webp" alt="ONE-G Robotics">${icon('Sun',16)} 24°C<span class="signals">${icon(online(d)?'Wifi':'Unplug',14)}${icon('BatteryFull',19)}</span></div>
      <button class="caption" data-action="screen:1"><span>西湖智慧导览</span><b>${esc(story.title)}</b><small>${esc(story.desc)}</small></button>
      <div class="dots">${activeStories().map((i,n)=>`<button data-action="slide:${i}" aria-label="第 ${n+1} 页 · ${esc(db.stories[i].title)}" aria-pressed="${frame===i}"></button>`).join('')}</div>
    </div>
    <div class="shortcuts">${shortcuts.map(([img,text],i)=>btn('screen:'+i,text,img,'shortcut')).join('')}</div>
    ${subpage<0?'':`<div class="subscreen"><button data-action="home">${icon('ChevronLeft')}${shortcuts[subpage][1]}</button><div>${screenPage()}</div></div>`}
  </div>`
}
export function previewAction(act,id) {
  if (act==='expand') {
    popup('机器人端预览',`<div class="preview-slot">${screen()}</div>`,null,'','enlarged')
    return
  }
  if (act==='slide') frame=id
  subpage=act==='screen'?id:-1
  all('.preview-slot').forEach(e=>e.innerHTML=screen())
  const content=$('#shown-title')
  if(content) content.textContent=currentStory().title
}
export const pending = () => db.events.filter(x=>x.status!=='已完成')
export function eventTable(list,compact=false) {
  return table(['时间','设备编号','所在位置','事件类型','处理状态','操作'],list.map(e=>{
    const d=db.devices[e.id]
    return row([
      recordTime(e.time),esc(d.code),esc(d.place),
      tile(e.type==='游客求助'?'Headset':e.type==='设备离线'?'Unplug':'BatteryLow',e.type,e.type==='游客求助'?'purple':e.type==='设备离线'?'coral':'orange'),
      badge(e.status),btn('event:'+db.events.indexOf(e),'详情','','link')
    ])
  }),compact?'events compact':'events')
}

export function showEvent(id,render) {
  const e=db.events[id], d=db.devices[e.id]
  const info=details([['发生时间',date(e.time)+' '+stamp(e.time)],['设备编号',esc(d.code)],['所在位置',esc(d.place)],['处理状态',badge(e.status)],['事件描述',esc(e.note)],...(e.reply?[['处理记录',esc(e.reply)]]:[])])
  const done=e.status==='已完成'
  popup(e.type+'详情',info+(done?'':`<label class="field"><span>处理意见</span><textarea name="reply" maxlength="200" placeholder="填写处理情况（选填）"></textarea></label>`),
    done?null:({reply})=>{
      e.status=e.status==='待处理'?'处理中':'已完成'
      if(reply)e.reply=[e.reply,reply].filter(Boolean).join(' · ')
      save(d.code+' · '+e.type+' · '+e.status)
      render()
    },e.status==='待处理'?'接手处理':'标记完成')
}
export function showStats() {
  const groups=[['线路咨询',486],['景点讲解',352],['便民服务',293],['其他互动',155]]
  popup('今日交互明细',`<div class="stat-total">1,286 <small>次</small></div>${groups.map(([name,count])=>`<div class="bar-row"><span>${name}</span><progress max="486" value="${count}"></progress><b>${count}</b></div>`).join('')}`)
}
export function dashboard() {
  const d=device(), ok=online(d)
  const stats=[
    ['设备在线',db.devices.filter(online).length+`<small> / ${db.devices.length}</small>`,'go:devices'],
    ['今日交互','1,286','stats'],
    ['求助次数',db.events.filter(e=>e.type==='游客求助' && date(e.time)===date()).length,'go:services/help'],
    ['待处理失物',db.lost.filter(e=>e.status==='待认领').length,'go:services/lost']
  ]
  const live=db.help.filter(h=>h.live)
  const items=[
    ['Image','首页宣传',currentStory().title,'内容管理','content','purple'],
    ['Route','导览线路',db.routes[d.route].title,'线路管理','routes','blue'],
    ['HandHeart','便民服务',live.length ? live[0].title+(live.length>1?' 等 '+live.length+' 项':''):'未启用','服务管理','services/info','teal'],
    ['Volume2','语音播报',db.voices[d.voice].title,'智声播控','voice','orange']
  ]
  const synced = ok && !d.dirty
  return `<div class="metrics">${stats.map(([label,value,act],i)=>`<button class="card metric" data-action="${act}"><span>${label}</span><strong>${value}</strong><img src="./assets/stat-${i}.webp" alt=""></button>`).join('')}</div>
  <div class="overview">
    <section class="card current">
      ${head('当前设备的显示内容',deviceSelect()+refreshBtn())}
      <div class="facts">
        <div><span>设备状态</span><b><i class="led ${ok?'on':'off'}"></i>${ok?'在线':'离线'}<em>·</em>${d.mode}</b></div>
        <div><span>当前位置</span><b>${esc(d.place)}</b></div>
        <div><span>最近同步</span><b>${recordTime(d.sync)}</b></div>
      </div>
      ${table(['展示位置','当前内容','来源模块','同步状态'],items.map(([symbol,title,text,source,link,color],i)=>row([
        tile(symbol,title,color),`<span ${i===0?'id="shown-title"':''} class="ellipsis">${esc(text)}</span>`,
        `<a href="#${link}">${source}</a>`,badge(synced?'已同步':'待同步')
      ])),'displays')}
    </section>
    <section class="card preview">
      ${head('机器人端预览',btn('expand','放大','Maximize2','btn compact-btn'))}
      <div class="preview-slot">${screen()}</div>
    </section>
  </div>
  <section class="card recent">${head('最近求助与设备告警',`<a class="more" href="#services/events">查看全部${icon('ChevronRight',16)}</a>`)}
    ${eventTable(db.events.slice(0,6),true)}
  </section>`
}
