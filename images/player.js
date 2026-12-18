'use strict';
const el=id=>document.getElementById(id);
const metrics=[
 [[0],['Tilt'],'°','180° means upside down. At 0° the lid faces up. Tilt comes from the orientation of the simulated body.'],
 [[1,2],['Target','Encoder'],'°','The difference between the requested and measured angles is the tracking error. A stalled arm can fall far behind the target.'],
 [[4],['Command'],' N·m','The controller limits the requested torque using the motor speed. Negative torque acts in the opposite direction.'],
 [[3],['Arm speed'],'°/s','Positive values indicate extension. Negative values indicate retraction.'],
 [[5],['Local Z'],' m/s²','At rest, the accelerometer reads about −9.81 upside down and +9.81 upright. Impacts can cause much larger readings.']
];
let data,poses,i=92,timer,origin,key;
const colors=['#205d72','#b24229'];
function paint(){
 const [x,z,angle]=poses[Math.floor(i/4)];
 el('shell').setAttribute('transform','translate('+x+' '+z+') rotate('+angle+')');
 el('arm').setAttribute('transform','translate(-35 0) rotate('+data[i-i%4][2]+')');
 el('time').value=i;
 el('stamp').value=(i/100).toFixed(2)+' s';
 el('time').setAttribute('aria-valuetext',el('stamp').value);
 const [fields,names,unit]=metrics[el('measure').selectedIndex];
 el('readout').innerHTML=fields.map((f,n)=>'<span style="color:'+colors[n]+'">'+names[n]+' '+data[i][f].toFixed(f===4?3:1)+unit+'</span>').join(' &nbsp; ');
 el('cursor').setAttribute('transform','translate('+(66+598*i/399)+' 0)');
}
function chart(){
 const [fields,names,unit,note]=metrics[el('measure').selectedIndex];
 el('note').textContent=note;
 const values=data.flatMap(row=>fields.map(k=>row[k]));
 const hi=Math.max(.01,...values),lo=Math.min(0,...values);
 const y=v=>145-130*(v-lo)/(hi-lo);
 let g='';
 for(let n=0;n<3;n++){
  const v=lo+(hi-lo)*n/2;
  g+='<path stroke="#cbbda8" d="M66 '+y(v)+'h598"/><text x="58" y="'+(y(v)+6)+'" text-anchor="end">'+v.toFixed(hi-lo<3?2:0)+'</text>';
 }
 for(let n=0;n<=4;n++)g+='<text x="'+(66+149.5*n)+'" y="173" text-anchor="middle">'+n+'s</text>';
 fields.forEach((f,n)=>g+='<polyline fill="none" stroke="'+colors[n]+'" stroke-width="2.6" '+(fields.length>1&&!n?'stroke-dasharray="6 4"':'')+' points="'+data.map((r,j)=>(66+598*j/399)+','+y(r[f])).join(' ')+'"/>');
 el('plot').innerHTML='<g fill="#39281d" font-family="monospace" font-size="17">'+g+'</g><path id="cursor" d="M0 10V148" stroke="#372920" stroke-width="2"/>';
 paint();
}
function stop(){cancelAnimationFrame(timer);timer=0;el('play').textContent=i===399?'Replay':'Play'}
function tick(now){
 i=Math.min(399,Math.max(0,Math.floor((now-origin)/16)));paint();
 if(i===399)stop();else timer=requestAnimationFrame(tick);
}
function play(){
 if(timer)return stop();
 if(i===399)i=0;
 origin=performance.now()-i*16;
 el('play').textContent='Pause';timer=requestAnimationFrame(tick);
}
function loadRun(){
 key=['torque','speed','mu'].map(id=>el(id).value).join('/');
 const [pass,trace,frames]=runs[key];
 data=trace;poses=frames;
 el('status').textContent=pass?'Result · recovered':'Result · failed';
 el('status').style.color=pass?'#286452':'#973c2f';
 stop();chart()
}
for(const id of ['torque','speed','mu'])el(id).onchange=()=>{i=0;loadRun();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()};
el('measure').onchange=chart;
el('time').oninput=e=>{i=Number(e.target.value);stop();paint()};
el('play').onclick=play;
el('plot').onclick=e=>{let b=el('plot').getBoundingClientRect();i=Math.min(399,Math.max(0,Math.round(((e.clientX-b.left)*680/b.width-66)*399/598)));stop();paint()};
el('save').onclick=()=>{
 const rows=['time_s,tilt_deg,target_deg,arm_deg,arm_deg_s,torque_Nm,acc_z_m_s2',...data.map((r,j)=>[j/100,...r].join(','))];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download='turtle-'+key.split('/').join('-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
for(const opt of el('torque').options){
 const cases=Object.keys(runs).filter(k=>k.split('/')[0]===opt.value);
 el('results').insertAdjacentHTML('beforeend','<tr><td>'+Number(opt.value).toFixed(2)+' N·m</td><td>'+cases.filter(k=>runs[k][0]).length+' / '+cases.length+'</td></tr>')
}
loadRun();
