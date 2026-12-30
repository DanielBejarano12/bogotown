// Carrilera de la Carrera 9 con su paso a nivel en la 192, y las torres de esa esquina: la vía cabe en el separador,
// nada queda sobre las calzadas, el cruce se pasa a ras y las torres reemplazan al predio macizo.
//   node source/prueba_carrileraNovena.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url)
const T=await import('../dist/three.module.min.js'),V=await import('../dist/carrileraNovena.js'),K=await import('../dist/torresKepler.js'),{dentro}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8')
for(const [n,l] of [['carrileraNovena',V.celdasCarrilera],['torresKepler',K.celdasKepler]]){
 const c=sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+n+"\\.js'\\)"))?.[1].split(' ')
 assert.deepEqual([...l].sort(),c?.sort(),'celdas de '+n+' en sedes.js')
}
const leer=async id=>{for(const c of ['urbana/','','norte/'])try{return JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))))}catch{}throw Error('falta '+id)}
const vias=[],predios=[],datos={}
for(const id of V.celdasCarrilera){
 const d=datos[id]=await leer(id)
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 for(const p of d[2])p[1]=p[1].map(q=>[q[0]/10,q[1]/10])
 for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
}
// Dos veces lo mismo no cambia nada, y no quedan árboles sobre la vía ni en la caseta.
for(const [id,d] of Object.entries(datos)){
 for(const m of [V,K])m.arboladoOnce(id,d)
 const una=JSON.stringify(d);for(const m of [V,K])m.arboladoOnce(id,d);assert.equal(JSON.stringify(d),una,'idempotente '+id)
 for(const p of d[3])assert.ok(V.aVia(p)>2.6&&!dentro(V.caseta,p[0],p[1]),'árbol estorbando en '+p)
 predios.push(...d[1])
}
// Los postes van en orden y a menos de sesenta metros, y ninguna ciclorruta de la esquina sale a la calzada.
assert.equal(V.postes.length,9);for(let i=1;i<9;i++)assert.ok(Math.hypot(V.postes[i].p[0]-V.postes[i-1].p[0],V.postes[i].p[1]-V.postes[i-1].p[1])<60)
const ciclo=datos[V.ciclorruta.celda][2].find(([t,r])=>t===7&&Math.hypot(r[0][0]-V.ciclorruta.a[0],r[0][1]-V.ciclorruta.a[1])<.1)
assert.ok(ciclo,'cambió el inicio de la ciclorruta')
const holgura=p=>vias.reduce((m,[a,b,w,n])=>{const h=V.aTramo(p,a,b)-w;return h<m[0]?[h,n]:m},[Infinity])
assert.ok(holgura(ciclo[1][0])[0]>2.5,'ciclorruta sobre la calzada')
// La vía corre entera, sin saltos, y sólo pisa calzada en el cruce.
for(const [i,s] of V.pasos.entries()){
 if(i)assert.ok(Math.hypot(s.a[0]-V.pasos[i-1].b[0],s.a[1]-V.pasos[i-1].b[1])<.01,'salto en la vía')
 const c=[(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2],[h,n]=holgura(c)
 if(!s.losa)assert.ok(h>1.35,'riel sobre '+n+' en '+c)
 for(const p of predios)assert.ok(!dentro(p[3],...c),'riel bajo el predio '+p[0])
}
assert.ok(V.pasos.some(s=>s.losa),'la 192 se cruza sin losa')
// Señales, talanqueras, caseta y cerca: fuera de las calzadas y de los rieles.
for(const p of [...V.senales.map(s=>s.p),...V.postes.map(s=>s.p),...V.talanqueras.map(s=>s.p),...V.caseta,...V.cerca]){
 const [h,n]=holgura(p);assert.ok(h>.3,'pieza a '+h.toFixed(2)+' m de '+n+' en '+p);assert.ok(V.aVia(p)>1.7,'pieza sobre los rieles '+p)
}
// Los choques son de las piezas y ninguno atraviesa la vía ni la 192.
const choques=[];for(const id of V.celdasCarrilera)V.obstaculosFerroviarios(id,(...r)=>choques.push(r))
assert.equal(choques.length,V.postes.length+V.senales.length+V.talanqueras.length+1+V.cerca.length-1)
for(const [x,z,w,d,g] of choques)for(const s of [-.5,0,.5])for(const q of [-.5,.5]){
 const p=[x+Math.cos(g)*w*s-Math.sin(g)*d*q,z+Math.sin(g)*w*s+Math.cos(g)*d*q]
 assert.ok(V.aVia(p)>1.5&&holgura(p)[0]>0,'choque sobre el paso en '+p)
}
// Las torres: el predio macizo ya no está, sus huellas no se enciman y no salen a la calle.
assert.ok(!predios.some(p=>p[0]===K.original),'sigue el predio macizo')
for(const [id,r] of Object.entries(K.predios))if(r){
 const p=predios.find(p=>p[0]===+id);assert.ok(p,'falta la huella '+id)
 for(const q of r)assert.ok(holgura(q)[0]>1,'torre sobre la calzada '+q)
 assert.equal(p[1],id in K.torres?12:K.plataforma[id][0])
}
// Los locales van en fila, sin encimarse, y caben en el frente de la 192 antes del portón.
for(const [i,[u,v]] of K.negocios.entries()){assert.ok(v-u>2&&v<39.3,'local '+i);if(i)assert.ok(u>=K.negocios[i-1][1],'locales encimados '+i)}
const peso=[];for(const n of [0,1,2]){
 let c=0,alto=0;const b={face(m,p){assert.ok(p.length===3||p.length===4);assert.ok(p.flat().every(Number.isFinite),m);c+=p.length-2;alto=Math.max(alto,...p.map(q=>q[1]))},rod(m,q,a,z,r,s,l=6){assert.ok([...a,...z].every(Number.isFinite));c+=2*l}}
 for(const id of V.celdasCarrilera)for(const m of [V,K])for(const _ of m.dibujar(b,{id},n,datos[id],()=>0,T));
 peso.push(c);assert.ok(alto>30&&alto<38,'alto '+alto)
}
assert.ok(peso[0]<2200&&peso[2]<14000,'peso '+peso)
console.log('Carrilera de la Novena: '+V.pasos.length+' tramos, '+choques.length+' choques, triángulos por nivel '+peso.join(' / '))
