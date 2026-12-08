import './style.css'
import {bindPhotoInputs,orientTable} from './photos'
import {icon,brandMark} from './icons'
import {firstLayout,randomLayout,getShots,ballLabel,pocketNames,distance} from './geometry'
import type {Ball,Point,Shot} from './geometry'
import {Board} from './render'
import {Detector,validCorners,assignCue} from './vision'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const btn=(id:string,label:string,symbol:string,cls='icon-btn')=>`<button id="${id}" class="${cls}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`
document.querySelector('#app')!.innerHTML=`
<header class="topbar"><div class="shell topbar-inner">
  <a class="brand" href="#analysis" aria-label="CuePilot — анализ стола">${brandMark}<span>CuePilot</span></a>
  <nav aria-label="Разделы"><button class="nav-btn active" id="nav-analysis">${icon('scan',16)}<span>Анализ стола</span></button><button class="nav-btn" id="nav-history">${icon('history',16)}<span>История ударов</span></button></nav>
  <div class="header-end"><span class="local"><i></i>Локальный режим</span><span class="divider"></span>${btn('help','Как пользоваться','help')}</div>
</div></header>
<main class="shell">
<section id="analysis">
  <div class="page-heading"><div><h1>Анализ стола</h1><p>Выберите фото стола, чтобы рассчитать траекторию удара.</p></div>
    <div class="photo-actions"><button id="take-photo" class="secondary">${icon('stillCamera',18)}Сделать снимок</button><button id="choose-photo" class="primary">${icon('photo',18)}Выбрать фото</button></div>
    <input type="file" id="photo-file" accept="image/*" hidden>
  </div>
  <div class="dashboard">
    <section class="card board-card" id="board-card" aria-label="Вид на стол">
      <div class="card-head board-head"><h2>${icon('table',21)}Вид на стол</h2><div class="board-actions"><span id="mode" class="mode"><i></i>Деморежим</span><button id="remove-photo" class="icon-btn" aria-label="Убрать фото" title="Убрать фото" hidden>${icon('x',16)}</button><span class="divider"></span>${btn('expand','Развернуть стол','expand')}</div></div>
      <div class="stage" id="stage"><i class="reg tl"></i><i class="reg tr"></i><i class="reg bl"></i><i class="reg br"></i><canvas id="board" aria-label="Схема бильярдного стола с шарами и линиями удара"></canvas><span class="view-label" id="view-label">${icon('layers',12)}<span>Вид сверху</span></span></div>
      <div id="calibration" class="calibration" hidden><span id="calibration-text" role="status"></span><button id="undo">Назад</button></div>
      <div class="legend"><span><i class="path-cue"></i>Путь битка</span><span><i class="path-target"></i>Путь шара</span><span><i class="contact"></i>Точка прицеливания</span></div>
    </section>
    <aside class="card recommendation"><div class="card-head"><h2><span class="accent-icon">${icon('target',21)}</span>Рекомендация</h2></div><div id="recommendation"></div></aside>
    <section class="card roster"><div class="card-head"><h2>${icon('balls',20)}Шары на столе <span id="count" class="count">6</span></h2><button class="text-btn" id="shuffle">${icon('shuffle',15)}<span>Новая расстановка</span></button></div><div id="ball-list" class="ball-list" aria-label="Выбор прицельного шара"></div></section>
    <section class="card settings"><div class="card-head"><h2>${icon('sliders',18)}Отображение</h2></div><div class="switches"><label><span>Траектории</span><input type="checkbox" role="switch" id="lines" checked/><span class="switch"></span></label><label><span>Подписи шаров</span><input type="checkbox" role="switch" id="labels" checked/><span class="switch"></span></label></div></section>
  </div>
</section>
<section id="history" hidden><div class="page-heading"><div><h1>История ударов</h1><p>Просмотренные удары, сохранённые на этом устройстве.</p></div></div><div id="history-content"></div></section>
<footer><span>${icon('shield',14)}Обработка на устройстве</span><span class="footer-brand">CuePilot<span class="footer-dot">/</span>Бильярдный ассистент</span></footer>
</main>
<dialog id="capture-dialog" aria-labelledby="capture-title">
  <div class="capture-head"><h2 id="capture-title">Снимок стола</h2>${btn('cancel-capture','Закрыть камеру','x')}</div>
  <video muted playsinline hidden></video><p role="status"></p>
  <div class="dialog-actions"><button id="choose-instead" class="secondary">Выбрать фото</button><button id="shutter" class="primary" disabled>${icon('stillCamera',18)}Снять</button></div>
</dialog>
<dialog id="dialog"><div class="dialog-head"><span class="dialog-symbol" id="dialog-symbol"></span>${btn('close-dialog','Закрыть','x')}</div><h2 id="dialog-title"></h2><div class="dialog-body" id="dialog-body"></div><div id="dialog-actions" class="dialog-actions"></div></dialog>
<div class="toast" id="toast" role="status" hidden></div>`

const board = new Board(el<HTMLCanvasElement>('board'))
let balls=firstLayout(),selected:number|null=null,shot:Shot|undefined,source:'demo'|'photo'|'saved'='demo'
let lines=true,labels=true,animationStart:number|null=null,progress:number|null=null,raf=0
let photo: HTMLCanvasElement | undefined
let project: ((p: Point) => Point) | undefined
let corners: Point[] = []
let cuePicking = false, toastTimer = 0
type Saved={time:number;balls:Ball[];target:number}
function readHistory():Saved[]{
  try{
    const records:unknown=JSON.parse(localStorage.getItem('cuepilot.shots.v1')??'[]')
    if(!Array.isArray(records))return []
    return records.filter((s):s is Saved=>s && Number.isFinite(s.time) && Number.isInteger(s.target) && Array.isArray(s.balls) && s.balls.length<=24 && s.balls.every((b:Ball)=>b && Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isInteger(b.id) && typeof b.color==='string' && /^(#[\da-f]{3,8}|rgb\([\d, ]+\))$/i.test(b.color))).slice(0,30)
  }catch{return []}
}
let history=readHistory()
function notify(message:string){
  el('toast').textContent=message;el('toast').hidden=false;clearTimeout(toastTimer)
  toastTimer=window.setTimeout(()=>el('toast').hidden=true,3400)
}
function pocketDiagram(index:number){
  const points=[[8,7],[35,7],[62,7],[8,33],[35,33],[62,33]]
  const marks=points.map(([x,y],n)=>n===index?`<circle cx="${x}" cy="${y}" r="5" fill="#b4f47b"/><circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="#a5cd7e" opacity=".48"/>`:`<circle cx="${x}" cy="${y}" r="2.6" fill="#828d7c"/>`).join('')
  return `<svg class="pocket-diagram" aria-hidden="true" viewBox="0 0 72 40" fill="none"><rect x="6" y="5" width="58" height="30" rx="4" fill="#262e24" stroke="#626d5c"/><rect x="10" y="9" width="50" height="22" rx="2" stroke="#44513e"/>${marks}</svg>`
}
const sphere=(b:Ball,cls='')=>`<span class="sphere ${cls} ${b.id?'':'white-ball'}" aria-hidden="true" style="--ball:${b.color}">${b.id?'<i>'+b.id+'</i>':''}</span>`
function draw(){board.frame({balls,shot,lines,labels,progress,photo,corners,project,selected})}
function calibrateText(){
  const names=['левый верхний','правый верхний','правый нижний','левый нижний']
  const calibrating=!!photo && !project
  el('calibration').hidden=!calibrating && !cuePicking
  if (!calibrating && !cuePicking) return
  el('calibration-text').textContent=cuePicking?'Выберите биток на изображении стола.':`Калибровка ${corners.length+1}/4 · Нажмите на ${names[corners.length]} угол сукна.`
  el('undo').textContent=cuePicking?'Отмена':'Назад'
  el<HTMLButtonElement>('undo').disabled=!cuePicking && !corners.length
}
function update(){
  shot=getShots(balls,selected)[0]
  el('remove-photo').hidden = !photo
  el('mode').innerHTML = '<i></i>' + (source === 'photo' ? 'Фото' : source === 'saved' ? 'Из истории' : 'Деморежим')
  el('mode').classList.toggle('live', !!photo)
  el('view-label').innerHTML = icon('layers',12) + '<span>' + (photo && progress === null ? 'Фото стола' : 'Вид сверху') + '</span>'
  el('shuffle').innerHTML = icon(photo ? 'scan' : 'shuffle',15) + '<span>' + (photo ? 'Разметить заново' : 'Новая расстановка') + '</span>'
  el('stage').classList.toggle('tall-photo', !!photo && photo.height > photo.width && progress === null)
  el('count').textContent=String(balls.length)
  el('ball-list').innerHTML=balls.length?balls.map(b=>`<button class="ball-chip ${(shot?.target.id??selected)===b.id?'selected':''}" data-ball="${b.id}" aria-label="${b.id?'Выбрать шар '+b.id:'Биток, включить автоматический выбор цели'}" aria-pressed="${(shot?.target.id??selected)===b.id}">${sphere(b)}<span>${ballLabel(b.id)}</span></button>`).join(''):'<p class="muted">Шары появятся после распознавания.</p>'
  const rec=el('recommendation')
  if(shot){
    const s=shot,power=s.power,level=power<37?'Слабая':power<66?'Средняя':'Сильная'
    rec.innerHTML=`<div class="target-card">${sphere(s.target,'large')}<div><span class="micro">ПРИЦЕЛЬНЫЙ ШАР</span><strong>${ballLabel(s.target.id)}</strong></div><span class="aim-deco">${icon('target',58)}</span></div>
    <div class="stats"><div class="pocket-stat"><div><span>Целевая луза</span><b>${pocketNames[s.pocketIndex]}</b></div>${pocketDiagram(s.pocketIndex)}</div><div class="stat"><span>${icon('angle',16)}Угол резки</span><b class="num">${Math.round(s.cut)}°</b></div></div>
    <div class="strength"><div class="stat"><span>${icon('power',16)}Сила удара</span><b>${level}</b></div><div class="meter" aria-label="Ориентировочная сила удара ${power}%">${Array.from({length:22},(_,i)=>'<i class="'+(i<Math.round(power*22/100)?'on':'')+'"></i>').join('')}</div><div class="meter-scale"><span>Слабее</span><span>Сильнее</span></div></div>
    <div class="shot-tip">${icon('bulb',17)}<span>Цельтесь в отмеченную точку за прицельным шаром.</span></div>
    <button id="play" class="play">${icon(animationStart!==null?'stop':'play',15)}${animationStart!==null?'Остановить показ':'Показать удар'}</button>`
  }else{
    const msg=photo && !project?'Отметьте четыре угла игровой поверхности, начиная с левого верхнего.':!balls.length?'Шары не найдены. Проверьте разметку сукна или выберите более чёткое фото.':!balls.find(b=>!b.id)?'Нажмите «Указать биток» и выберите его среди отмеченных шаров.':balls.length<2?'На снимке нужен хотя бы один прицельный шар.':'Траекторию перекрывает другой шар или угол резки слишком велик.'
    rec.innerHTML=`<div class="no-shot">${icon('target',36)}<h3>${photo && !project?'Разметьте стол':!balls.length?'Шары не найдены':'Нет прямого удара'}</h3><p>${msg}</p>${selected!==null?'<button class="secondary" id="auto">Подобрать другой шар</button>':''}</div>`
  }
  if(photo && project && balls.length)rec.insertAdjacentHTML('beforeend','<button class="text-btn cue-pick" id="pick-cue">'+icon('cursor',15)+'Указать биток</button>')
  calibrateText();draw()
}
function tick(now:number){
  if(animationStart!==null){
    progress=Math.min(1,(now-animationStart)/2400)
    if(progress===1){animationStart=null;progress=null;update()}
  }
  draw();raf=0
  if(animationStart!==null)raf=requestAnimationFrame(tick)
}
function animate(){if(!raf)raf=requestAnimationFrame(tick)}
function stopAnimation(){animationStart=null;progress=null}
function pick(id:number){stopAnimation();cuePicking=false;selected=id||null;update()}
function play(){
  if(animationStart!==null){stopAnimation();update();return}
  if(!shot)return
  cuePicking=false
  const saved={time:Date.now(),balls:structuredClone(balls),target:shot.target.id}
  history=[saved,...history].slice(0,30)
  try{localStorage.setItem('cuepilot.shots.v1',JSON.stringify(history))}catch{notify('Удар сохранён на время этой сессии.')}
  animationStart=performance.now();progress=0;update();animate()
}
function setPage(page:'analysis'|'history'){
  if(page==='history'){cancelPhotoInput();stopAnimation();showHistory()}
  el('analysis').hidden=page!=='analysis';el('history').hidden=page!=='history'
  for(const id of ['analysis','history']){const b=el('nav-'+id);b.classList.toggle('active',id===page);b.setAttribute('aria-current',id===page?'page':'false')}
  if(page==='analysis')update()
}
function showHistory(){
  el('history-content').innerHTML=history.length?'<div class="card history-list">'+history.map((record,index)=>{
    const s=getShots(record.balls,record.target)[0]
    if(!s)return ''
    return `<button class="history-row" data-record="${index}">${sphere(s.target)}<span><strong>${ballLabel(s.target.id)} · ${pocketNames[s.pocketIndex]}</strong><small>${new Date(record.time).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></span><span class="history-angle">${Math.round(s.cut)}°</span>${icon('arrow',17)}</button>`
  }).join('')+'</div>':`<div class="card empty"><span>${icon('history',31)}</span><h2>Пока нет ударов</h2><p>Нажмите «Показать удар» на столе, чтобы сохранить расстановку и траекторию.</p><button class="secondary" id="to-table">К анализу стола</button></div>`
}
type Action={label:string;primary?:boolean;run?:()=>void}
function modal(title:string,body:string,symbol:string,actions:Action[]){
  const dlg=el<HTMLDialogElement>('dialog')
  el('dialog-title').textContent=title;el('dialog-body').innerHTML=body;el('dialog-symbol').innerHTML=icon(symbol,24)
  el('dialog-actions').replaceChildren(...actions.map(a=>{const b=document.createElement('button');b.className=a.primary?'primary':'secondary';b.textContent=a.label;b.onclick=()=>{dlg.close();a.run?.()};return b}))
  if(!dlg.open)dlg.showModal()
}
function help(){modal('Как пользоваться CuePilot',`<ol><li><strong>Снимите стол или выберите фото.</strong> Постарайтесь включить в кадр всё сукно и шесть луз. После снимка можно положить телефон.</li><li><strong>Отметьте четыре угла сукна на фото.</strong> Начните с левого верхнего и двигайтесь по часовой стрелке. После четвёртой отметки появится результат анализа.</li><li><strong>Посмотрите траекторию.</strong> Пунктир ведёт биток к точке прицеливания, зелёная линия — прицельный шар к лузе. Нажмите на цветной шар для выбора другой цели или на биток для автовыбора.</li></ol><p class="note">Расчёт предназначен для прямых ударов в пуле без вращения. Сила удара приблизительная. Шары различаются по цвету. Фото обрабатывается на устройстве, в историю попадают только позиции шаров.</p>`,'help',[{label:'Понятно',primary:true}])}

function clearMarks() {
  stopAnimation()
  corners = []
  project = undefined
  cuePicking = false
  selected = null
}

const cancelPhotoInput = bindPhotoInputs(nextPhoto => {
  clearMarks()
  photo = nextPhoto
  balls = []
  source = 'photo'
  update()
  el('board-card').scrollIntoView({block:'nearest',behavior:'smooth'})
}, notify)

function analyzePhoto() {
  if (!photo) return
  if (!validCorners(corners)) {
    corners = []
    notify('Отметьте четыре разных угла сукна по часовой стрелке, начиная с левого верхнего.')
    return
  }
  try {
    const oriented = orientTable(photo, corners)
    const scale = Math.min(1, 1280 / Math.max(oriented.photo.width, oriented.photo.height))
    const width = Math.max(1, Math.round(oriented.photo.width * scale))
    const height = Math.max(1, Math.round(oriented.photo.height * scale))
    const detector = new Detector(oriented.corners, width, height)
    const detected = detector.detect(oriented.photo)
    if (photo !== oriented.photo) notify('Фото повёрнуто вдоль длинного борта.')
    photo = oriented.photo
    corners = oriented.corners
    project = detector.project
    balls = detected
  } catch {
    clearMarks()
    balls = []
    notify('Не удалось проанализировать фото. Повторите разметку или выберите другой снимок.')
  }
}
el('board').addEventListener('click',e=>{
  const p=board.pointer(e)
  if (photo && !project) {
    const point = board.photoPoint(p)
    if (!point) return
    corners.push(point)
    if (corners.length === 4) analyzePhoto()
    update()
    return
  }
  const hit=board.hitPoints.find(v=>distance(v.p,p)<Math.max(12,v.r*1.65))
  if(!hit)return
  if(cuePicking){balls=assignCue(balls,hit.ball);selected=null;cuePicking=false;update();return}
  pick(hit.ball.id)
})
el('recommendation').onclick=e=>{
  const id=(e.target as HTMLElement).closest('button')?.id
  if(id==='play')play()
  if(id==='auto')pick(0)
  if(id==='pick-cue'){stopAnimation();cuePicking=!cuePicking;update()}
}
el('ball-list').onclick=e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-ball]')
  if(b)pick(Number(b.dataset.ball))
}
el('remove-photo').onclick = () => {
  cancelPhotoInput()
  clearMarks()
  photo = undefined
  source = 'demo'
  balls = firstLayout()
  update()
}
el('shuffle').onclick = () => {
  cancelPhotoInput()
  clearMarks()
  if (photo) {
    balls = []
  } else {
    source = 'demo'
    balls = randomLayout()
  }
  update()
}
el('undo').onclick=()=>{if(cuePicking)cuePicking=false;else corners.pop();calibrateText();draw()}
el('lines').onchange=e=>{lines=(e.target as HTMLInputElement).checked;draw()}
el('labels').onchange=e=>{labels=(e.target as HTMLInputElement).checked;draw()}
el('expand').onclick=async()=>{
  const card=el('board-card')
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(card.requestFullscreen)await card.requestFullscreen();else card.classList.toggle('expanded')}
  catch{card.classList.toggle('expanded')}
  const expanded=!!document.fullscreenElement||card.classList.contains('expanded')
  el('expand').setAttribute('aria-label',expanded?'Свернуть стол':'Развернуть стол')
}
document.addEventListener('fullscreenchange',()=>el('expand').setAttribute('aria-label',document.fullscreenElement?'Свернуть стол':'Развернуть стол'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')el('board-card').classList.remove('expanded')})
el('nav-analysis').onclick=()=>{location.hash='analysis';setPage('analysis')}
el('nav-history').onclick=()=>{location.hash='history';setPage('history')}
window.onhashchange=()=>setPage(location.hash==='#history'?'history':'analysis')
el('history-content').onclick=e=>{
  const b=(e.target as HTMLElement).closest('button')
  if(b?.id==='to-table'){location.hash='analysis';return}
  if(!b?.dataset.record)return
  const record=history[Number(b.dataset.record)]
  clearMarks();photo=undefined
  source='saved';balls=structuredClone(record.balls);selected=record.target;location.hash='analysis';setPage('analysis')
}
el('help').onclick=help
const dialog=el<HTMLDialogElement>('dialog')
el('close-dialog').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
window.addEventListener('pagehide',cancelPhotoInput)
new ResizeObserver(draw).observe(el('stage'))
setPage(location.hash==='#history'?'history':'analysis')
document.fonts.ready.then(draw)
