// Postes, señales, bolardos y canecas del andén (arborizacion.js) para la gente que camina: los rodea al elegir su línea
// y no se para dentro. Carros y jugador siguen pasando como siempre.
const {floor}=Math
const casillas=new Map(),clave=(x,z)=>floor(x/8)*65536+floor(z/8),RADIO=.16,MAYOR=.6
export const cambios=[] // sectores que estrenaron postes y cuyas rutas hay que revisar
/** Pone los postes de un sector y devuelve cómo quitarlos. */
export function ponerPostes(lista){
 const mios=lista.map(([x,z,r=RADIO])=>({x,z,r}))
 for(const p of mios){const k=clave(p.x,p.z),l=casillas.get(k);if(l)l.push(p);else casillas.set(k,[p])}
 if(mios.length)cambios.push(mios)
 return ()=>{
  for(const p of mios.splice(0)){
   const k=clave(p.x,p.z),l=casillas.get(k),i=l?.indexOf(p)??-1
   if(i>=0)l.splice(i,1)
   if(l&&!l.length)casillas.delete(k)
  }
 }
}
export function tocaPoste(x,z,r){
 const R=r+MAYOR
 for(let i=floor((x-R)/8);i<=floor((x+R)/8);i++)for(let j=floor((z-R)/8);j<=floor((z+R)/8);j++){
  const l=casillas.get(i*65536+j)
  if(l)for(const p of l)if((p.x-x)**2+(p.z-z)**2<(r+p.r)**2)return true
 }
 return false
}
