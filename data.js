export const menus = {
  dashboard: ['数据总览', 'LayoutDashboard', '设备运行状态与机器人端内容同步概览'],
  devices: ['设备管理', 'Bot', '设备状态、运行模式与远程控制'],
  linkage: ['机械臂联动', 'SlidersHorizontal', '多台机器人动作编组与执行记录'],
  voice: ['智声播控', 'Headphones', '媒体资源、播放策略与文明提醒'],
  content: ['内容管理', 'Files', '首页宣传、景点介绍与轮播顺序'],
  routes: ['线路管理', 'Route', '导览与巡检线路配置'],
  services: ['服务管理', 'BookUser', '失物招领、便民服务与游客求助'],
  settings: ['系统设置', 'Settings', '运行偏好与操作日志'],
  accounts: ['账号管理', 'UserRound', '管理平台成员与账号状态'],
  roles: ['角色管理', 'ShieldCheck', '配置角色的菜单访问权限'],
  menus: ['菜单管理', 'ListTree', '设置导航名称与可见性']
}
export const modes = ['互动', '巡检', '静默', '回充']
export const actions = ['挥手欢迎', '双臂比心', '向左指引', '向右指引', '鞠躬致谢', '恢复站姿']
export const stamp = (time = Date.now()) => new Date(time).toLocaleTimeString('zh-CN', {
  hour12: false, timeZone: 'Asia/Shanghai'
})
export const date = (time = Date.now()) => new Date(time).toLocaleDateString('sv-SE', {timeZone:'Asia/Shanghai'})

export function initial() {
  const now = Date.now()
  const ago = minutes => now - 60000 * minutes
  const devices = [
    ['游客中心', 96, 0, 0], ['苏堤南口', 82, 1, 1], ['曲院风荷', 76, 0, 2],
    ['湖滨公园', 69, 1, 3], ['断桥入口', 89, 0, 1], ['雷峰塔', 58, 1, 0],
    ['花港观鱼', 37, 3, 2], ['平湖秋月', 86, 0, 3], ['北山服务站', 0, 2, 1], ['白堤东口', 0, 2, 0]
  ].map(([place, battery, mode, cover], i) => ({
    code: 'OG-XH-' + String(i+1).padStart(3, '0'), name: '智巡 ' + String(i+1).padStart(2,'0') + ' 号',
    place, battery, mode: modes[mode], cover, route: [0,1,2,3,1,0,2,3,1,0][i],
    voice: [0,1,2,1,0,1,2,0,1,2][i], sync: ago(battery ? 0.3 + i : 72 + i*11), enabled: true
  }))
  const events = [
    [2, 1,'游客求助','待处理','游客在苏堤南口寻找同行家人，需要就近工作人员协助。'],
    [8, 8,'设备离线','处理中','设备心跳超时，正在检查北山服务站的网络连接。'],
    [15, 0,'游客求助','已完成','已为游客提供游船码头的步行路线。'],
    [24, 6,'电量过低','已完成','设备已返回充电点，正在充电。'],
    [38, 2,'游客求助','已完成','协助游客寻找遗失的随身物品。'],
    [46, 5,'游客求助','已完成','已指引至景区服务台。'],
    [53, 4,'游客求助','已完成','已协助查询无障碍游览路线。'],
    [69, 9,'设备离线','待处理','设备网络连接中断，请检查设备状态。'],
    [88, 3,'游客求助','已完成','已协助查询观光车停靠点。'],
    [98, 7,'游客求助','已完成','已告知游客最近的公交站点。'],
    [116, 1,'游客求助','已完成','已提供景点导览。'],
    [140, 3,'游客求助','已完成','已联系现场服务人员。'],
    [158, 5,'游客求助','已完成','已协助查询游船班次。'],
    [166, 0,'游客求助','已完成','已为游客介绍寄存服务。'],
    [176, 2,'游客求助','已完成','已协助游客联系失物招领处。']
  ].map(([minutes, id, type, status, note]) => ({time:ago(minutes), id, type, status, note}))
  return {
    devices, events, current:0, selected:[0,1], logs:[], hidden:[], labels:{},
    preferences:{ refresh:true, notify:true, volume:75, interval:30 },
    stories:[
      ['雷峰夕照','暮色映湖，寻一抹西湖晚霞',0],
      ['苏堤春晓','穿过六桥，漫步湖光春色',1],
      ['曲院风荷','荷风轻拂，听一池花开',2],
      ['三潭印月','一湖月色，三塔流光',3]
    ].map(([title,desc,art])=>({title,desc,art,live:true})),
    routes:[
      ['西湖经典游','导览',3.6,75,'游客中心、柳浪闻莺、长桥、雷峰塔'],
      ['苏堤漫步','导览',2.8,60,'苏堤南口、映波桥、锁澜桥、望山桥、曲院风荷'],
      ['荷塘寻芳','导览',1.2,30,'曲院风荷、风荷桥、竹素园、郭庄'],
      ['湖滨环线','巡检',1.6,45,'湖滨公园、音乐喷泉、游船码头、湖滨广场']
    ].map(([title,type,km,min,stops])=>({title,type,km,min,stops})),
    voices:[
      ['景区欢迎词','迎宾播报','欢迎来到杭州西湖。我是您的智能导览助手，您可以向我问路，或在屏幕上选择游览线路。'],
      ['湖畔安全提示','文明提醒','请您在游览时留意脚下台阶，照看好身边的老人和儿童，与水岸保持安全距离。'],
      ['爱护花木','文明提醒','花木有情，文明有礼。请沿步道欣赏美景，爱护身边的一草一木。'],
      ['游船导览','景点讲解','西湖游船是欣赏湖光山色的好方式。请前往就近的游船码头，查看当日航班。']
    ].map(([title,type,desc])=>({title,type,desc,live:true})),
    lost:[
      ['蓝色折叠伞','Umbrella','苏堤南口', '游客中心', '待认领'],
      ['白色无线耳机','Headphones','湖滨公园','湖滨服务站','待认领'],
      ['黑色双肩包','Luggage','雷峰塔入口','游客中心','待认领'],
      ['银色保温杯','GlassWater','断桥入口','北山服务站','已认领'],
      ['钥匙串','KeyRound','曲院风荷','游客中心','已认领']
    ].map(([title,icon,place,at,status])=>({title,icon,place,at,status})),
    help:[
      {title:'失物招领', desc:'请至游客中心服务台核对物品信息，确认后领取。',icon:'PackageOpen',live:true},
      {title:'行李寄存', desc:'游客中心一楼东侧设有自助寄存柜。',icon:'Luggage',live:true},
      {title:'交通指引', desc:'从游客中心向东步行约 200 米可至公交站。',icon:'BusFront',live:true},
      {title:'饮水服务', desc:'各服务站均设有免费饮用水补给点。',icon:'GlassWater',live:true}
    ],
    accounts:[
      {title:'超级管理员',account:'admin',role:0,live:true},
      {title:'景区运营组',account:'visitor-service',role:1,live:true},
      {title:'设备运维组',account:'maintenance',role:2,live:true}
    ],
    roles:[
      {title:'超级管理员',rights:Object.keys(menus)},
      {title:'运营人员',rights:['dashboard','devices','voice','content','routes','services']},
      {title:'运维人员',rights:['dashboard','devices','linkage','routes','settings']}
    ]
  }
}
