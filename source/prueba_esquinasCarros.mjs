// node source/prueba_esquinasCarros.mjs
// A pie se pasa junto a la esquina de un carro sin quedar trabado. Entre carros la medida no cambia.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const codigo=readFileSync(new URL('../dist/espacio.js',import.meta.url),'utf8')
const tomar=(desde,hasta)=>{const i=codigo.indexOf(desde),j=codigo.indexOf(hasta,i);assert.ok(i>=0&&j>i,desde);return codigo.slice(i,j).replace('export ','')}
const {sin,cos,abs,hypot,PI}=Math
const tocaAuto=new Function('abs','cos','sin',tomar('function alcanceAuto','// Una consulta de andén')+tomar('const PERSONA','export function bloqueo')+'\nreturn tocaAuto')(abs,cos,sin)
const enCuadro=(q,x,z,r)=>{
 const dx=x-q.x,dz=z-q.z,u=cos(q.a),v=sin(q.a),m=q.contorno
 return abs(dx*u+dz*v)<m.ancho+r&&abs(dx*v-dz*u+m.centro)<m.largo+r
}
const PIE=.29 // el radio con que camina el jugador en control.js

// Caso real: en la Avenida Carrera 9, entre una van y una camioneta atravesadas en un cruce.
const van={x:-2533.84,z:-10166.66,a:1.39,contorno:{ancho:1.00425,largo:2.575,centro:.032}}
const camioneta={x:-2530.09,z:-10161.95,a:-.32,contorno:{ancho:.9845,largo:2.6625,centro:.109}}
const carros=[van,camioneta],choca=(x,z)=>carros.some(q=>tocaAuto(q,x,z,PIE))
for(const a of [.4,.6,.78,.9,1.1]){
 // Los mismos dos pasos por eje de control.js, a 1,7 m/s y 60 cuadros.
 let x=-2532.15,z=-10164.106
 const u=sin(a)*1.7/60,v=-cos(a)*1.7/60,x0=x,z0=z
 for(let i=0;i<240;i++){
  const hx=choca(x+u,z);if(!hx)x+=u
  if(!choca(x,z+v))z+=v
  assert.ok(!choca(x,z),'nunca queda metido en un carro')
 }
 assert.ok(hypot(x-x0,z-z0)>4,'con rumbo '+a+' sale del hueco: '+hypot(x-x0,z-z0).toFixed(2)+' m')
}

// Alrededor de un carro, en cualquier rumbo: de frente y de costado mide lo de siempre; sólo cambian las esquinas.
let esquinas=0
for(const a of [0,.7,PI/2,-2.3]){
 const q={x:40,z:-70,a,contorno:camioneta.contorno},u=cos(a),v=sin(a),{ancho,largo,centro}=q.contorno
 for(let l=-1.6;l<=1.6;l+=.043)for(let f=-3.4;f<=3.4;f+=.047){
  const x=q.x+l*u+f*v,z=q.z+l*v-f*u,lado=abs(l)-ancho,punta=abs(f+centro)-largo
  for(const r of [0,.12,PIE,.33,.42]){
   const hoy=tocaAuto(q,x,z,r),antes=enCuadro(q,x,z,r)
   if(hoy===antes)continue
   assert.ok(antes&&lado>0&&punta>0&&hypot(lado,punta)>=r-1e-9,'sólo suelta donde no hay contacto')
   esquinas++
  }
  // Los radios con que se tantean los carros.
  for(const r of [.85,.91,.98,1.26])assert.equal(tocaAuto(q,x,z,r),enCuadro(q,x,z,r),'entre carros mide igual')
 }
}
assert.ok(esquinas>0)
console.log('esquinas de los carros: a pie se rodean, y entre carros miden lo mismo')
