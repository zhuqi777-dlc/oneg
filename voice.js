import {db, device, online, $, esc, icon, btn, head, table, row, tile, badge, field, select, input, area, indexed, popup, save, toast, deviceSelect} from './ui.js'

let player, utterance, playing=-1
const playButton=i=>btn('listen:'+i,i===playing?'停止':'试听',i===playing?'CircleStop':'CirclePlay','link')
export function voices(tab){
  const d=device()
  if(tab==='strategies'){
    return `<section class="card">${head('媒体播放策略',deviceSelect())}
      <div class="form-grid">${field('播放资源',select('sound',indexed(db.voices),d.voice,'播放资源'))}
      ${field('播放方式',select('policy',['到点播报','定时循环','手动触发'],d.policy,'播放方式'))}
      ${field('循环间隔（分钟）',input('interval',d.interval||30,'type="number" min="1" max="1440"'))}
      ${field('播报音量',`<div class="inline"><input name="level" aria-label="播报音量" type="range" value="${d.volume??db.preferences.volume}"><output>${d.volume??db.preferences.volume}%</output></div>`)}</div>
      <div class="strategy-footer">${btn('policy','保存并下发','Send','btn primary',online(d)?'':'disabled')}</div>
    </section>`
  }
  const reminders=tab==='reminders'
  const rows=db.voices.map((v,i)=>{
    if(reminders&&v.type!=='文明提醒')return ''
    const inUse=d.voice===i
    return row([tile(v.file?'FileAudio':'AudioLines',esc(v.title)),v.type,`<span class="wrap">${esc(v.desc)}</span>`,playButton(i),inUse?badge(online(d)?'已同步':'待同步'):'—',
      btn('editVoice:'+i,'编辑','','link')+btn('sendVoice:'+i,'下发','','link',online(d)?'':'disabled')])
  }).filter(Boolean)
  return `<section class="card">${head(reminders?'文明提醒':'媒体资源库',deviceSelect()+(reminders?'':btn('upload','上传媒体','Upload'))+btn('addVoice',reminders?'新增提醒':'新增播报','Plus','btn primary'))}
    ${table(['资源名称','类型','内容','预览','设备状态','操作'],rows,'voice-table')}
    </section>`
}

// Keep uploaded media on this browser, separate from the small JSON preferences.
async function media(key,blob) {
  const conn=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('oneg-audio',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('files')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>resolve(req.result)
  })
  try {
    return await new Promise((resolve,reject)=>{
      const tx=conn.transaction('files',blob?'readwrite':'readonly')
      const files=tx.objectStore('files')
      const req=blob?files.put(blob,key):files.get(key)
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=()=>reject(tx.error)
    })
  } finally { conn.close() }
}

export function stopVoice(){
  playing=-1
  if(player){player.pause();URL.revokeObjectURL(player.src);player=null}
  if(utterance){utterance=null;window.speechSynthesis.cancel()}
}
async function listen(n,render){
  const v=db.voices[n], stop=n===playing
  stopVoice()
  if(stop){render();return}
  playing=n
  render()
  const end=message=>{
    if(playing!==n)return
    stopVoice()
    const button=$('[data-action="listen:'+n+'"]')
    if(button)button.outerHTML=playButton(n)
    if(message)toast(message)
  }
  const volume=(device().volume??db.preferences.volume)/100
  if(v.file){
    try {
      const file=await media(v.file)
      if(playing!==n)return
      player=new Audio(URL.createObjectURL(file))
      player.volume=volume
      player.onended=()=>end()
      player.onerror=()=>end('无法读取音频，请检查文件格式')
      await player.play()
    }catch {end('此浏览器无法播放该文件')}
    return
  }
  if(!('speechSynthesis' in window))return end('本机不支持语音合成，您可以上传音频试听')
  const line=new SpeechSynthesisUtterance(v.desc)
  line.lang='zh-CN';line.volume=volume
  line.onend=()=>{if(utterance===line)end()}
  line.onerror=()=>{if(utterance===line)end('未找到可用的中文语音，请使用音频文件')}
  utterance=line
  speechSynthesis.speak(line)
}

export function voiceAction(act,arg,render) {
  const i=Number(arg),d=device()
  if(act==='listen')return listen(i,render)
  if(act==='sendVoice'||act==='policy'){
    if(act==='policy'){
      const interval=$('[name=interval]')
      if(!interval.reportValidity())return
      Object.assign(d,{voice:+$('[name=sound]').value,policy:$('[name=policy]').value,interval:+interval.value,volume:+$('[name=level]').value})
    }else d.voice=i
    d.sync=Date.now()
    save(d.code+' · 已下发 '+db.voices[d.voice].title);render()
    return
  }
  const upload=act==='upload', existing=db.voices[i], v=existing||{}
  let fields=field('资源名称',input('title',v.title),true)
  if(upload)fields+=field('音频文件（MP3、WAV，最大 20 MB）','<input type="file" name="audio" accept=".mp3,.wav" required>',true)
  else if(!v.file)fields+=field('播报文本',area('desc',v.desc,4),true)
  fields+=field('类型',select('type',['迎宾播报','文明提醒','景点讲解','活动通知'],v.type||(location.hash.endsWith('reminders')?'文明提醒':'迎宾播报'),'类型'),true)
  popup(existing?'编辑资源':upload?'上传媒体':'新增播报',`<div class="form-grid">${fields}</div>`,(data,fd)=>{
    if(upload){
      const file=fd.get('audio')
      if(!/\.(mp3|wav)$/i.test(file.name)||file.size>20*1024*1024||!file.size){toast('请选择 20 MB 以内的 MP3 或 WAV 文件');return false}
      const key=crypto.randomUUID()
      media(key,file).then(()=>{
        db.voices.push({title:data.title,type:data.type,file:key,desc:file.name})
        save('媒体已保存 · '+data.title);render()
      }).catch(()=>toast('浏览器无法保存该音频，请检查存储空间'))
      return
    }
    if(existing)Object.assign(existing,data)
    else db.voices.push(data)
    save('播报已保存 · '+data.title);render()
  })
}
