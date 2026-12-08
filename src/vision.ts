import {W,H,distance,ballLabel,colorMap} from './geometry'
import type {Point,Ball} from './geometry'

/** Homography from the rectangular playing surface to four image coordinates. */
export function tableProjection(corners:Point[]) {
  const rect=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}]
  const matrix:number[][]=[]
  for(let i=0;i<4;i++){
    const {x,y}=rect[i], {x:u,y:v}=corners[i]
    matrix.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
  }
  for(let i=0;i<8;i++){
    let pivot=i
    for(let j=i+1;j<8;j++) if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i])) pivot=j
    ;[matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]]
    const d=matrix[i][i]
    if(Math.abs(d)<1e-10) throw new Error('Отметьте четыре разных угла стола.')
    for(let k=i;k<9;k++) matrix[i][k]/=d
    for(let j=0;j<8;j++) if(j!==i){
      const v=matrix[j][i]
      for(let k=i;k<9;k++) matrix[j][k]-=v*matrix[i][k]
    }
  }
  const q=matrix.map(row=>row[8])
  return (p:Point):Point=>{
    const x=p.x/W,y=p.y/H, w=q[6]*x+q[7]*y+1
    return {x:(q[0]*x+q[1]*y+q[2])/w,y:(q[3]*x+q[4]*y+q[5])/w}
  }
}
export function validCorners(points:Point[]){
  let area=0
  for(let i=0;i<4;i++){
    const a=points[i], b=points[(i+1)%4], c=points[(i+2)%4]
    if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<.003) return false
    area+=a.x*b.y-b.x*a.y
  }
  return area>.09
}
const iw=480,ih=240
type RGB = [number,number,number]
function hue(r:number,g:number,b:number){
  const hi=Math.max(r,g,b), lo=Math.min(r,g,b), d=hi-lo
  if(!d)return 0
  const h=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4
  return (h*60+360)%360
}
function measuredNumber(col:RGB){
  const [r,g,b]=col, hi=Math.max(...col), lo=Math.min(...col)
  if(hi<67 || (hi<108 && hi-lo<25)) return 8
  const h=hue(r,g,b)
  if(h<15 || h>342) return hi<145?7:3
  if(h<36) return 5
  if(h<72) return 1
  if(h<168) return 6
  if(h<254) return 2
  return 4
}
export class Detector {
  project:(p:Point)=>Point
  private scan=document.createElement('canvas')
  private ctx:CanvasRenderingContext2D
  private map:Int32Array=new Int32Array(iw*ih)
  constructor(corners:Point[],width:number,height:number){
    this.project=tableProjection(corners)
    this.scan.width=width
    this.scan.height=height
    this.ctx=this.scan.getContext('2d',{willReadFrequently:true})!
    for(let y=0;y<ih;y++) for(let x=0;x<iw;x++){
      const p=this.project({x:(x+.5)*W/iw,y:(y+.5)*H/ih})
      this.map[y*iw+x]=4*(Math.min(height-1,Math.max(0,Math.round(p.y*(height-1))))*width+Math.min(width-1,Math.max(0,Math.round(p.x*(width-1)))))
    }
  }
  detect(photo:HTMLCanvasElement):Ball[]{
    this.ctx.drawImage(photo,0,0,this.scan.width,this.scan.height)
    const frame=this.ctx.getImageData(0,0,this.scan.width,this.scan.height).data
    // Regional dominant colours tolerate uneven illumination across the cloth.
    const tilesX=12, tilesY=6, cloth:RGB[]=[]
    for(let ty=0;ty<tilesY;ty++) for(let tx=0;tx<tilesX;tx++){
      const bins=new Map<number,{n:number;r:number;g:number;b:number}>()
      for(let y=ty*40;y<(ty+1)*40;y+=3) for(let x=tx*40;x<(tx+1)*40;x+=3){
        const i=this.map[y*iw+x], r=frame[i],g=frame[i+1],b=frame[i+2], key=(r>>5)*64+(g>>5)*8+(b>>5)
        const bin=bins.get(key)??{n:0,r:0,g:0,b:0}
        bin.n++;bin.r+=r;bin.g+=g;bin.b+=b;bins.set(key,bin)
      }
      const best=[...bins.values()].sort((a,b)=>b.n-a.n)[0]
      cloth.push([best.r/best.n,best.g/best.n,best.b/best.n])
    }
    const mask=new Uint8Array(iw*ih)
    for(let y=2;y<ih-2;y++) for(let x=2;x<iw-2;x++){
      const i=y*iw+x,j=this.map[i], bg=cloth[(y/40|0)*tilesX+(x/40|0)]
      const dr=frame[j]-bg[0],dg=frame[j+1]-bg[1],db=frame[j+2]-bg[2]
      if(dr*dr+dg*dg+db*db>49*49) mask[i]=1
    }
    const queue=new Int32Array(mask.length)
    const candidates:{p:Point;rgb:RGB;white:number}[]=[]
    for(let i=0;i<mask.length;i++){
      if(!mask[i])continue
      let head=0,end=1, minX=iw,maxX=0,minY=ih,maxY=0,xsum=0,ysum=0
      queue[0]=i;mask[i]=0
      while(head<end){
        const k=queue[head++],x=k%iw,y=k/iw|0
        xsum+=x;ysum+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)
        for(const n of [k-1,k+1,k-iw,k+iw]) if(mask[n]){mask[n]=0;queue[end++]=n}
      }
      const width=maxX-minX+1,height=maxY-minY+1,aspect=width/height
      if(end<21 || end>470 || width<5 || height<5 || width>28 || height>28 || aspect<.58 || aspect>1.65 || end/(width*height)<.43) continue
      const cx=xsum/end,cy=ysum/end
      if(cx<4 || cy<4 || cx>iw-4 || cy>ih-4)continue
      let neutral=0,sampleN=0
      const pixels:RGB[]=[]
      for(let k=0;k<end;k++){
        const at=queue[k],j=this.map[at], rgb:RGB=[frame[j],frame[j+1],frame[j+2]]
        if(Math.hypot(at%iw-cx,(at/iw|0)-cy)>Math.max(width,height)*.45) continue
        if(Math.min(...rgb)>126 && Math.max(...rgb)-Math.min(...rgb)<54)neutral++
        sampleN++;pixels.push(rgb)
      }
      if(!pixels.length)continue
      // Saturated samples preserve the colour of a numbered or striped ball.
      pixels.sort((a,b)=>(Math.max(...b)-Math.min(...b))-(Math.max(...a)-Math.min(...a)))
      const subset=pixels.slice(0,Math.max(1,Math.ceil(pixels.length*.5)))
      const rgb=subset.reduce<RGB>((acc,p)=>[acc[0]+p[0]/subset.length,acc[1]+p[1]/subset.length,acc[2]+p[2]/subset.length],[0,0,0])
      candidates.push({p:{x:cx*W/iw,y:cy*H/ih},rgb,white:neutral/sampleN})
    }
    const white=[...candidates].sort((a,b)=>b.white-a.white)[0]
    const used=new Set<number>()
    return candidates.slice(0,24).map(c=>{
      let id=c===white && c.white>.62?0:measuredNumber(c.rgb)
      while(used.has(id))id+=8
      used.add(id)
      return {...c.p,id,label:ballLabel(id),color:colorMap[id]??'rgb('+c.rgb.map(Math.round).join(',')+')'}
    }).sort((a,b)=>a.id-b.id)
  }
}
export function assignCue(balls:Ball[],point:Point):Ball[]{
  const next=balls.reduce<Ball|undefined>((best,b)=>!best || distance(b,point)<distance(best,point)?b:best,undefined)
  if(!next || next.id===0 || distance(next,point)>45) return balls
  const old=balls.find(b=>b.id===0), id=next.id
  next.id=0;next.label=ballLabel(0)
  if(old){old.id=id;old.label=ballLabel(id)}
  return balls.sort((a,b)=>a.id-b.id)
}
