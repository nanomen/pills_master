import {W,H,R,pockets,distance} from './geometry'
import type {Point,Ball,Shot} from './geometry'

type Ctx=CanvasRenderingContext2D
const tau=2*Math.PI, lime='#c1fb75'
function round(c:Ctx,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
function circle(c:Ctx,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
}
function poly(c:Ctx,points:number[][],fill:string|CanvasGradient){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()
}
function line(c:Ctx,a:Point,b:Point,color:string,width:number,dash:number[]=[]){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([])
}
function ring(c:Ctx,p:Point,r:number,color:string,width=1){
  c.beginPath();c.arc(p.x,p.y,r,0,tau);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function linear(c:Ctx,x:number,y:number,x2:number,y2:number,colors:string[]){
  const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
let surface:HTMLCanvasElement
function tableSurface(){
  if(surface)return surface
  surface=document.createElement('canvas');surface.width=1160*1.5;surface.height=660*1.5
  const c=surface.getContext('2d')!;c.scale(1.5,1.5);c.translate(80,75)
  c.shadowColor='#000b';c.shadowBlur=25;c.shadowOffsetY=12;round(c,-39,-38,1078,581,33,'#111210')
  c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0
  round(c,-42,-41,1084,585,34,'#141512')
  round(c,-42,-43,1084,582,34,linear(c,0,-43,0,541,['#858079','#3f403a','#2d2b26','#181b18','#4a443b']))
  round(c,-39,-40,1078,576,31,linear(c,0,-40,25,536,['#5e5145','#50463a','#41352c','#534333','#463a2e']))
  c.save();c.beginPath();c.roundRect(-38,-39,1076,574,30);c.clip()
  let seed=671;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // Long grain and narrow polished edges on the wooden rails.
  for(let i=0;i<2200;i++){
    const y=-40+rand()*576, x=-45+rand()*1085
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+30,y+rand()*2,x+70,y-1,x+rand()*370,y+rand()*2)
    c.strokeStyle=i%3?'rgba(20,14,10,.2)':'rgba(208,176,142,.19)';c.lineWidth=rand()*1.1+.3;c.stroke()
  }
  for(const x of [-38,1017])for(let i=0;i<62;i++){
    const xx=x+rand()*20;line(c,{x:xx,y:-10},{x:xx+rand()*2,y:510},i%3?'#28221d55':'#b4997c37',.7)
  }
  c.restore()
  round(c,-18,-19,1036,538,20,'#152e24')
  const felt=c.createRadialGradient(435,180,10,450,220,690)
  felt.addColorStop(0,'#238b75');felt.addColorStop(.53,'#1d816d');felt.addColorStop(1,'#126350')
  round(c,-14,-15,1028,530,16,felt)
  // A repeatable felt texture stays fixed as the balls move.
  const tile=document.createElement('canvas');tile.width=tile.height=180
  const tc=tile.getContext('2d')!,data=tc.createImageData(180,180)
  for(let i=0;i<data.data.length;i+=4){const v=rand()>.5?248:3;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=rand()*27}
  tc.putImageData(data,0,0);c.fillStyle=c.createPattern(tile,'repeat')!;c.fillRect(-8,-8,1016,516)
  // The sloping noses of the six cushions leave openings into the pockets.
  for(const bottom of [false,true]){
    c.save();if(bottom){c.translate(0,H);c.scale(1,-1)}
    for(const [left,right] of [[23,479],[521,977]]){
      const face=[[left-8,-17],[right+9,-17],[right,0],[left,0]]
      c.shadowColor='#052e28aa';c.shadowBlur=bottom?2:6;c.shadowOffsetY=bottom?-1:4
      poly(c,face,linear(c,0,-18,0,0,bottom?['#26705b','#368e72','#1c735a']:['#459d80','#28785f','#145641']))
      c.shadowColor='transparent';line(c,{x:left,y:-.3},{x:right,y:-.3},bottom?'#63b098':'#124b3a',1.3)
      line(c,{x:left-8,y:-17},{x:right+9,y:-17},'#11221bc7',2)
    }
    c.restore()
  }
  for(const right of [false,true]){
    c.save();if(right){c.translate(W,0);c.scale(-1,1)}
    poly(c,[[-18,15],[0,30],[0,470],[-18,485]],linear(c,-18,0,0,0,right?['#3e9074','#2c8c72','#1e6d58']:['#368c70','#257a61','#165540']))
    c.restore()
  }
  for(const y of [-29,528])for(const x of [125,250,375,625,750,875]){
    poly(c,[[x,y-3.4],[x+5.2,y],[x,y+3.4],[x-5.2,y]],'#252721')
    poly(c,[[x,y-2.8],[x+4.3,y],[x,y+2.8],[x-4.3,y]],'#ccbfa3')
  }
  for(const x of [-29,1028])for(const y of [125,250,375])poly(c,[[x-2.8,y],[x,y-4.8],[x+2.8,y],[x,y+4.8]],'#c9bea7')
  for(const p of pockets){
    c.save();c.translate(p.x,p.y)
    if(p.y>0)c.scale(1,-1)
    if(p.x===W)c.scale(-1,1)
    const metal=linear(c,-30,-40,17,17,['#989a91','#5d625d','#434844','#73756b','#484c46'])
    if(p.x===500){
      round(c,-23,-42,46,37,6,'#232822');round(c,-21,-40,42,38,5,metal)
      c.beginPath();c.ellipse(0,-5,17,22,0,0,tau);c.fillStyle='#2b2d25';c.fill()
      c.beginPath();c.ellipse(0,-3,15,19,0,0,tau);c.fillStyle='#0a0e0d';c.fill()
    }else{
      c.beginPath();c.moveTo(28,-41);c.lineTo(-9,-41);c.quadraticCurveTo(-41,-41,-41,-10);c.lineTo(-41,28);c.lineTo(-19,28);c.lineTo(28,-19);c.closePath();c.fillStyle=metal;c.fill()
      const rim=c.createRadialGradient(-4,-4,12,-4,-4,23);rim.addColorStop(0,'#20251f');rim.addColorStop(.74,'#323b33');rim.addColorStop(.9,'#777a6a');rim.addColorStop(1,'#343a32')
      circle(c,-3,-3,21,rim);circle(c,-3,-3,17,'#080d0b')
      c.beginPath();c.arc(-3,-2,17,.28,2.46);c.strokeStyle='#55584b';c.lineWidth=1.7;c.stroke()
    }
    c.restore()
  }
  return surface
}
function drawBall(c:Ctx,b:Ball,p:Point,r:number){
  c.save();c.translate(p.x,p.y)
  c.shadowColor='#021c18ba';c.shadowOffsetX=r*.19;c.shadowOffsetY=r*.33;c.shadowBlur=r*.4
  circle(c,0,0,r,b.color);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetX=c.shadowOffsetY=0
  const shade=c.createRadialGradient(-r*.36,-r*.46,r*.07,0,r*.03,r*1.13)
  shade.addColorStop(0,'#ffffffa8');shade.addColorStop(.31,'#ffffff1d');shade.addColorStop(.62,'#00000008');shade.addColorStop(.87,'#00000047');shade.addColorStop(1,'#0000009e')
  circle(c,0,0,r,shade)
  if(b.id){
    circle(c,r*.15,r*.07,r*.46,'#efefdc');c.fillStyle='#23231f';c.textAlign='center';c.textBaseline='middle';c.font='bold '+r*.76+'px Arial';c.fillText(String(b.id),r*.15,r*.10)
  }
  c.beginPath();c.ellipse(-r*.38,-r*.50,r*.26,r*.12,-.55,0,tau);c.fillStyle='#ffffffb8';c.fill();c.restore()
}
export type View={
 balls:Ball[];shot?:Shot;lines:boolean;labels:boolean;progress:number|null;video?:HTMLVideoElement;
 corners:Point[];project?:((p:Point)=>Point); selected:number|null
}
export class Board {
  private ctx:Ctx
  hitPoints:{ball:Ball;p:Point;r:number}[]=[]
  videoRect={x:0,y:0,w:1,h:1}
  constructor(public canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d')!}
  frame(v:View){
    const c=this.ctx,w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(!w || !h)return
    const dpr=Math.min(devicePixelRatio,2.5)
    if(this.canvas.width!==Math.round(w*dpr) || this.canvas.height!==Math.round(h*dpr)){this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr)}
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    const camera=v.video && v.progress===null
    const s=Math.min(w/1188,h/662),ox=(w-W*s)/2,oy=(h-H*s)/2
    let map=(p:Point)=>({x:ox+p.x*s,y:oy+p.y*s})
    if(camera && v.video){
      const vs=Math.min(w/v.video.videoWidth,h/v.video.videoHeight)
      const vw=v.video.videoWidth*vs,vh=v.video.videoHeight*vs,x=(w-vw)/2,y=(h-vh)/2
      this.videoRect={x,y,w:vw,h:vh}
      c.drawImage(v.video,x,y,vw,vh)
      const fromVideo=(p:Point)=>({x:x+p.x*vw,y:y+p.y*vh})
      if(!v.project){
        const corners=v.corners.map(fromVideo)
        corners.forEach((p,i)=>{if(i)line(c,corners[i-1],p,lime,2,[5,4]);circle(c,p.x,p.y,8,lime);c.font='bold 10px Arial';c.fillStyle='#101410';c.textAlign='center';c.fillText(String(i+1),p.x,p.y+3)})
        this.hitPoints=[];return
      }
      map=(p:Point)=>fromVideo(v.project!(p))
    }else{
      c.drawImage(tableSurface(),ox-80*s,oy-75*s,1160*s,660*s)
    }
    const shot=v.shot,progress=v.progress,objectPositions=new Map<number,Point>()
    this.hitPoints=[]
    if(shot){
      if(progress!==null){
        const phase=Math.min(1,progress/.48),flight=Math.max(0,Math.min(1,(progress-.48)/.50))
        const mix=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
        objectPositions.set(0,mix(shot.cue,shot.ghost,phase));objectPositions.set(shot.target.id,mix(shot.target,shot.pocket,1-(1-flight)**1.5))
      }
      const cue=map(shot.cue),ghost=map(shot.ghost),dest=map(shot.pocket),target=map(shot.target)
      if(v.lines){
        const r=distance(target,map({x:shot.target.x+R,y:shot.target.y}))
        ring(c,dest,Math.max(9,r*1.75),lime,1.6);ring(c,dest,Math.max(13,r*2.2),'#c4ff7442')
        line(c,cue,ghost,'#eff9e5e0',Math.max(1.5,2.7*s),[7*s,6*s])
        line(c,target,dest,lime,Math.max(1.7,3.1*s))
        const ang=Math.atan2(dest.y-target.y,dest.x-target.x)
        c.save();c.translate(dest.x-Math.cos(ang)*r*2.4,dest.y-Math.sin(ang)*r*2.4);c.rotate(ang)
        poly(c,[[0,0],[-10*s,-5.5*s],[-7*s,0],[-10*s,5.5*s]],lime);c.restore()
        if(progress===null){ring(c,ghost,r,'#f8f7d1aa',1.25);ring(c,target,r*1.55,lime,1.3)}
        if(!camera && progress===null){
          c.save();c.translate(cue.x,cue.y);c.rotate(Math.atan2(ghost.y-cue.y,ghost.x-cue.x));c.scale(s,s)
          const length=Math.min(236,Math.max(95,shot.cue.x*.72))
          c.shadowColor='#18241d88';c.shadowBlur=4;c.shadowOffsetY=3
          poly(c,[[-length,-3.5],[-R-8,-1.8],[-R-8,1.8],[-length,3.5]],linear(c,0,-3,0,3,['#ac7849','#edd6a7','#bf9560','#67492e']))
          c.shadowColor='transparent';round(c,-R-14,-1.9,6,3.8,.6,'#edebcb');round(c,-R-9,-1.8,2.4,3.6,.5,'#82b5aa');c.restore()
        }
      }
    }
    for(const ball of v.balls){
      const p=map(objectPositions.get(ball.id)??ball),r=camera?Math.max(3,distance(p,map({x:ball.x+R,y:ball.y}))):s*R
      this.hitPoints.push({ball,p,r})
      if(!camera){
        if(shot?.target.id===ball.id && progress!==null && progress>.94)c.globalAlpha=Math.max(0,(1-progress)/.06)
        drawBall(c,ball,p,r);c.globalAlpha=1
      }else ring(c,p,r+2,ball.id===shot?.target.id?lime:'#edf6e39c',1.4)
      if(v.labels && progress===null && (!ball.id || ball.id===(shot?.target.id??v.selected))){
        const label=ball.id?ball.label:'Биток',fs=Math.max(9,Math.min(12,15*s)),lh=fs+8
        c.font='500 '+fs+'px Inter, Arial';const lw=c.measureText(label).width+14
        const lx=p.x-lw/2,ly=ball.id?p.y-r-lh-9:p.y+r+7
        round(c,lx,ly,lw,lh,4,ball.id?'#203f2aef':'#123d33ed')
        c.fillStyle=ball.id?lime:'#e7efe7';c.textAlign='center';c.textBaseline='middle';c.fillText(label,p.x,ly+lh/2);c.textBaseline='alphabetic'
      }
    }
  }
  pointer(e:PointerEvent|MouseEvent):Point {
    const rect=this.canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}
  }
  videoPoint(p:Point):Point|undefined {
    const r=this.videoRect,x=(p.x-r.x)/r.w,y=(p.y-r.y)/r.h
    if(x>=0 && y>=0 && x<=1 && y<=1)return {x,y}
  }
}
