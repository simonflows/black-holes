(() => {
  'use strict';
  const $ = sel=>document.querySelector(sel);
  const all = sel=>Array.from(document.querySelectorAll(sel));
  const slides=all('.slide'), prev=$('#prev'), next=$('#next');
  const menu=$('#menu'), refs=$('#refs'), model=$('#model'), still=$('#still');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const fmt=n=>String(n).padStart(2,'0');
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  let index=0, changed=0, dirty=true, needsLayout=true, warpAt=-2000;
  const diagrams=window.diagrams(()=>{ dirty=true },reduced);
  slides.forEach((s,i)=>{
    const item=document.createElement('button'), tick=document.createElement('button');
    item.innerHTML='<span>'+fmt(i+1)+'</span>'+s.dataset.title;
    tick.title=fmt(i+1)+' · '+s.dataset.title;
    tick.setAttribute('aria-label',tick.title);
    item.onclick=()=>{menu.close();go(i)};
    tick.onclick=()=>go(i);
    $('#items').append(item);$('nav').append(tick);
  });
  const items=all('#items button'), ticks=all('nav button');
  function go(to,initial=false) {
    if(to<0||to>=slides.length||(!initial&&to===index))return;
    if(document.activeElement.closest('section')) document.activeElement.blur();
    index=to;
    changed=performance.now();
    if(!initial&&!reduced.matches)warpAt=changed;
    document.body.classList.toggle('inside',index!==0);
    slides.forEach((slide,i)=>{
      slide.hidden=i!==to;
      slide.classList.toggle('active',i===to);
      ticks[i].classList.toggle('visited',i<to);
      [items[i],ticks[i]].forEach(b=>b.setAttribute('aria-current',String(i===to)));
    });
    slides[to].scrollTop=0;
    slides[to].querySelector('.copy').scrollTop=0;
    prev.disabled=!to;
    next.disabled=to===slides.length-1;
    $('#current').textContent=fmt(to+1);
    $('#announce').textContent=(to+1)+' из 8. '+slides[to].dataset.title;
    document.title=slides[to].dataset.title+(to?' · Чёрные дыры':'')+' — Мельников Семён';
    diagrams.enter(to);
    dirty=needsLayout=true;
    if(!initial&&soundOn)chime(to);
  }
  prev.onclick=()=>go(index-1);next.onclick=()=>go(index+1);
  $('#begin').onclick=()=>go(1);
  $('#home').onclick=$('#replay').onclick=()=>{reset();diagrams.reset();go(0)};
  $('#chapters').onclick=()=>{menu.showModal();items[index].focus()};
  $('#sources').onclick=()=>refs.showModal();
  $('#references').onclick=()=>{menu.close();refs.showModal()};
  all('#links a').forEach(el=>{el.target='_blank';el.rel='noopener noreferrer'});
  [menu,refs].forEach(d=>{
    d.querySelector('.close').onclick=()=>d.close();
    d.onclick=e=>{
      if(e.target!==d)return;
      const b=d.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();
    };
  });

  // Keyboard, touch and one step per wheel gesture.
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||menu.open||refs.open||(e.target.matches('input')&&!['PageUp','PageDown'].includes(e.key)))return;
    let to=index;
    if(['ArrowRight','PageDown'].includes(e.key))to++;
    else if(['ArrowLeft','PageUp'].includes(e.key))to--;
    else if(e.key==='Home')to=0;
    else if(e.key==='End')to=slides.length-1;
    else if(e.code==='Space'&&!e.target.closest('button,a'))to++;
    else if(e.code==='KeyF')$('#full').click();
    else if(e.code==='KeyM')$('#sound').click();
    else if(index===0&&['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){
      targetP=clamp(targetP+(e.code==='KeyW'?.1:e.code==='KeyS'?-.1:0),.04,1.42);
      targetR+=e.code==='KeyA'?-.1:e.code==='KeyD'?.1:0;
      touched();
    }else return;
    e.preventDefault();go(to);
  });
  let wheelAt=0, impulse=0;
  addEventListener('wheel',e=>{
    if(menu.open||refs.open||e.ctrlKey||e.target.closest('input'))return;
    const scroller=e.target.closest('.copy')||slides[index];
    if([scroller,slides[index]].some(el=>el.clientHeight+1<el.scrollHeight))return;
    const n=performance.now(), delta=n-wheelAt;
    wheelAt=n;
    if(n-changed<780||delta<105&&impulse===0)return;
    if(delta>300)impulse=0;
    impulse+=e.deltaY*(e.deltaMode===1?20:1);
    if(Math.abs(impulse)>48){go(index+Math.sign(impulse));impulse=0}
  },{passive:true});
  let swipe;
  document.addEventListener('touchstart',e=>{
    swipe=(!menu.open&&!refs.open&&e.touches.length===1&&!e.target.closest('button,input,#model,a'))?e.touches[0]:null;
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!swipe||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-swipe.clientX, dy=e.changedTouches[0].clientY-swipe.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>1.6*Math.abs(dy))go(index-Math.sign(dx));
    swipe=null;
  },{passive:true});
  const full=$('#full');
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{full.title='Для полного экрана нажмите F11'}
  };
  document.addEventListener('fullscreenchange',()=>{
    const active=!!document.fullscreenElement;
    full.title=active?'Выйти из полноэкранного режима (F)':'На весь экран (F)';
    full.setAttribute('aria-label',full.title);
    full.querySelector('use').setAttribute('href',active?'#shrink':'#expand');
  });

  // No sound files, network or autoplay. The pad is synthesised on demand.
  let context,bus,soundOn=false;
  function tone(f,type,level){
    const src=context.createOscillator(),gain=context.createGain();
    src.type=type;src.frequency.value=f;gain.gain.value=level;
    src.connect(gain);gain.connect(bus);
    src.start();
    return {src,gain};
  }
  function chime(i) {
    const {src,gain}=tone([329.63,392,440,493.88,523.25,587.33,659.26,783.99][i],'sine',0);
    const t=context.currentTime;
    gain.gain.linearRampToValueAtTime(.052,t+.08);
    gain.gain.exponentialRampToValueAtTime(.0001,t+2);
    src.stop(t+2.01);
  }
  const sound=$('#sound');
  sound.onclick=async()=>{
    if(!context){
      context=new AudioContext();
      bus=context.createGain();bus.gain.value=0;bus.connect(context.destination);
      [82.407,82.61,123.47,164.81,246.94,329.63].forEach((f,i)=>{
        const {gain}=tone(f,'sine',.085/(i+1));
        const lfo=context.createOscillator(),depth=context.createGain();
        lfo.frequency.value=.043+i*.016;depth.gain.value=gain.gain.value*.73;
        lfo.connect(depth);depth.connect(gain.gain);lfo.start();
      });
    }
    await context.resume();
    soundOn=!soundOn;
    bus.gain.setTargetAtTime(soundOn?.52:0,context.currentTime,soundOn?.34:.068);
    sound.setAttribute('aria-pressed',String(soundOn));
    sound.title=soundOn?'Выключить звуковой фон':'Включить звуковой фон';
    if(soundOn)chime(index);
  };

  let renderer=null, startP=.119,startR=.313,pitch=startP,roll=startR,targetP=startP,targetR=startR;
  let cx,cy,radius,scale,dragging=null,needsPreview=true;
  const stars=$('#stars'), sky=stars.getContext('2d');
  const points=Array.from({length:104},()=>[Math.random(),Math.random(),Math.random()*5+1,Math.random()*1.14+.32]);
  function layout(){
    const w=innerWidth,h=innerHeight,mobile=matchMedia('(max-width:760px) and (orientation:portrait),(max-aspect-ratio:4/5)').matches;
    cx=w*(mobile?.51:.705);
    cy=h*(mobile?.3:.477);
    radius=mobile?Math.min(w*.23,h*.113):Math.min(h*.213,w*.144);
    scale=Math.min(1.7,devicePixelRatio,Math.sqrt(2950000/(w*h)));
    still.style.width=radius*(1800/206)+'px';
    still.style.left=cx+'px';still.style.top=cy+'px';
    stars.width=w;stars.height=h;
    needsLayout=false;needsPreview=dirty=true;
    diagrams.resize();
  }
  function flicker(s,now){
    const w=stars.width,h=stars.height;
    sky.clearRect(0,0,w,h);
    const u=clamp((now-warpAt)/670,0,1);
    if(u<1&&!reduced.matches){
      const m=Math.sin(Math.PI*u)**2;
      sky.lineWidth=1.2;
      for(const [x,y,v,size] of points){
        const dx=w*x-cx,dy=h*y-cy,r=.48+u*u*1.25;
        const head=r+size*m*.083;
        sky.strokeStyle='rgba(216,200,255,'+.47*m*v/6+')';
        sky.beginPath();sky.moveTo(cx+dx*r,cy+dy*r);
        sky.lineTo(cx+dx*head,cy+dy*head);sky.stroke();
      }
    }
    for(const [x,y,v,size] of points){
      if(!index&&Math.hypot(w*x-cx,h*y-cy)<radius*1.52)continue;
      sky.fillStyle='rgba(226,219,255,'+(.34+.29*Math.sin(s*.42*v+x*210))+')';
      sky.beginPath();sky.arc(x*w+Math.sin(s*.15+v)*3,y*h,size*.78,0,Math.PI*2);sky.fill();
    }
  }
  function preview() {
    const angles=[.055,.119,.205,.315,.45,.6,.78,.97,1.19,1.38];
    const frame=angles.reduce((best,a,i)=>Math.abs(a-pitch)<Math.abs(angles[best]-pitch)?i:best,1);
    const src='assets/view-'+frame+'.webp';
    if(still.getAttribute('src')!==src)still.src=src;
    still.style.transform='translate(-50%,-50%) rotate('+(-roll)+'rad)';
    still.hidden=false;needsPreview=false;
  }
  const changedView=$('#reset');
  function touched(){
    model.classList.add('changed');changedView.hidden=false;dirty=true;
  }
  function reset(){
    targetP=startP;targetR=startR;
    roll-=Math.round((roll-targetR)/(Math.PI*2))*Math.PI*2;
    model.classList.remove('changed');changedView.hidden=true;dirty=true;
  }
  changedView.onclick=reset;
  model.ondblclick=reset;
  model.onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0)return;
    model.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,x:e.clientX,y:e.clientY,r:targetR,p:targetP};
    model.classList.add('moving');
  };
  model.onpointermove=e=>{
    if(!dragging||e.pointerId!==dragging.id)return;
    const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
    if(Math.hypot(dx,dy)<2)return;
    targetR=dragging.r+dx/radius*.85;
    targetP=clamp(dragging.p+dy/radius*.76,.043,1.415);
    touched();
  };
  model.onlostpointercapture=()=>{dragging=null;model.classList.remove('moving')};
  function resize(){needsLayout=dirty=true}
  window.addEventListener('resize',resize);
  document.fonts.ready.then(resize);
  reduced.addEventListener('change',resize);
  go(0,true);
  layout();preview();
  const space=$('#space');
  function init(){window.createSpace(space,render=>{renderer=render;dirty=true})}
  space.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;needsPreview=dirty=true});
  space.addEventListener('webglcontextrestored',init);
  init();
  let time=0, last=0, lastStar=-1, lastScene=-1;
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden)return;
    if(needsLayout)layout();
    const dt=Math.min(.09,(now-last)/1000);
    last=now;
    const animate=!reduced.matches&&!menu.open&&!refs.open;
    if(animate)time+=dt;
    if(dirty||animate&&(time-lastStar>.065||now-warpAt<710)){flicker(time,now);lastStar=time}
    if(index===0){
      const shifting=Math.abs(targetP-pitch)+Math.abs(targetR-roll)>.0001;
      if(dirty||shifting||animate&&renderer&&time-lastScene>.032){
        const ease=animate?1-Math.exp(-dt*13):1;
        pitch+=(targetP-pitch)*ease;roll+=(targetR-roll)*ease;
        if(renderer){
          renderer(time,pitch,roll,cx,cy,radius,scale);
          still.hidden=true;
        }else if(dirty||shifting||needsPreview)preview();
        lastScene=time;
      }
    }else if(index<7){
      diagrams.draw(dt,animate,dirty,menu.open||refs.open);
    }
    dirty=false;
  }
  requestAnimationFrame(frame);
})();
