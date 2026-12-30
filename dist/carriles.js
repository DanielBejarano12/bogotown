// Comprueba las rutas al formarlas. Una persona puede atravesar la
// ciclorruta, pero debe caminar en paralelo por la franja peatonal.
export const ciclorrutas=new Map() // las líneas enteras de cada celda, para las bicicletas (al final)
export function carriles(){
 const celdas=new Map(),tramos=new Map(),clave=(x,z)=>Math.floor(x/32)*2048+Math.floor(z/32)
 function retirar(id){
  ciclorrutas.delete(id)
  const refs=celdas.get(id)
  if(!refs)return
  for(const [k,s] of refs){
   const lista=tramos.get(k)
   lista.delete(s)
   if(!lista.size)tramos.delete(k)
  }
  celdas.delete(id)
 }
 function registrar(id,zonas){
  retirar(id)
  const indices=[],lineas=zonas.filter(([tipo,r])=>tipo===7&&r.length>1).map(([,r])=>r)
  if(lineas.length)ciclorrutas.set(id,lineas)
  for(const [tipo,r] of zonas)if(tipo===7)for(let i=1;i<r.length;i++){
   const [x,z]=r[i-1],[a,b]=r[i],dx=a-x,dz=b-z,d2=dx*dx+dz*dz
   if(!d2)continue
   const s={x,z,dx,dz,d2}
   for(let j=Math.floor((Math.min(x,a)-1.6)/32);j<=Math.floor((Math.max(x,a)+1.6)/32);j++)
   for(let k=Math.floor((Math.min(z,b)-1.6)/32);k<=Math.floor((Math.max(z,b)+1.6)/32);k++){
    const indice=j*2048+k
    if(!tramos.has(indice))tramos.set(indice,new Set())
    tramos.get(indice).add(s)
    indices.push([indice,s])
   }
  }
  if(indices.length)celdas.set(id,indices)
 }
 function paralelo(x,z,u,v){
  const lista=tramos.get(clave(x,z))
  if(lista)for(const s of lista){
   const dot=u*s.dx+v*s.dz
   if(dot*dot<s.d2*.5)continue
   const X=x-s.x,Z=z-s.z,t=Math.max(0,Math.min(1,(X*s.dx+Z*s.dz)/s.d2))
   if((X-t*s.dx)**2+(Z-t*s.dz)**2<1.52**2)return true
  }
  return false
 }
 return {registrar,retirar,paralelo}
}

// Conservar la línea original siempre que esté despejada. Sólo en caso de
// conflicto probar los otros dos márgenes del mismo andén de 2,57 m.
export function rutaPeatonal(x,z,u,v,a,b,ancho,bloqueo,paralelo){
 const ruta={A:x-v*ancho,B:z+u*ancho,start:a,fin:a,ancho}
 let conflicto=false
 for(let k=0;k<3;k++){
  if(k&&!conflicto)break
  const d=k===0?ancho:k===1?2.11:.57
  const A=x-v*d,B=z+u*d
  let libre=a
  for(let t=a;t<=b;t+=.57){
   const X=A+t*u,Z=B+t*v
   if(paralelo(X,Z,u,v)){libre=t+.57;conflicto=true;continue}
   if(bloqueo(X,Z,.36,null,false))libre=t+.57
   if(t-libre>ruta.fin-ruta.start){
    ruta.A=A;ruta.B=B;ruta.start=libre;ruta.fin=t;ruta.ancho=d
   }
  }
  if(ruta.fin-ruta.start>b-a-.58)break
 }
 return ruta
}
// Bicicletas del tráfico por las ciclorrutas del mapa. Recorren la franja por su derecha, dan la vuelta donde acaba y
// frenan como las demás (rodantes.js). La ruta es un circuito: ida, media vuelta y regreso.
const {hypot,atan2,min,max,PI,sin,cos}=Math
const DERECHA=.52,MINIMO=70,MAXIMO=520
// Más de la mitad la prefiere; el resto sigue por la calzada.
export const prefiereCiclorruta=q=>q.tipo==='bike'&&(q.turno*7+3)%5<3
// Une tramos que se tocan por la punta y siguen en el mismo sentido.
export function encadenar(lineas,k){
 const usadas=new Set([k]);let l=lineas[k].slice(),largo=medir(l)
 for(let lado=0;lado<2;lado++){
  for(let sigue=true;sigue&&largo<MAXIMO;){
   sigue=false
   const f=l.at(-1),a=l.at(-2),u=f[0]-a[0],v=f[1]-a[1]
   for(const [i,r] of lineas.entries()){
    if(usadas.has(i))continue
    const alDerecho=hypot(r[0][0]-f[0],r[0][1]-f[1])<2
    if(!alDerecho&&hypot(r.at(-1)[0]-f[0],r.at(-1)[1]-f[1])>=2)continue
    const n=alDerecho?r:r.slice().reverse(),U=n[1][0]-n[0][0],V=n[1][1]-n[0][1]
    if(u*U+v*V<.3*hypot(u,v)*hypot(U,V))continue
    usadas.add(i);l.push(...n.slice(1));largo+=medir(n);sigue=true;break
   }
  }
  l.reverse()
 }
 return l
}
const medir=l=>{let s=0;for(let i=1;i<l.length;i++)s+=hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);return s}
export function circuito(eje){
 // Sin puntos repetidos: cada uno necesita su normal.
 const l=eje.filter((p,i)=>!i||hypot(p[0]-eje[i-1][0],p[1]-eje[i-1][1])>.05)
 if(l.length<2||medir(l)<MINIMO)return null
 const pts=[]
 for(const r of [l,l.slice().reverse()]){
  for(let i=0;i<r.length;i++){
   const a=r[max(0,i-1)],b=r[min(r.length-1,i+1)],n=hypot(b[0]-a[0],b[1]-a[1])||1
   pts.push([r[i][0]-(b[1]-a[1])/n*DERECHA,r[i][1]+(b[0]-a[0])/n*DERECHA])
  }
  // Media vuelta por fuera del último punto.
  const [x,z]=r.at(-1),[X,Z]=r.at(-2),g=atan2(z-Z,x-X)
  for(const k of [.33,.67]){const h=g+PI/2-PI*k;pts.push([x+cos(h)*DERECHA,z+sin(h)*DERECHA])}
 }
 pts.push(pts[0])
 const acum=[0];for(let i=1;i<pts.length;i++)acum.push(acum[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
 return {pts,acum,l:acum.at(-1),vuelta:medir(l),i:0}
}
export function punto(c,d){
 d=((d%c.l)+c.l)%c.l
 if(c.acum[c.i]>d)c.i=0
 while(c.i<c.pts.length-2&&c.acum[c.i+1]<=d)c.i++
 const a=c.pts[c.i],b=c.pts[c.i+1],t=(d-c.acum[c.i])/((c.acum[c.i+1]-c.acum[c.i])||1)
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}
export function muestraCiclo(q,d){
 // Entre las dos ruedas, para que las curvas salgan redondas.
 const c=q.ruta,[x,z]=punto(c,d-.8),[X,Z]=punto(c,d+.8)
 q.X=(x+X)/2;q.Z=(z+Z)/2
 if(hypot(X-x,Z-z)>.05)q.A=atan2(X-x,z-Z)
 q.minimo=-.2;q.maximo=.2;q.lado=0
 return true
}
// Despacio al dar la vuelta.
export function topeCiclo(q){
 const c=q.ruta,d=((q.d%c.l)+c.l)%c.l,falta=min(...[c.l/2,c.l].map(m=>m-d).filter(f=>f>-1.5),d<2?0:Infinity)
 return max(1.4,min(7,1.4+max(0,falta-1.5)*.7))
}
export function rutaCiclo(q,p,inicial,enVista){
 const lineas=[]
 for(const l of ciclorrutas.values())for(const r of l)if(r.length>1&&r.some(([x,z])=>hypot(x-p.x,z-p.z)<230))lineas.push(r)
 if(!lineas.length)return false
 const n=q.intentoCiclo=(q.intentoCiclo??q.turno)+1
 const c=circuito(encadenar(lineas,n*5%lineas.length));if(!c)return false
 for(let k=0;k<8;k++){
  const d=c.l*((n*.381+k*.618)%1),[x,z]=punto(c,d),e=hypot(x-p.x,z-p.z)
  if(e<(inicial?16:35)||e>222||!inicial&&e<165&&enVista(x,z,p))continue
  q.ruta=c;q.d=d;q.origenLigero=null
  return muestraCiclo(q,d)
 }
 return false
}
