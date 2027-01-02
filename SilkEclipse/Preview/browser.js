// 从 Reference/input.js 的相对拖动、快捷键和固定步长循环移植。
// 本文件只接入 Canvas、音频和存储，不维护另一份战斗逻辑。
const canvas=document.querySelector("canvas"),g=canvas.getContext("2d"),song=document.querySelector("audio");
const game=new Game(),keys=new Set(),sprites={},store="silk-eclipse.journal.1";
let drag=null,last=0,acc=0,revision=0,ac,theme=false,noise,weather,prev="";
g.scale(2,2);
const port={
 Box(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)},
 Dot(x,y,r,f,w){g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(w){g.strokeStyle=f;g.lineWidth=w;g.stroke()}else{g.fillStyle=f;g.fill()}},
 Line(x,y,a,b,w,f){g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()},
 Text(s,x,y,size,f,align){
  g.fillStyle=f;g.font=(size>=17?'700 ':'500 ')+size+'px Silk,"Songti SC",serif';
  g.textAlign=align<0?'left':align>0?'right':'center';g.textBaseline='middle';g.fillText(s,x,y)
 },
 Image(name,x,y,w,h,angle,alpha){
  const img=sprites[name];g.save();g.translate(x,y);if(angle)g.rotate(angle);
  g.globalAlpha=alpha;g.drawImage(img,-w/2,-h/2,w,h);g.restore()
 }
};
function slice(source,name,x,y,w,h,path){
 const cell=document.createElement('canvas');cell.width=w;cell.height=h;
 const c=cell.getContext('2d');
 if(path){c.beginPath();for(let i=0;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);c.closePath();c.clip()}
 c.drawImage(sprites[source],x,y,w,h,0,0,w,h);sprites[name]=cell
}
function wake(){
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)();
   noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
   const a=noise.getChannelData(0);let v=0;
   for(let i=0;i<a.length;i++){v=.78*v+.22*(Math.random()*2-1);a[i]=v}
   weather=ac.createGain();weather.gain.value=0;
   const rain=ac.createBufferSource();rain.buffer=noise;rain.loop=true;rain.connect(weather);weather.connect(ac.destination);rain.start()
  }
  if(ac.state==='suspended')ac.resume()
 }catch{}
}
function audio(){
 const s=game.Save,play=!game.Pause&&['play','bridge','tutorial','clear','weapon'].includes(game.Screen)&&s.music;
 song.volume=s.volume*.043;
 if(play!==theme){theme=play;if(play)song.play().catch(()=>{theme=false});else song.pause()}
 const cue=game.Cue;game.Cue='';
 if(!ac)return;
 weather.gain.value=game.Screen==='opening'&&!game.Pause&&s.sound?s.volume*(game.ShotIndex()===4?.002:.012):0;
 if(!cue||!s.sound)return;
 const [lo,hi,d]=({short:[193,78,.17],long:[116,64,.91],china:[1030,960,.4],pin:[440,1350,.1],cut:[1560,130,.23],hit:[175,39,.26],clear:[390,1260,.34],tap:[610,920,.06]})[cue];
 const a=ac.currentTime,vol=ac.createGain(),osc=ac.createOscillator();
 osc.frequency.setValueAtTime(lo,a);osc.frequency.exponentialRampToValueAtTime(hi,a+d);
 osc.type=cue==='hit'?'sawtooth':'sine';vol.gain.value=.012*s.volume*(cue==='cut'?1+Math.min(game.LastCut/12,1):1);
 vol.gain.exponentialRampToValueAtTime(.0001,a+d);
 vol.connect(ac.destination);osc.connect(vol);osc.start();osc.stop(a+d);
 if(cue==='long'||cue==='short'){
  const tap=ac.createBufferSource();tap.buffer=noise;tap.playbackRate.value=cue==='long'?.34:1;
  tap.connect(vol);tap.start();tap.stop(a+d)
 }
}
function paint(){
 const scene=game.Screen+game.Pause;
 if(scene!==prev){keys.clear();drag=null;prev=scene;acc=0}
 if(revision!==game.Revision){
  revision=game.Revision;try{localStorage.setItem(store,JSON.stringify(game.Save))}catch{}
 }
 game.Draw(port);audio()
}
function loop(ms){
 acc+=last?Math.min(.12,(ms-last)/1000):0;last=ms;
 if(!game.Pause){
  while(acc>=1/60){
   acc-=1/60;
   let dx=+(keys.has("KeyD")||keys.has("ArrowRight"))-(keys.has("KeyA")||keys.has("ArrowLeft"));
   let dy=+(keys.has("KeyS")||keys.has("ArrowDown"))-(keys.has("KeyW")||keys.has("ArrowUp"));
   if(drag){dx=(drag.x-game.X)/4.1;dy=(drag.y-game.Y)/4.1}
   game.Step(dx,dy,keys.has("ShiftLeft")||keys.has("ShiftRight"))
  }
  paint()
 }else acc=0;
 requestAnimationFrame(loop)
}
function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*420/r.width,(e.clientY-r.top)*744/r.height]}
function bind(){
 canvas.onpointerdown=e=>{
  e.preventDefault();wake();const [x,y]=point(e);
  if(!game.Tap(x,y)&&!game.Pause&&['play','tutorial'].includes(game.Screen)&&!drag){
   drag={id:e.pointerId,x:game.X,y:game.Y,ox:game.X-x,oy:game.Y-y};canvas.setPointerCapture(e.pointerId)
  }
  paint()
 };
 canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId){const [x,y]=point(e);drag.x=x+drag.ox;drag.y=y+drag.oy}};
 canvas.onpointerup=canvas.onpointercancel=e=>{if(drag&&drag.id===e.pointerId)drag=null};
 window.onkeydown=e=>{
  if(e.repeat)return;
  wake();keys.add(e.code);
  const k={KeyX:"down",KeyP:"pause",Escape:"pause",Enter:"enter",Space:"enter",KeyM:"music",Digit1:"short",Digit2:"long",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"}[e.code];
  if(k){e.preventDefault();game.Key(k);paint()}
 };
 window.onkeyup=e=>{keys.delete(e.code);if(e.code==='KeyX'){game.Key("up");paint()}};
 window.onblur=()=>{keys.clear();drag=null;game.Suspend();paint();last=0};
 document.onvisibilitychange=()=>{if(document.hidden)window.onblur()};
}
async function load(){
 const profile=new Journal();
 try{
  const old=JSON.parse(localStorage.getItem(store));
  if(old&&old.version===1)for(const k of Object.keys(profile))if(typeof old[k]===typeof profile[k])profile[k]=old[k]
 }catch{}
 game.Boot(profile);
 await Promise.all(Object.entries(images).map(([key,url])=>new Promise((resolve,reject)=>{
  const img=sprites[key]=new Image();img.onload=resolve;img.onerror=reject;img.src=url
 })));
 for(const item of parts.pieces)slice("Battle",item.name,item.x,0,627,627,item.p);
 slice("Battle","owl",0,627,627,627);slice("Battle","lamp",627,627,627,627);
 for(let i=0;i<6;i++)slice("Opening_2x3","open"+i,(i%2)*675+3,Math.floor(i/2)*388+3,669,382);
 for(let i=0;i<2;i++)slice("Defeat_1x2","defeat"+i,0,i*627+2,1254,623);
 await document.fonts.load("17px Silk");
 paint();bind();requestAnimationFrame(loop);
}
load().catch(e=>{console.error(e);document.querySelector('aside').textContent="素材加载失败，请重新下载完整文件"});
