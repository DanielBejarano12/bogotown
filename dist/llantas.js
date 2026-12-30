// Llantas pinchadas de un tiro: a cuál le entró, cuánto aire le queda y qué tan mal rueda el carro. Aquí no se importa nada.
// c.llantas (Vector4 que ya lee el material de las ruedas en cars.js) guarda de 0, inflada, a 1, en el rin:
// x delantera izquierda, y delantera derecha, z trasera izquierda, w trasera derecha.
const {abs,hypot,max,min}=Math
const EJES=['x','y','z','w'],DEPORTIVO={x:.806,y:.357,z:-1.1553,w:1.4963},COMUN={x:.78,y:.33,z:-1.39,w:1.37}
export const medidas=c=>c.sport?DEPORTIVO:c.dimensiones??COMUN
/** Llanta que cruza el segmento, en coordenadas del carro (el frente es −z), o -1. */
export function llantaEn(c,o,v){
 const {x:via,y:R,z:del,w:tras}=medidas(c);let mejor=-1,t0=Infinity
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,zc=i<2?del:tras
  const prueba=(t,f)=>{if(t>=0&&t<=1&&t<t0&&f(o.x+v.x*t,o.y+v.y*t,o.z+v.z*t)){t0=t;mejor=i}}
  // Por el costado se ve el disco entero; por delante o por detrás, sólo lo que asoma bajo el parachoques.
  if(v.x*s<0)prueba((s*(via+.11)-o.x)/v.x,(x,y,z)=>y>-.06&&hypot(y-R,z-zc)<R*1.1)
  if(abs(v.z)>1e-6){const g=v.z>0?-1:1;prueba((zc+g*R*.8-o.z)/v.z,(x,y)=>y>-.06&&y<R*1.05&&abs(x-s*via)<.15)}
 }
 return mejor
}
export function pinchar(c,i,Vector){
 if(c.ride||c.tm||c.avion||i<0)return false
 c.llantas??=new Vector(0,0,0,0);c.pinchadas??=[0,0,0,0]
 if(c.pinchadas[i])return false
 c.pinchadas[i]=1;return true
}
export function inflar(c){if(c.pinchadas){c.pinchadas=null;c.llantas?.set(0,0,0,0)}}
/** Suelta el aire en segundo y medio. true mientras el carro sigue bajando. */
export function desinflar(c,dt){
 if(!c.pinchadas)return false
 let baja=false
 for(let i=0;i<4;i++){const e=EJES[i],v=c.llantas[e];if(c.pinchadas[i]&&v<1){c.llantas[e]=min(1,v+max(.004,dt/1.3));baja=true}}
 return baja
}
