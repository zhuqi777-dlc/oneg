import {db, device, online, activate, $, esc, icon, btn, ibtn, head, table, row, badge, field, select, input, indexed, popup, save, toast, deviceSelect, refreshBtn, addBtn, recordTime} from './ui.js'
import {modes, actions, stamp} from './data.js'
import {activeStories} from './dashboard.js'

let filter='', pageNumber=0, chosenAction=0
const perPage=6
const state=d=>badge(online(d)?'在线':'离线')
const power=d=>online(d)?`<span class="inline">${icon(d.mode==='回充'?'BatteryCharging':d.battery>70?'BatteryFull':'BatteryMedium',20)} ${d.battery}%</span>`:'—'
const presetButton=(action,i,disabled='')=>btn(action,actions[i],['Hand','HandHeart','MoveLeft','MoveRight','HandHeart','Undo2'][i],'btn',disabled)

export function devices(){
  const d=device(), disabled=online(d)?'':'disabled'
  const filtered=db.devices.filter(v=>!filter||(filter==='在线')===online(v))
  pageNumber=Math.min(pageNumber,Math.max(0,Math.ceil(filtered.length/perPage)-1))
  const start=perPage*pageNumber
  const rows=filtered.slice(start,start+perPage).map(v=>{
    const i=db.devices.indexOf(v)
    return row([btn('selectDevice:'+i,esc(v.code),'','link'),esc(v.name),esc(v.place),power(v),v.mode,state(v),
      badge(online(v)&&!v.dirty?'已同步':'待同步'),btn('editDevice:'+i,'编辑','','link')
    ],`class="${v===d?'selected':''}" data-action="selectDevice:${i}"`)
  })
  const pages=Array.from({length:Math.ceil(filtered.length/perPage)},(_,n)=>btn('page:'+n,n+1,'',n===pageNumber?'btn primary':'btn'))
  const playing=d.mode==='巡检'
  return `<section class="card">${head('机器人设备列表',select('deviceFilter',[['','全部状态'],'在线','离线'],filter,'设备状态')+refreshBtn()+addBtn('新增设备'))}
    ${table(['设备编号','设备名称','当前位置','电量','模式','状态','配置同步','操作'],rows,'device-table')}
    <div class="pages"><span>共 ${filtered.length} 台</span>${pages.join('')}</div>
  </section>
  <div class="two"><section class="card">${head('远程控制',deviceSelect())}
    <div class="mode-grid">${modes.map((m,i)=>btn('mode:'+i,m,['MessagesSquare','Route','HeadphoneOff','BatteryCharging'][i],m===d.mode?'btn primary':'btn',disabled)).join('')}</div>
    <div class="actions">${btn(playing?'mode:2':'mode:1',playing?'暂停巡检':'开始巡检',playing?'Pause':'Play','btn primary',disabled)}${btn('direct','直接控制','Gamepad2','btn',disabled)}</div>
    <div class="feedback">${online(d)?esc(d.feedback||d.code+' · '+d.mode+'模式'):'设备离线，远程操作不可用'}</div>
  </section>
  <section class="card">${head('机械臂控制',toggleArm(d))}
    <div class="mode-grid presets">${actions.map((name,i)=>presetButton('arm:'+i,i,d.enabled?disabled:'disabled')).join('')}</div>
    <div class="feedback">${esc(d.code)} · ${!online(d)?'设备离线':!d.enabled?'电机已关闭':esc(d.motion||'等待动作指令')}</div>
  </section></div>`
}
const toggleArm=d=>btn('armPower',d.enabled?'关闭电机':'启用电机','Zap','btn',online(d)?'':'disabled')

export function linkage() {
  const chosen=db.selected
  return `<div class="fleet-layout"><section class="card">
    ${head('选择设备',refreshBtn())}
    ${table(['','设备编号','展示位置','状态','电量'],db.devices.map((d,i)=>row([
      `<input type="checkbox" aria-label="选择 ${esc(d.code)}" name="link" value="${i}" ${chosen.includes(i)?'checked':''} ${!online(d)||!d.enabled?'disabled':''}>`,esc(d.code),esc(d.place),!d.enabled?badge('已关闭'):state(d),power(d)
    ])))}
  </section><section class="card">
    ${head('联动动作',`<span class="hint">已选 ${chosen.length} / 5 台</span>`)}
    <div class="chips">${chosen.map(i=>btn('unselect:'+i,esc(db.devices[i].code),'X','btn')).join('')||'<span class="hint">请勾选在线且已启用电机的设备</span>'}</div>
    <div class="mode-grid link-actions">${actions.map((a,i)=>btn('pickMotion:'+i,a,chosenAction===i?'Check':'Hand',chosenAction===i?'btn primary':'btn')).join('')}</div>
    ${btn('execute','执行联动','Play','btn primary full',chosen.length?'':'disabled')}
    <div class="feedback">${db.lastGroup?esc(db.lastGroup):'就绪 · 选择动作后同时执行'}</div></section></div>
    <section class="card">${head('联动记录') }${table(['执行时间','动作名称','参与设备','状态'],(db.groups||[]).map(g=>row([recordTime(g.time),g.title,`<span class="wrap">${esc(g.codes)}</span>`,badge('已执行')])) )}</section>`
}

function editDevice(id,render) {
  const isNew=id==null
  const d=db.devices[id] || {code:'OG-XH-'+String(db.devices.length+1).padStart(3,'0'),mode:modes[0],route:0,cover:activeStories()[0],voice:0,battery:100,sync:Date.now(),enabled:true}
  const items=field('设备编号',input('code',d.code,'pattern="[A-Za-z0-9_\\-]{2,24}" title="2 至 24 位字母、数字、短横线或下划线"'))+
    field('设备名称',input('name',d.name))+field('当前位置',input('place',d.place))+field('运行模式',select('mode',modes,d.mode,'运行模式'))+
    field('首页宣传',select('cover',activeStories().map(i=>[i,db.stories[i].title]),d.cover,'首页宣传'))+
    field('设备线路',select('route',indexed(db.routes),d.route,'设备线路'))
  popup(isNew?'新增设备':'编辑设备',`<div class="form-grid">${items}</div>`,v=>{
    if(db.devices.some(x=>x!==d && x.code.toLowerCase()===v.code.toLowerCase())){toast('设备编号已存在');return false}
    Object.assign(d,v,{cover:+v.cover,route:+v.route,feedback:''})
    if(isNew)db.devices.push(d)
    filter=''
    activate(db.devices.indexOf(d))
    pageNumber=Math.floor(db.current/perPage)
    save('已保存设备 · '+d.code);render()
  })
}

let x=50,y=50
const directions={Up:[0,-5,'前进'],Down:[0,5,'后退'],Left:[-5,0,'左移'],Right:[5,0,'右移'],Stop:[0,0,'停止']}
export function move(direction){
  const [dx,dy,desc]=directions[direction]
  x=Math.min(94,Math.max(6,x+dx))
  y=Math.min(90,Math.max(10,y+dy))
  $('#pointer').style.left=x+'%'
  $('#pointer').style.top=y+'%'
  $('#position').textContent=desc+' · X '+(x-50)/5+'　Y '+(50-y)/5
  device().feedback='手动控制 · '+desc+' · '+stamp()
  db.logs.unshift({time:Date.now(),message:device().code+' · '+device().feedback})
  db.logs.splice(100)
  save()
}
function direct(){
  x=y=50
  popup('直接控制 · '+esc(device().code),`<div class="plot"><span>${icon('MapPin')} ${esc(device().place)}</span><div id="pointer">${icon('Navigation',23)}</div><span id="position">就绪 · X 0　Y 0</span></div>
    <div id="control-pad">${Object.entries(directions).map(([dir,[,,name]])=>ibtn('move:'+dir,name,dir==='Stop'?'CircleStop':'Arrow'+dir,22,'btn dir-'+dir)).join('')}</div>
    <p class="hint center">使用方向键或屏幕按钮调整位置</p>`)
}
export function resetPager(){
  filter=''
  pageNumber=Math.floor(db.current/perPage)
}
export function fleetChange(el,render) {
  if(el.name==='deviceFilter'){filter=el.value;pageNumber=0;render()}
  if(el.name==='link'){
    if(el.checked&&db.selected.length>=5){el.checked=false;toast('最多可选择 5 台设备');return}
    db.selected=el.checked?[...db.selected,+el.value]:db.selected.filter(i=>i!==+el.value)
    save();render()
  }
}

export function fleetAction(act,arg,render) {
  const n=Number(arg), d=device()
  switch(act){
    case 'page':pageNumber=n;break
    case 'selectDevice':activate(n);break
    case 'new':return editDevice(null,render)
    case 'editDevice':return editDevice(n,render)
    case 'mode':
      d.mode=modes[n]
      d.feedback=stamp()+' · '+d.code+' 已切换至'+d.mode+'模式'
      save(d.feedback);break
    case 'armPower':
      d.enabled=!d.enabled;d.motion=''
      if(!d.enabled)db.selected=db.selected.filter(i=>i!==db.current)
      save(d.code+(d.enabled?' · 电机已启用':' · 电机已关闭'));break
    case 'arm':d.motion=stamp()+' · 已执行'+actions[n];save(d.code+' · '+d.motion);break
    case 'direct':return direct()
    case 'move':return move(arg)
    case 'unselect':db.selected=db.selected.filter(i=>i!==n);save();break
    case 'pickMotion':chosenAction=n;break
    case 'execute': {
      const title=actions[chosenAction]
      const codes=db.selected.map(i=>db.devices[i].code).join('、')
      for(const i of db.selected)db.devices[i].motion=stamp()+' · 已执行'+title
      db.lastGroup=stamp()+' · '+db.selected.length+' 台设备已执行「'+title+'」'
      db.groups??=[]
      db.groups.unshift({time:Date.now(),title,codes})
      db.groups.splice(30)
      save(db.lastGroup);break
    }
  }
  render()
}
