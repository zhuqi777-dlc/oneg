import {menus, stamp, date} from './data.js'
import {db, esc, head, table, row, tile, btn, addBtn, badge, toggle, input, field, select, indexed, popup, save, toast, nameOf} from './ui.js'

const edit=(i,label='编辑')=>btn('edit:'+i,label,'','link')
const section=(title,body,buttons='')=>`<section class="card">${head(title,buttons)}${body}</section>`
const enabled = item => badge(item.live?'已启用':'已停用')
function settings(tab) {
  const p=db.preferences
  const prefs=section('运行设置',`<div class="setting"><div><b>自动刷新设备状态</b><p>每 30 秒更新当前在线设备的同步时间</p></div>${toggle('pref:refresh',p.refresh,'自动刷新设备状态')}</div>
    <div class="setting"><div><b>待办提醒</b><p>有未处理的游客求助或设备告警时显示红点</p></div>${toggle('pref:notify',p.notify,'待办提醒')}</div>
    <div class="setting"><b>默认播报音量</b><label class="inline"><input type="range" aria-label="默认播报音量" min="0" max="100" value="${p.volume}" name="volume"><output>${p.volume}%</output></label></div>`)
  const team=section('账号与权限',table(['账号','角色','状态'],db.accounts.map(a=>row([esc(a.title),esc(db.roles[a.role].title),enabled(a)]))),btn('go:accounts','管理账号','UserRound'))
  const logs=section('操作日志',table(['时间','操作人','操作内容'],db.logs.length?db.logs.map(l=>row([date(l.time)+' '+stamp(l.time),'超级管理员',`<span class="wrap">${esc(l.message)}</span>`])):[
    row([date()+' '+stamp(db.devices[0].sync),'超级管理员','查看设备运行状态'])
  ], 'log-list'),tab==='logs'?btn('go:settings','返回设置','ArrowLeft'):'')
  return tab==='logs'?logs:`<div class="two">${prefs}${team}</div>${logs}`
}

export function management(page,tab) {
  if(page==='settings')return settings(tab)
  if(page==='menus')return section('导航菜单',table(['菜单名称','上级菜单','路径','在侧栏显示','操作'],Object.keys(menus).map((key,i)=>row([
    tile(menus[key][1],nameOf(key)),i<8?'主导航':'系统管理','#'+key,toggle('hide:'+key,!db.hidden.includes(key),menus[key][0],['dashboard','menus'].includes(key)),edit(key,'重命名')
  ]))))
  if(page==='accounts')return section('平台账号',table(['成员名称','账号','所属角色','启用','操作'],db.accounts.map((a,i)=>row([
    tile('CircleUserRound',esc(a.title)),esc(a.account),esc(db.roles[a.role].title),toggle('enable:'+i,a.live,a.title,i===0),i?edit(i):'当前账号'
  ]))),addBtn('新增账号'))
  return section('角色与权限',table(['角色名称','账号数量','可见菜单','操作'],db.roles.map((r,i)=>row([
    tile('ShieldCheck',esc(r.title)),db.accounts.filter(a=>a.role===i).length,`<span class="wrap">${i?r.rights.map(nameOf).join('、'):'全部菜单'}</span>`,i?edit(i,'管理权限'):'全部权限'
  ]))),addBtn('新增角色'))
}

export function manage(page,act,arg,extra,render) {
  const i=Number(arg)
  const commit=msg=>{save(msg);render()}
  if(act==='pref'){
    db.preferences[arg]=!db.preferences[arg]
    return commit('运行设置已更新')
  }
  if(act==='hide'){
    if(db.hidden.includes(arg)) db.hidden=db.hidden.filter(k=>k!==arg)
    else db.hidden.push(arg)
    return commit('导航菜单已更新')
  }
  if(act==='enable'){
    const user=db.accounts[i]
    user.live=!user.live
    return commit(user.title+(user.live?' 已启用':' 已停用'))
  }
  if(page==='menus'){
    popup('重命名菜单',field('菜单名称',input('label',db.labels[arg]||menus[arg][0],'pattern=".{1,8}" title="最多 8 个字符"')),({label})=>{
      db.labels[arg]=label;commit('菜单名称已更新')
    })
    return
  }
  const creating=act==='new', existing=db[page][i]||{}
  const account=page==='accounts'
  const roleForm=`<div class="checks">${Object.keys(menus).map(key=>`<label><input type="checkbox" name="rights" value="${key}" ${(existing.rights||['dashboard']).includes(key)?'checked':''}>${nameOf(key)}</label>`).join('')}</div>`
  const accountForm=field('账号',input('account',existing.account,'pattern="[a-zA-Z0-9_\\-]{2,30}" title="使用 2 到 30 位字母、数字、短横线或下划线"'))+field('角色',select('role',indexed(db.roles),existing.role??1,'角色'))
  popup((creating?'新增':'编辑')+(account?'账号':'角色'),`<div class="form-grid">${field(account?'成员名称':'角色名称',input('title',existing.title),true)}${account?accountForm:roleForm}</div>`,(values,fd)=>{
    const items=db[page], key=account?'account':'title'
    if(items.some((item,n)=>n!==i && item[key]===values[key])) {toast('名称已存在');return false}
    let data
    if(account)data={...values,role:Number(values.role),live:existing.live??true}
    else {
      const rights=fd.getAll('rights')
      if(!rights.length){toast('请至少选择一个菜单');return false}
      data={title:values.title,rights}
    }
    if(creating)items.push(data)
    else items[i]=data
    commit((account?'账号':'角色')+'已保存 · '+data.title)
  })
}
