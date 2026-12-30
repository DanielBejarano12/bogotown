// Pasos a nivel con el tren encima o por llegar. Los llena trenNovena.js; los miran los carros, las motos y las
// bicicletas (movilidad.js) y la gente de a pie (vida.js). Sin tren cerca la lista está vacía y no cuesta nada.
// Cada paso: centro (x,z), rumbo de la vía (u,v), `semi`, medio ancho del cruce a lo largo de la vía, y `cerrado`.
const {abs}=Math
export const pasosTren=[]
const RAYA=4.2 // de los rieles a la trompa del que espera: antes del brazo de la talanquera
// Metros que le faltan a quien va hacia (u,v) para llegar a la raya de un paso cerrado; con `todos`, también si está abierto.
export const LIBRE=6.4 // de la raya a donde ya no estorba la cola, al otro lado
export function esperaTren(x,z,u,v,largo,todos=false){
 let d=Infinity
 for(const c of pasosTren){
  if(!c.cerrado&&!todos)continue
  const nx=-c.v,nz=c.u,de=u*nx+v*nz
  if(abs(de)<.5)continue
  const f=((c.x-x)*nx+(c.z-z)*nz)/de
  if(f<=0||f>70||abs((x+u*f-c.x)*c.u+(z+v*f-c.z)*c.v)>c.semi)continue
  const falta=f-RAYA/abs(de)-largo
  if(falta>-.55&&falta<d)d=falta
 }
 return d
}
// Quien va de (x,z) a (X,Z) entraría a los rieles. El que ya está adentro sigue y sale.
export function entraAlTren(x,z,X,Z){
 for(const c of pasosTren){
  if(!c.cerrado||abs((x-c.x)*c.u+(z-c.z)*c.v)>c.semi+8)continue
  const a=abs((z-c.z)*c.u-(x-c.x)*c.v),b=abs((Z-c.z)*c.u-(X-c.x)*c.v)
  if(a>2.1&&b<3.3&&b<a)return true
 }
 return false
}
