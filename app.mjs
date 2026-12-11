import {makeLab,parseCSV,pretty,species} from './model.mjs';

const el = id => document.getElementById(id);
const colors = {Adelie:'#e8ede1',Chinstrap:'#f4e0cd',Gentoo:'#dfebea'};
const storeKey='flockmark.labels.v1';
const fieldId=p=>'FM–'+String(p.id).padStart(3,'0');
const percent=(a,b)=>Math.round(100*a/b);

async function start() {
  const response = await fetch('data/penguins.csv');
  if(!response.ok) throw new Error('Data fetch failed');
  const lab=makeLab(parseCSV(await response.text()));
  let labels=[...lab.seeds];
  try{
    const saved=JSON.parse(localStorage.getItem(storeKey)||'[]');
    if(Array.isArray(saved)) for(const id of saved) {
      const p=lab.pool.find(row=>row.id===id);
      if(p&&!labels.includes(p)) labels.push(p);
    }
  }catch{}
  let current=lab.recommend(labels), opened=false, manual=false, lastChange='';
  const canvas=el('plot');
  let screenPoints=[];
  function persist(){
    try{localStorage.setItem(storeKey,JSON.stringify(labels.slice(2).map(p=>p.id)));}catch{}
  }
  function select(p,chosen){
    current=p;opened=false;manual=chosen;render();
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const left=47,right=w-14,top=14,bottom=h-40;
    const xrange=[30,61], yrange=[12,22.2];
    const X=x=>left+(x-xrange[0])/(xrange[1]-xrange[0])*(right-left);
    const Y=y=>bottom-(y-yrange[0])/(yrange[1]-yrange[0])*(bottom-top);
    ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
    for(let y=top;y<bottom;y+=7)for(let x=left;x<right;x+=7){
      const p={x:30+(x-left+3.5)/(right-left)*31,y:12+(bottom-y-3.5)/(bottom-top)*10.2};
      ctx.fillStyle=colors[lab.predict(p,labels).kind];ctx.fillRect(x,y,7.3,7.3);
    }
    ctx.strokeStyle='#b7c8b8';ctx.lineWidth=.65;
    for(let x=30;x<=60;x+=5){ctx.beginPath();ctx.moveTo(X(x),top);ctx.lineTo(X(x),bottom);ctx.stroke();}
    for(let y=12;y<=22;y+=2){ctx.beginPath();ctx.moveTo(left,Y(y));ctx.lineTo(right,Y(y));ctx.stroke();}
    screenPoints=lab.pool.map(p=>({p,x:X(p.x),y:Y(p.y)}));
    for(const {x,y} of screenPoints){ctx.beginPath();ctx.arc(x,y,2.25,0,Math.PI*2);ctx.fillStyle='#6d8b7d';ctx.fill();}
    for(const p of labels){ctx.fillStyle='#16443e';ctx.fillRect(X(p.x)-4,Y(p.y)-4,8,8);}
    if(current){
      const xx=X(current.x),yy=Y(current.y);
      ctx.strokeStyle='#9d402c';ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(xx,yy,8,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#9d402c';ctx.beginPath();ctx.arc(xx,yy,2.5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();ctx.fillStyle='#4b6158';ctx.font='11px Consolas,monospace';
    ctx.textAlign='center';for(let x=30;x<=60;x+=5)ctx.fillText(x,X(x),bottom+14);
    ctx.textAlign='right';for(let y=12;y<=22;y+=2)ctx.fillText(y,left-6,Y(y)+3);
    ctx.font='12px "Segoe UI",Arial';ctx.textAlign='center';
    ctx.fillText('Bill length (mm)',(left+right)/2,h-5);
    ctx.save();ctx.translate(13,(top+bottom)/2);ctx.rotate(-Math.PI/2);ctx.fillText('Bill depth (mm)',0,0);ctx.restore();
  }
  function render() {
    const audit=lab.evaluate(labels), queued=lab.pool.filter(p=>!labels.includes(p));
    el('labelCount').textContent=labels.length+' / '+lab.pool.length+' labels';
    el('undo').disabled=labels.length<=2;
    el('accuracy').textContent=(audit.correct*100/audit.total).toFixed(1)+'%';
    el('correct').textContent=audit.correct+' of '+audit.total+' birds correctly identified.';
    el('rows').innerHTML=species.map((kind,i)=>{
      const correct=audit.matrix[i][i], total=audit.matrix[i].reduce((a,b)=>a+b),pct=percent(correct,total);
      return '<tr><th scope="row">'+pretty[kind]+'</th><td>'+correct+' / '+total+'</td><td class="'+(pct===0?'miss':'')+'"><span class="bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>'+pct+'%</td></tr>';
    }).join('');
    const chooser=el('recordChoice');
    chooser.replaceChildren(...queued.map(p=>new Option(fieldId(p)+' · '+p.island,String(p.id))));
    chooser.disabled=!current;
    const action=el('inspect');
    action.disabled=!current;
    if(current){
      const p=current,prediction=lab.predict(p,labels);
      chooser.value=String(p.id);
      el('recordId').textContent=fieldId(p);
      el('location').textContent=p.island+' Island, '+p.year;
      el('reason').textContent=lastChange || (manual?'Selected from the teaching pool.':'Suggested because nearby birds have few verified labels.');
      el('length').innerHTML=p.x.toFixed(1)+' <small>mm</small>';
      el('depth').innerHTML=p.y.toFixed(1)+' <small>mm</small>';
      el('verdict').innerHTML='Model predicts <b>'+pretty[prediction.kind]+'</b> · nearest '+fieldId(prediction)+(opened?'<br>Field record confirms <b>'+pretty[p.kind]+'</b>.':'');
      action.textContent=opened?'Teach model this label →':'Open field record →';
    }else{
      el('recordId').textContent='Complete';el('location').textContent='Archive fully labeled';
      el('reason').textContent='Every training-pool record is now in the classifier.';
      el('length').textContent='—';el('depth').textContent='—';el('verdict').textContent='';
      action.textContent='All labels taught';
    }
    draw();
  }
  el('inspect').addEventListener('click',()=>{
    if(!current)return;
    if(!opened){opened=true;lastChange='';render();return;}
    const old=lab.evaluate(labels), bird=current;
    labels.push(bird);persist();
    const after=lab.evaluate(labels),index=species.indexOf(bird.kind);
    lastChange='Last label: '+pretty[bird.kind]+' found '+old.matrix[index][index]+' → '+after.matrix[index][index]+' on the 2009 audit.';
    el('announcement').textContent=fieldId(bird)+' taught as '+pretty[bird.kind]+'. '+pretty[bird.kind]+' birds found: '+old.matrix[index][index]+' → '+after.matrix[index][index]+'. Overall: '+old.correct+' → '+after.correct+' of '+after.total+'.';
    select(lab.recommend(labels),false);
  });
  el('undo').addEventListener('click',()=>{
    if(labels.length<=2)return;
    const last=labels.pop();persist();lastChange='';
    el('announcement').textContent='Undid '+fieldId(last)+'. Scores have been recalculated.';
    select(lab.recommend(labels),false);
  });
  el('recordChoice').addEventListener('change',event=>{lastChange='';select(lab.pool.find(p=>p.id===Number(event.target.value)),true);});
  canvas.addEventListener('click',event=>{
    const r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
    const near=screenPoints.filter(s=>!labels.includes(s.p)).map(s=>({...s,d:Math.hypot(s.x-x,s.y-y)})).sort((a,b)=>a.d-b.d)[0];
    if(near&&near.d<=14){lastChange='';select(near.p,true);}
  });
  new ResizeObserver(draw).observe(canvas);
  render();
}
start().catch(()=>{el('error').hidden=false;el('error').textContent='The field records could not load. Reload while connected, or serve the downloaded repository with a local web server.';});
