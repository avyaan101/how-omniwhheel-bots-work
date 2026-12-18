const canvas=document.getElementById('field');
const ctx=canvas.getContext('2d');
const keys=new Set();
const buttons=[...document.querySelectorAll('.dir')];
const speed=document.getElementById('speed');
const vectors=document.getElementById('vectors');
const robot={x:400,y:280,angle:0,vx:0,vy:0,va:0,wheelPhase:0};
let last=performance.now();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function roundRectPath(c,x,y,w,h,r){
  const rr=Math.min(r,w/2,h/2);
  c.beginPath();c.moveTo(x+rr,y);c.lineTo(x+w-rr,y);c.quadraticCurveTo(x+w,y,x+w,y+rr);
  c.lineTo(x+w,y+h-rr);c.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);
  c.lineTo(x+rr,y+h);c.quadraticCurveTo(x,y+h,x,y+h-rr);
  c.lineTo(x,y+rr);c.quadraticCurveTo(x,y,x+rr,y);c.closePath();
}
function drawGrid(){
  ctx.fillStyle='#eee8da';ctx.fillRect(0,0,800,560);
  ctx.strokeStyle='#d8cfbd';ctx.lineWidth=1;
  for(let x=0;x<=800;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,560);ctx.stroke()}
  for(let y=0;y<=560;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(800,y);ctx.stroke()}
  ctx.strokeStyle='#c6bba7';ctx.setLineDash([4,6]);ctx.beginPath();
  ctx.moveTo(400,0);ctx.lineTo(400,560);ctx.moveTo(0,280);ctx.lineTo(800,280);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#8c836f';ctx.font='10px monospace';ctx.fillText('FIELD A',14,20);
}
function arrow(x1,y1,x2,y2,color,width=3){
  const a=Math.atan2(y2-y1,x2-x1);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-10*Math.cos(a-.45),y2-10*Math.sin(a-.45));
  ctx.lineTo(x2-10*Math.cos(a+.45),y2-10*Math.sin(a+.45));ctx.closePath();ctx.fill();
}
function wheel(x,y,orientation,phase,spinDirection=1){
  ctx.save();ctx.translate(x,y);ctx.rotate(orientation);
  // Rubber tyre and metal rim
  ctx.fillStyle='#b9ad96';ctx.strokeStyle='#34372f';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,0,27,19,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  // Rollers visibly revolve around the wheel circumference
  ctx.save();ctx.rotate(phase*spinDirection);
  for(let i=0;i<12;i++){
    const a=i*Math.PI*2/12;
    ctx.save();ctx.rotate(a);ctx.translate(0,-18);ctx.rotate(Math.PI/4);
    ctx.fillStyle=i%2===0?'#a95735':'#d0a078';ctx.strokeStyle='#625744';ctx.lineWidth=1;
    roundRectPath(ctx,-4,-8,8,16,3);ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle='#eee8da';ctx.strokeStyle='#34372f';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawRobot(){
  ctx.save();ctx.translate(robot.x,robot.y);ctx.rotate(robot.angle);
  // Soft ground shadow gives the circular chassis a little depth.
  ctx.fillStyle='rgba(48,43,33,.12)';ctx.beginPath();ctx.ellipse(3,6,101,101,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d5cbb7';ctx.strokeStyle='#34372f';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,94,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e7dfcf';ctx.strokeStyle='#9c927e';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.arc(0,0,69,0,Math.PI*2);ctx.fill();ctx.stroke();
  // Four wheel pods sit just inside the circular perimeter.
  const spin=robot.wheelPhase;
  wheel(-61,-61,-Math.PI/4,spin,1);wheel(61,-61,Math.PI/4,spin,-1);
  wheel(-61,61,Math.PI/4,spin,-1);wheel(61,61,-Math.PI/4,spin,1);
  // Centre plate and heading marker
  ctx.fillStyle='#c9bda7';ctx.strokeStyle='#6d6657';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(0,0,29,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#a95735';ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#3c4035';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText('OD / 01',0,45);
  arrow(0,0,0,-52,'#a95735',2);
  ctx.restore();
  if(vectors.checked){
    const scale=1.25;
    if(Math.hypot(robot.vx,robot.vy)>3)arrow(robot.x,robot.y,robot.x+robot.vx*scale,robot.y+robot.vy*scale,'#a95735',3);
    ctx.fillStyle='#666b50';ctx.font='11px monospace';ctx.fillText('RESULTANT',robot.x+robot.vx*scale+8,robot.y+robot.vy*scale-8);
  }
}
function render(){drawGrid();drawRobot()}
function setKey(k,on){if(on)keys.add(k);else keys.delete(k)}
function update(now){
  const dt=Math.min((now-last)/1000,.04);last=now;const p=Number(speed.value)/100;
  let forward=0,side=0,rot=0;
  if(keys.has('w'))forward-=1;if(keys.has('s'))forward+=1;
  if(keys.has('a'))side-=1;if(keys.has('d'))side+=1;
  if(keys.has('q'))rot-=1;if(keys.has('e'))rot+=1;
  const mag=Math.hypot(forward,side)||1;forward/=mag;side/=mag;
  const c=Math.cos(robot.angle),s=Math.sin(robot.angle);
  const tx=(side*c-forward*s)*p*210,ty=(side*s+forward*c)*p*210;
  robot.vx+=(tx-robot.vx)*Math.min(1,dt*8);robot.vy+=(ty-robot.vy)*Math.min(1,dt*8);
  robot.va+=(rot*p*2.2-robot.va)*Math.min(1,dt*8);
  robot.x=clamp(robot.x+robot.vx*dt,112,688);robot.y=clamp(robot.y+robot.vy*dt,102,458);
  robot.angle+=robot.va*dt;
  const movement=Math.hypot(robot.vx,robot.vy);
  robot.wheelPhase+=(movement*.045+Math.abs(robot.va)*.65)*dt;
  if(!forward&&!side&&!rot){robot.vx*=.92;robot.vy*=.92;robot.va*=.9}
  document.getElementById('speedValue').innerHTML=`${speed.value}<span>%</span>`;
  document.getElementById('powerReadout').textContent=speed.value+'%';
  document.getElementById('positionReadout').textContent=`X ${((robot.x-400)/10).toFixed(1)} / Y ${((280-robot.y)/10).toFixed(1)}`;
  document.getElementById('status').textContent=(keys.size?'DRIVE ACTIVE':'SYSTEM READY');
  buttons.forEach(b=>b.classList.toggle('active',keys.has(b.dataset.key)));
  render();requestAnimationFrame(update);
}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if('wasdqe'.includes(k)&&k.length===1){e.preventDefault();setKey(k,true)}});
window.addEventListener('keyup',e=>setKey(e.key.toLowerCase(),false));
window.addEventListener('blur',()=>keys.clear());
buttons.forEach(b=>{
  const k=b.dataset.key;
  b.addEventListener('pointerdown',e=>{e.preventDefault();setKey(k,true)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>setKey(k,false)));
});
speed.addEventListener('input',()=>{
  document.getElementById('speedValue').innerHTML=`${speed.value}<span>%</span>`;
  document.getElementById('powerReadout').textContent=speed.value+'%';
});
vectors.addEventListener('change',()=>document.getElementById('vectorLabel').textContent=vectors.checked?'ON':'OFF');
document.getElementById('reset').addEventListener('click',()=>{
  robot.x=400;robot.y=280;robot.angle=0;robot.vx=robot.vy=robot.va=0;keys.clear();
});

// Five-question knowledge check
const quiz=[
 {q:'What lets an omniwheel robot move sideways without rotating its chassis?',a:['The robot briefly lifts its wheels.','Small rollers around each wheel allow sideways motion.','The wheels change their diameter.'],correct:1,why:'The small rollers around the rim allow sideways movement while the main wheel provides traction in its driving direction.'},
 {q:'What happens when all four wheels drive forward at the same speed?',a:['The robot translates forward.','The robot spins in place.','The robot moves sideways.'],correct:0,why:'Matching wheel speeds combine to produce straight-line motion.'},
 {q:'Why are the rollers mounted at an angle on an omniwheel?',a:['To make the wheel heavier.','To create a sideways component of motion.','To stop the wheel from rotating.'],correct:1,why:'The angled rollers redirect part of the contact force, allowing the chassis to move sideways.'},
 {q:'If the left and right sides of a robot drive in opposite directions, what motion can result?',a:['Rotation about the robot’s centre.','The robot becomes lighter.','The wheels stop touching the floor.'],correct:0,why:'Opposing wheel contributions can create a turning moment, rotating the robot around its centre.'},
 {q:'What is the main advantage of an omnidirectional drive over a simple two-wheel drive?',a:['It never needs a motor controller.','It can translate in different directions without first turning.','It works without friction.'],correct:1,why:'Omnidirectional wheel arrangements let the robot move sideways and diagonally without changing its heading first.'}
];
let quizIndex=0,score=0,answered=false;
const qText=document.getElementById('question-text'),qNum=document.getElementById('question-number');
const answerBox=document.getElementById('answers'),feedback=document.getElementById('feedback');
const nextBtn=document.getElementById('next-question');
function renderQuestion(){
 const item=quiz[quizIndex];answered=false;
 qNum.textContent=`Q. ${String(quizIndex+1).padStart(2,'0')}`;
 qText.textContent=item.q;
 answerBox.innerHTML=item.a.map((a,i)=>`<button data-answer="${i}">${String.fromCharCode(65+i)}. ${a}</button>`).join('');
 feedback.textContent='SELECT AN ANSWER TO CHECK YOUR THINKING.';feedback.className='feedback';
 nextBtn.disabled=true;nextBtn.textContent=quizIndex===quiz.length-1?'SEE RESULTS →':'NEXT QUESTION →';
 document.getElementById('quiz-progress-label').textContent=`QUESTION ${String(quizIndex+1).padStart(2,'0')} / 05`;
 document.getElementById('quiz-progress-bar').style.width=`${(quizIndex/quiz.length)*100}%`;
 document.getElementById('quiz-score').textContent=`${score} / 5 CORRECT`;
}
answerBox.addEventListener('click',e=>{
 const b=e.target.closest('button[data-answer]');if(!b||answered)return;
 answered=true;const choice=Number(b.dataset.answer),item=quiz[quizIndex];
 [...answerBox.querySelectorAll('button')].forEach((button,i)=>{
   button.disabled=true;if(i===item.correct)button.classList.add('correct');
 });
 if(choice===item.correct){score++;feedback.textContent='CORRECT. '+item.why;feedback.className='feedback good'}
 else{b.classList.add('wrong');feedback.textContent='NOT QUITE. '+item.why;feedback.className='feedback bad'}
 document.getElementById('quiz-score').textContent=`${score} / 5 CORRECT`;
 document.getElementById('quiz-progress-bar').style.width=`${((quizIndex+1)/quiz.length)*100}%`;
 nextBtn.disabled=false;
});
nextBtn.addEventListener('click',()=>{
 if(!answered)return;
 if(quizIndex<quiz.length-1){quizIndex++;renderQuestion()}
 else{
   qNum.textContent='RESULT';qText.textContent=`You scored ${score} out of 5.`;
   answerBox.innerHTML='<p class="result-note">The best way to learn the mechanics is to keep experimenting with the test rig above.</p>';
   feedback.textContent=score===5?'PERFECT RUN. ALL FIVE ANSWERS CORRECT.':'EXPERIMENT COMPLETE. TRY AGAIN TO IMPROVE YOUR SCORE.';
   feedback.className='feedback good';nextBtn.disabled=true;nextBtn.textContent='COMPLETED';
   document.getElementById('quiz-progress-label').textContent='TEST COMPLETE';
   document.getElementById('quiz-progress-bar').style.width='100%';
 }
});
document.getElementById('restart-quiz').addEventListener('click',()=>{quizIndex=0;score=0;renderQuestion()});
renderQuestion();render();requestAnimationFrame(update);
