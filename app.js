const $=id=>document.getElementById(id), yr=r=>+r[0].slice(0,4);
const years=[...new Set(DATA.map(yr))];
for(const id of ['from','to']) years.forEach(y=>$(id).add(new Option(y,y)));
$('from').value=years.includes(2000)?2000:years[0]; $('to').value=years.at(-1);
const count=(a,f)=>a.reduce((m,r)=>(m[f(r)]=(m[f(r)]||0)+1,m),{});
function ctx(id){const c=$(id),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.font='15px system-ui';return[x,c.width,c.height]}

const HITS={}, CHARTS={}, hover={}, sel={}, CUR={};let drill=null;
const fmt=n=>n.toLocaleString('id');
const tip=document.createElement('div'); tip.className='tip'; tip.hidden=true; document.body.appendChild(tip);
function showTip(e,h){
 if(!h){tip.hidden=true;return}
 tip.innerHTML=h.tip.map((t,i)=>i?`<div>${t}</div>`:`<strong>${t}</strong>`).join('');
 tip.hidden=false;
 const pad=14,r=tip.getBoundingClientRect();
 let left=e.clientX+pad, top=e.clientY+pad;
 if(left+r.width>innerWidth-8) left=e.clientX-r.width-pad;
 if(top+r.height>innerHeight-8) top=e.clientY-r.height-pad;
 tip.style.left=Math.max(4,left)+'px'; tip.style.top=Math.max(4,top)+'px';
}

const PBI={blue:'#118DFF',blueD:'#0B5CAD',orange:'#E66C37',orangeD:'#B84A1F',gray:'#605E5C',dark:'#252423',grid:'#E7E7E7',axis:'#C8C8C8'};
function niceAxis(max){
 if(!(max>0))return {top:1,step:1};
 const raw=max/5,mag=10**Math.floor(Math.log10(raw)),n=raw/mag;
 const step=(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*mag;
 return {top:Math.ceil(max/step)*step,step};
}
const tickFmt=v=>v>=1e6?(v/1e6).toLocaleString('id',{maximumFractionDigits:1}).replace('.',',')+' jt':v>=1e3?(v/1e3).toLocaleString('id',{maximumFractionDigits:1}).replace('.',',')+' rb':fmt(v);
function rbar(x,px,py,w,h,r){
 r=Math.min(r,w/2,h);x.beginPath();x.moveTo(px,py+h);x.lineTo(px,py+r);x.quadraticCurveTo(px,py,px+r,py);x.lineTo(px+w-r,py);x.quadraticCurveTo(px+w,py,px+w,py+r);x.lineTo(px+w,py+h);x.closePath();
}
function hbar(x,px,py,w,h,r){
 r=Math.min(r,h/2,w);x.beginPath();x.moveTo(px,py);x.lineTo(px+w-r,py);x.quadraticCurveTo(px+w,py,px+w,py+r);x.lineTo(px+w,py+h-r);x.quadraticCurveTo(px+w,py+h,px+w-r,py+h);x.lineTo(px,py+h);x.closePath();
}

function cols(id,labels,vals,opts={}){
 CHARTS[id]={labels,vals,opts};
 const[x,W,H]=ctx(id),n=vals.length;
 const P={l:46,r:10,t:22,b:30},pw=W-P.l-P.r,ph=H-P.t-P.b,baseY=H-P.b;
 const total=vals.reduce((a,b)=>a+b,0),hv=hover[id],sv=sel[id];
 const maxV=Math.max(...vals),ax=niceAxis(maxV),step=Math.max(1,Math.ceil(n/8));
 const band=pw/n,bw=Math.min(band*.62,52);
 x.font='12px system-ui,sans-serif';x.textBaseline='middle';
 for(let v=0;v<=ax.top+ax.step/1000;v+=ax.step){
  const gy=baseY-(v/ax.top)*ph;
  x.strokeStyle=v===0?PBI.axis:PBI.grid;x.lineWidth=1;
  x.beginPath();x.moveTo(P.l,gy);x.lineTo(W-P.r,gy);x.stroke();
  x.fillStyle=PBI.gray;x.textAlign='right';x.fillText(tickFmt(v),P.l-7,gy);
 }
 HITS[id]=[];
 if(n>=9){const mi=vals.indexOf(maxV);x.fillStyle=PBI.gray;x.textAlign='left';x.textBaseline='alphabetic';x.fillText('Tertinggi: '+fmt(maxV)+' ('+labels[mi]+')',P.l,13)}
 vals.forEach((v,i)=>{
  const h=(v/ax.top)*ph,bx=P.l+band*i+(band-bw)/2,by=baseY-h;
  const base=typeof opts.color==='function'?opts.color(i,labels[i]):(opts.color||PBI.blue);
  const col=hv===i?'#F2C811':sv===i?PBI.orange:base;
  if(h>0){x.fillStyle=col;rbar(x,bx,by,bw,h,3);x.fill()}
  if(n<9&&v>0){x.fillStyle=hv===i?PBI.blueD:PBI.dark;x.font='600 12px system-ui,sans-serif';x.textAlign='center';x.textBaseline='alphabetic';x.fillText(fmt(v),P.l+band*i+band/2,by-6)}
  if(n<9||i%step==0){x.fillStyle=hv===i?PBI.dark:PBI.gray;x.font='12px system-ui,sans-serif';x.textAlign='center';x.textBaseline='alphabetic';x.fillText(labels[i],P.l+band*i+band/2,H-9)}
  const pct=total?Math.round(v/total*100):0;
  const hint=typeof opts.hint==='function'?opts.hint(i,labels[i]):(opts.hint||'Klik untuk menandai');
  HITS[id].push({x:P.l+band*i,y:P.t,w:band,h:ph,i,label:labels[i],val:v,
   tip:[labels[i],`Jumlah gempa: ${fmt(v)}${total?` (${pct}%)`:''}`,hint]});
 });
}

const normX=lon=>(lon+180)/360,normY=lat=>{const s=Math.sin(lat*Math.PI/180);return .5-Math.log((1+s)/(1-s))/(4*Math.PI)};
DATA.forEach(r=>{r.x=normX(r[2]);r.y=normY(r[1])});
const MAPGEO=(()=>{
 const c=$('map'),W=c.width,H=c.height;
 const x0=normX(93),x1=normX(111),y0=normY(11),y1=normY(-8.5);
 const S=Math.min(W/(x1-x0),H/(y1-y0));
 return {W,H,S,OX:(W-(x1-x0)*S)/2-x0*S,OY:(H-(y1-y0)*S)/2-y0*S};
})();
const mv={k:1,x:0,y:0};
const TILE_CACHE=new Map();
let mapMode='sat';
const TILE_SRC={
 sat:{url:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,max:19},
 satLabels:{url:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`,max:13},
 street:{url:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,max:19}
};
const MAP_ATTR={
 sat:'Imagery © Esri, Maxar, Earthstar Geographics',
 street:'Map © Esri — World Street Map'
};
function clampMap(){
 const c=$('map'),W=c.width,H=c.height;
 mv.k=Math.max(1,Math.min(8,mv.k));
 mv.x=Math.max(W-W*mv.k,Math.min(0,mv.x));
 mv.y=Math.max(H-H*mv.k,Math.min(0,mv.y));
}
function mapBtn(){
 const atMin=mv.k<=1&&mv.x===0&&mv.y===0;
 $('zoom-in').disabled=mv.k>=8;$('zoom-out').disabled=mv.k<=1;$('zoom-reset').disabled=atMin;
}
let mapRaf=0;
function queueMap(){if(mapRaf)return;mapRaf=requestAnimationFrame(()=>{mapRaf=0;drawMap()})}
function zoomAt(f,cx,cy){
 const k2=Math.max(1,Math.min(8,mv.k*f)),r=k2/mv.k;
 mv.x=cx-(cx-mv.x)*r;mv.y=cy-(cy-mv.y)*r;mv.k=k2;clampMap();
 hover.map=undefined;showTip(null);mapRaf&&cancelAnimationFrame(mapRaf);mapRaf=0;drawMap();
}
function resetZoom(){mv.k=1;mv.x=0;mv.y=0;hover.map=undefined;showTip(null);mapRaf&&cancelAnimationFrame(mapRaf);mapRaf=0;drawMap()}
function drawTiles(x,W,H,T,cx,cy){
 const layers=mapMode==='sat'?[TILE_SRC.sat,TILE_SRC.satLabels]:[TILE_SRC.street];
 for(const L of layers){
  const z=Math.max(0,Math.min(L.max,Math.round(Math.log2(T/256)))),ts=T/2**z,n=2**z;
  const tx0=Math.max(0,Math.floor(-cx/ts)),tx1=Math.min(n-1,Math.floor((W-cx)/ts));
  const ty0=Math.max(0,Math.floor(-cy/ts)),ty1=Math.min(n-1,Math.floor((H-cy)/ts));
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
   const url=L.url(z,tx,ty);
   let img=TILE_CACHE.get(url);
   if(!img){img=new Image();img.onload=()=>queueMap();img.src=url;TILE_CACHE.set(url,img)}
   if(img.complete&&img.naturalWidth)x.drawImage(img,tx*ts+cx,ty*ts+cy,ts+.5,ts+.5);
  }
 }
}
function drawMap(){
 const d=CUR.d,[x,W,H]=ctx('map'),G=MAPGEO,k=mv.k;
 const T=G.S*k,cx=G.OX*k+mv.x,cy=G.OY*k+mv.y;
 const X=lon=>normX(lon)*T+cx,Y=lat=>normY(lat)*T+cy;
 x.fillStyle='#dcebed';x.fillRect(0,0,W,H);
 drawTiles(x,W,H,T,cx,cy);
 const lbl=(t,px,py)=>{x.strokeStyle='rgba(0,0,0,.65)';x.lineWidth=3;x.strokeText(t,px,py);x.fillStyle='#fff';x.fillText(t,px,py)};
 x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=.5;
 for(let g=95;g<=110;g+=5){const p=X(g);if(p<-60||p>W+60)continue;x.beginPath();x.moveTo(p,0);x.lineTo(p,H);x.stroke()}
 for(let g=-5;g<=10;g+=5){const p=Y(g);if(p<-30||p>H+30)continue;x.beginPath();x.moveTo(0,p);x.lineTo(W,p);x.stroke()}
 for(let g=95;g<=110;g+=5){const p=X(g);if(p<-60||p>W+60)continue;lbl(g+'° BT',p+3,H-6)}
 for(let g=-5;g<=10;g+=5){const p=Y(g);if(p<-30||p>H+30)continue;lbl(g+'°',4,p-3)}
 x.lineWidth=1;
 HITS.map=[];
 x.globalAlpha=.85;
 d.forEach((r,i)=>{
  const px=r.x*T+cx,py=r.y*T+cy,rad=(1+Math.max(0,r[4]-3.5)**1.6)*(1+Math.log2(k)*.35);
  if(px<-30||px>W+30||py<-30||py>H+30){HITS.map[i]=null;return}
  x.fillStyle=r[3]<70?'#FF7A33':r[3]<=300?'#FFC857':'#35A7FF';
  x.beginPath();x.arc(px,py,rad,0,7);x.fill();
  HITS.map[i]={x:px,y:py,r:rad,i,tip:[`M${r[4].toFixed(1)} · ${r[0]}`,`Kedalaman: ${r[3]} km`,`Lokasi: ${r[5]}`,'Klik untuk menandai']};
 });
 x.globalAlpha=1;
 const hi=hover.map??sel.map,h=hi!=null?HITS.map[hi]:null;
 if(h){x.strokeStyle=hover.map!=null?'#ffffff':'#ffd23f';x.lineWidth=2.5;x.beginPath();x.arc(h.x,h.y,h.r+4,0,7);x.stroke();x.lineWidth=1}
 mapBtn();
}
function setMapMode(m){
 mapMode=m;
 $('lyr-sat').classList.toggle('on',m==='sat');
 $('lyr-street').classList.toggle('on',m==='street');
 $('map-attr').textContent=MAP_ATTR[m];
 hover.map=undefined;showTip(null);queueMap();
}
$('lyr-sat').onclick=()=>setMapMode('sat');
$('lyr-street').onclick=()=>setMapMode('street');
$('map-attr').textContent=MAP_ATTR.sat;

function drawTop(){
 const t=CUR.top||[],[y,w,H]=ctx('top'),total=t.reduce((a,b)=>a+b[1],0),hv=hover.top,sv=sel.top;
 HITS.top=[];
 const left=136,right=44,plotW=w-left-right,maxV=t[0]?t[0][1]:1;
 const row=t.length?Math.min(29,(H-10)/t.length):29,bh=Math.min(18,row-9),y0=8;
 y.font='12px system-ui,sans-serif';
 for(let k=1;k<=4;k++){const gx=left+plotW*k/4;y.strokeStyle=PBI.grid;y.lineWidth=1;y.beginPath();y.moveTo(gx,4);y.lineTo(gx,y0+t.length*row+2);y.stroke()}
 y.strokeStyle=PBI.axis;y.beginPath();y.moveTo(left,4);y.lineTo(left,y0+t.length*row+2);y.stroke();
 y.textBaseline='middle';
 t.forEach(([k,v],i)=>{
  const cyy=y0+i*row+row/2,bw=Math.max(1,v/maxV*plotW);
  const base=i===0?PBI.orange:PBI.blue,col=hv===i?'#F2C811':sv===i?PBI.orange:base;
  y.fillStyle=col;hbar(y,left,cyy-bh/2,bw,bh,2);y.fill();
  y.font='12px system-ui,sans-serif';y.fillStyle=hv===i?PBI.dark:PBI.gray;y.textAlign='right';y.fillText(k,left-8,cyy);
  y.fillStyle=PBI.dark;y.textAlign='left';y.font='600 12px system-ui,sans-serif';y.fillText(fmt(v),left+bw+6,cyy);
  const pct=total?Math.round(v/total*100):0;
  HITS.top.push({x:0,y:y0+i*row,w,h:row,i,tip:[k,`Jumlah gempa: ${fmt(v)} (${pct}%)`,'Klik untuk menandai']});
 });
 y.textBaseline='alphabetic';
}

function redraw(id){
 if(id==='map')return drawMap();
 if(id==='top')return drawTop();
 const c=CHARTS[id];if(c)cols(id,c.labels,c.vals,c.opts);
}
function hitAt(id,x,y){
 if(id==='map'){
  let best=null,bd=1e9;
  for(const h of HITS.map||[]){
   if(!h)continue;
   const rr=Math.max(h.r+5,9),dx=h.x-x,dy=h.y-y,d2=dx*dx+dy*dy;
   if(d2<=rr*rr&&d2<bd){bd=d2;best=h}
  }
  return best;
 }
 for(const h of HITS[id]||[])if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)return h;
 return null;
}
function local(e,c){const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
let mapDrag=null,mapDragged=false;
for(const id of ['map','year','mags','deep','top']){
 const c=$(id),idle=id==='map'?'grab':'default';
 c.addEventListener('pointermove',e=>{
  if(id==='map'&&mapDrag&&mapDrag.moved)return;
  const{x,y}=local(e,c),h=hitAt(id,x,y),i=h?h.i:undefined;
  if(hover[id]!==i){hover[id]=i;redraw(id)}
  showTip(e,h);c.style.cursor=h?'pointer':idle;
 });
 c.addEventListener('pointerleave',()=>{
  if(hover[id]!==undefined){hover[id]=undefined;redraw(id)}
  showTip(null);c.style.cursor=idle;
 });
 c.addEventListener('click',e=>{
  if(id==='map'&&mapDragged)return;
  const{x,y}=local(e,c),h=hitAt(id,x,y);if(!h)return;
  if(id==='year'){
   if(drill&&h.label===drill.y){$('from').value=drill.a;$('to').value=drill.b;drill=null;draw();return}
   if(drill){drill.y=h.label;$('from').value=h.label;$('to').value=h.label;draw();return}
   const a=+$('from').value,b=+$('to').value;
   if(a===b)return;
   drill={y:h.label,a,b};$('from').value=h.label;$('to').value=h.label;draw();return;
  }
  sel[id]=sel[id]===h.i?undefined:h.i;redraw(id);
 });
}
const mc=$('map');
mc.addEventListener('pointerdown',e=>{
 if(e.button!==undefined&&e.button!==0)return;
 const r=mc.getBoundingClientRect();
 mapDrag={sx:e.clientX,sy:e.clientY,x:mv.x,y:mv.y,moved:false,id:e.pointerId,sc:mc.width/r.width};
 mapDragged=false;
 if(mc.setPointerCapture)mc.setPointerCapture(e.pointerId);
});
mc.addEventListener('pointermove',e=>{
 if(!mapDrag||e.pointerId!==mapDrag.id)return;
 const dx=(e.clientX-mapDrag.sx)*mapDrag.sc,dy=(e.clientY-mapDrag.sy)*mapDrag.sc;
 if(!mapDrag.moved&&Math.abs(dx)+Math.abs(dy)>3){mapDrag.moved=true;mapDragged=true}
 if(!mapDrag.moved)return;
 mv.x=mapDrag.x+dx;mv.y=mapDrag.y+dy;clampMap();
 hover.map=undefined;showTip(null);mc.style.cursor='grabbing';mapBtn();queueMap();
});
function endDrag(e){
 if(!mapDrag||e.pointerId!==mapDrag.id)return;
 const id=mapDrag.id;mapDrag=null;
 if(mc.hasPointerCapture&&mc.hasPointerCapture(id))mc.releasePointerCapture(id);
 mc.style.cursor='grab';
}
mc.addEventListener('pointerup',endDrag);
mc.addEventListener('pointercancel',endDrag);
mc.addEventListener('wheel',e=>{
 e.preventDefault();
 const{x,y}=local(e,mc);
 zoomAt(e.deltaY<0?1.25:0.8,x,y);
},{passive:false});
mc.addEventListener('dblclick',e=>{
 const{x,y}=local(e,mc);zoomAt(1.6,x,y);
});
$('zoom-in').onclick=()=>zoomAt(1.5,mc.width/2,mc.height/2);
$('zoom-out').onclick=()=>zoomAt(1/1.5,mc.width/2,mc.height/2);
$('zoom-reset').onclick=resetZoom;

function draw(){
 const a=+$('from').value,b=+$('to').value,m=+$('mag').value;
 const d=DATA.filter(r=>yr(r)>=a&&yr(r)<=b&&r[4]>=m),n=d.length;
 CUR.d=d;for(const k in hover)delete hover[k];for(const k in sel)delete sel[k];showTip(null);
 const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const fdate=s=>{const[y,mo,dd]=s.split('-');return `${+dd} ${MON[+mo-1]} ${y}`};
 const pct=x=>n?Math.round(x/n*100)+'%':'-';
 let maxR=null,sumMag=0,sumDep=0,maxDep=0,m6=0,shallow=0,mid=0,deepC=0;
 for(const r of d){if(!maxR||r[4]>maxR[4])maxR=r;sumMag+=r[4];sumDep+=r[3];if(r[3]>maxDep)maxDep=r[3];if(r[4]>=6)m6++;if(r[3]<70)shallow++;else if(r[3]<=300)mid++;else deepC++}
 const kpi=[
  ['Jumlah gempa',fmt(n),`Magnitudo ≥ ${m}`,'#118DFF'],
  ['Magnitudo tertinggi',maxR?maxR[4].toFixed(1):'-',maxR?`${fdate(maxR[0])} · ${maxR[5]}`:'-','#E66C37'],
  ['Gempa M6 ke atas',fmt(m6),`${pct(m6)} dari total`,'#118DFF'],
  ['Gempa dangkal (<70 km)',fmt(shallow),`${pct(shallow)} dari total`,'#E66C37'],
  ['Kedalaman rata-rata',n?Math.round(sumDep/n)+' km':'-',n?`Terdalam ${fmt(maxDep)} km`:'-','#118DFF'],
  ['Rata-rata magnitudo',n?(sumMag/n).toFixed(2):'-','Skala magnitudo','#E66C37']
 ];
 $('kpi').innerHTML=n?kpi.map(k=>`<div class="kpi-card" style="border-left-color:${k[3]}"><span class="kpi-label">${k[0]}</span><b>${k[1]}</b><small>${k[2]}</small></div>`).join(''):'<div class="kpi-empty">Tidak ada gempa pada filter ini. Perlebar rentang tahun atau turunkan magnitudo.</div>';
 drawMap();
 const baseA=drill?drill.a:a,baseB=drill?drill.b:b;
 const baseYs=years.filter(y=>y>=baseA&&y<=baseB);
 const baseD=drill?DATA.filter(r=>yr(r)>=baseA&&yr(r)<=baseB&&r[4]>=m):d;
 const cy=count(baseD,yr),yearVals=baseYs.map(y=>cy[y]||0);
 if(drill){const yi=baseYs.indexOf(drill.y);if(yi>=0)sel.year=yi}
 cols('year',baseYs,yearVals,{hint:i=>drill&&baseYs[i]===drill.y?`Klik untuk kembali ke rentang ${drill.a}–${drill.b}`:'Klik untuk memfilter tahun ini'});
 const magLabels=['< 5','5–5,9','6–6,9','7+'],magVals=[[0,5],[5,6],[6,7],[7,10]].map(([l,h])=>d.filter(r=>r[4]>=l&&r[4]<h).length);
 cols('mags',magLabels,magVals,{color:i=>['#8CC4FF','#118DFF','#E66C37','#B84A1F'][i]});
 const deepLabels=['Dangkal','Menengah','Dalam'],deepVals=[shallow,mid,deepC];
 cols('deep',deepLabels,deepVals,{color:i=>['#E66C37','#F4A582','#118DFF'][i]});
 CUR.top=Object.entries(count(d.filter(r=>r[5]!='Lainnya'),r=>r[5])).sort((p,q)=>q[1]-p[1]).slice(0,10);
 drawTop();

 $('sum-map').innerHTML=n?`Menampilkan <b>${fmt(n)}</b> gempa: <b>${fmt(shallow)}</b> dangkal, <b>${fmt(mid)}</b> menengah, <b>${fmt(deepC)}</b> dalam.${maxR?` Gempa terkuat <b>M${maxR[4].toFixed(1)}</b> pada ${fdate(maxR[0])} di ${maxR[5]}.`:''}`:'Tidak ada gempa pada filter ini.';
 if(baseD.length&&baseYs.length){
  let pY=baseYs[0],pV=cy[pY]||0,lY=baseYs[0],lV=pV;
  baseYs.forEach(y=>{const v=cy[y]||0;if(v>pV){pV=v;pY=y}if(v<lV){lV=v;lY=y}});
  const avg=(baseD.length/baseYs.length).toFixed(1).replace('.',',');
  const info=drill?`<b>Filter tahun ${drill.y}</b> aktif — klik batang tahun yang sama untuk kembali ke rentang ${drill.a}–${drill.b}. `:'';
  $('sum-year').innerHTML=info+`Gempa terbanyak terjadi pada <b>${pY}</b> (${fmt(pV)} kejadian), tersedikit <b>${lY}</b> (${fmt(lV)}). Rata-rata <b>${avg}</b> gempa per tahun.`;
 }else $('sum-year').textContent='Belum ada data untuk ditampilkan.';
 if(n){
  const mi=magVals.indexOf(Math.max(...magVals));
  $('sum-mags').innerHTML=`Kategori terbanyak adalah <b>${magLabels[mi]}</b> dengan ${fmt(magVals[mi])} gempa (${pct(magVals[mi])}). Gempa kuat M6 ke atas tercatat <b>${fmt(m6)}</b> kali (${pct(m6)}).`;
  const di=deepVals.indexOf(Math.max(...deepVals));
  $('sum-deep').innerHTML=`Paling banyak gempa <b>${deepLabels[di].toLowerCase()}</b>: ${fmt(deepVals[di])} kejadian (${pct(deepVals[di])}). Rincian: dangkal ${fmt(shallow)}, menengah ${fmt(mid)}, dalam ${fmt(deepC)}.`;
 }else{$('sum-mags').textContent='Belum ada data untuk ditampilkan.';$('sum-deep').textContent='Belum ada data untuk ditampilkan.'}
 const t=CUR.top;
 if(t.length){
  const sebut=t.slice(0,3).map(([k,v])=>`<b>${k}</b> (${fmt(v)})`).join(', ');
  const rest=t.length>3?`, serta ${t.length-3} lokasi lainnya`:'';
  $('sum-top').innerHTML=`Lokasi paling sering: ${sebut}${rest}. <b>${t[0][0]}</b> mencakup ${pct(t[0][1])} dari seluruh gempa pada filter.`;
 }else $('sum-top').textContent='Belum ada data lokasi acuan pada filter ini.';
}
for(const id of ['from','to'])$(id).onchange=()=>{drill=null;draw()};
$('mag').onchange=draw;
draw();
if('serviceWorker' in navigator&&location.protocol!='file:')navigator.serviceWorker.register('./sw.js');
