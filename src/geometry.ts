export type Point = {x: number; y: number}
export type Ball = Point & {id: number; color: string; label: string}
export type Shot = {target: Ball; cue: Ball; pocket: Point; pocketIndex: number; ghost: Point; cut: number; power: number; cost: number}
export const W = 1000, H = 500, R = 13
export const pockets: Point[] = [{x:0,y:0},{x:500,y:0},{x:1000,y:0},{x:0,y:500},{x:500,y:500},{x:1000,y:500}]
export const pocketNames = ['Левая верхняя','Средняя верхняя','Правая верхняя','Левая нижняя','Средняя нижняя','Правая нижняя']
export const colorMap: Record<number,string> = {0:'#f1f0e5',1:'#ecc22f',2:'#2776d7',3:'#cf3c38',4:'#9154bb',5:'#ed823a',6:'#438758',7:'#9e4030',8:'#242726'}
export const ballLabel = (id: number) => id === 0 ? 'Биток' : 'Шар ' + id
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
export function segmentDistance(p:Point,a:Point,b:Point) {
  const dx=b.x-a.x, dy=b.y-a.y
  const k=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy || 1)))
  return distance(p,{x:a.x+dx*k,y:a.y+dy*k})
}
export function getShots(balls: Ball[], targetId: number | null = null) {
  const cue=balls.find(b=>b.id===0)
  const shots: Shot[]=[]
  if(!cue) return shots
  for(const target of balls){
    if(target.id===0 || (targetId!==null && target.id!==targetId)) continue
    const obstacles=balls.filter(b=>b.id!==target.id && b.id!==0)
    for(const [pocketIndex,pocket] of pockets.entries()){
      const travel=distance(target,pocket)
      if(travel<R) continue
      const ux=(pocket.x-target.x)/travel, uy=(pocket.y-target.y)/travel
      const ghost={x:target.x-2*R*ux,y:target.y-2*R*uy}
      if(ghost.x<R || ghost.y<R || ghost.x>W-R || ghost.y>H-R) continue
      const approach=distance(cue,ghost)
      if(approach<R/2) continue
      const cosine=((ghost.x-cue.x)*ux+(ghost.y-cue.y)*uy)/approach
      const cut=Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI
      if(cut>72 || obstacles.some(b=>segmentDistance(b,cue,ghost)<2*R+2 || segmentDistance(b,target,pocket)<2*R+2)) continue
      const cost=cut*8+travel*.62+approach*.4
      const power=Math.max(15,Math.min(95,Math.round((approach+travel*1.1)/(17*Math.max(.42,cosine)))))
      shots.push({target,cue,pocket,pocketIndex,ghost,cut,power,cost})
    }
  }
  return shots.sort((a,b)=>a.cost-b.cost)
}
function ball(id:number,x:number,y:number):Ball{return {id,x,y,color:colorMap[id],label:ballLabel(id)}}
export function firstLayout():Ball[]{
  return [ball(0,268,330),ball(1,641,202),ball(2,302,115),ball(3,465,400),ball(4,795,344),ball(8,145,270)]
}
export function randomLayout():Ball[]{
  for(let attempt=0;attempt<60;attempt++){
    const balls:Ball[]=[]
    for(const id of [0,1,2,3,4,8]){
      let next:Ball
      do {next=ball(id,55+Math.random()*890,53+Math.random()*394)} while(balls.some(b=>distance(b,next)<88))
      balls.push(next)
    }
    if(getShots(balls).length) return balls
  }
  return firstLayout()
}
