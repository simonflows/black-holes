/* Slide illustrations. All coordinates in a 680 × 520 design space. */
window.diagrams = function(invalidate,reduced) {
  'use strict';
  const $=s=>document.querySelector(s), tau=Math.PI*2;
  const f=(v,d=1)=>Number(v.toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d});
  const lavender='#cfbaff', blue='#86dcff', cream='#ffb481', ink='#050412', white='#f4f1ff', grey='#c4bddc';
  const {sin,cos,pow,exp,sqrt,abs,min,max}=Math;
  const sat=x=>max(0,min(1,x)), smooth=x=>sat(x)**2*(3-2*sat(x));
  const nums=Array.from({length:6300},(_,i)=>(sin((i+1)*951.13)*1258.41%1+1)%1);
  let page=0, layer=0, canvas,c, cw,ch, currentTime=0, birth=3, runCollapse=false;
  let mass,impact,radius,distance,seconds,ray1,ray2,merger=0,frozen=false,manual=false;
  function circle(x,y,r,fill,line,width=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
  }
  function line(x,y,x1,y1,color,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function arrow(x,y,x1,y1,color,w=2,tip=9){
    const a=Math.atan2(y1-y,x1-x);
    line(x,y,x1,y1,color,w);
    line(x1,y1,x1-tip*cos(a-.48),y1-tip*sin(a-.48),color,w);
    line(x1,y1,x1-tip*cos(a+.48),y1-tip*sin(a+.48),color,w);
  }
  function text(s,x,y,size=20,color=white,weight=450,align='center'){
    c.fillStyle=color;c.font=weight+' '+size+'px Onest, Arial, sans-serif';
    c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
  }
  function glow(x,y,r,color,strength=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=strength;circle(x,y,r,g);c.restore();
  }
  function dot(x,y,r,col){
    glow(x,y,r*5,col,.55);circle(x,y,r,col);circle(x,y,r*.54,'#ffffff');
  }
  function hole(x,y,r,color=cream){
    glow(x,y,r*2.14,color,.19);
    c.save();c.shadowColor=color;c.shadowBlur=22;
    circle(x,y,r,'#010107',color,2.4);
    c.shadowBlur=7;circle(x,y,r+.4,null,'#fff5ea',1.8);
    c.restore();
    for(let i=1;i<12;i++){
      c.globalAlpha=.12/i;
      circle(x,y,r+i*1.6,null,color,3);
    }
    c.globalAlpha=1;
  }
  function ticks(x,y,r,n,col,major=6){
    for(let i=0;i<n;i++){
      const a=i/n*tau,d=i%major===0?10:4;
      line(x+r*cos(a),y+r*sin(a),x+(r-d)*cos(a),y+(r-d)*sin(a),col,1.3);
    }
  }
  function hair(x,y,x1,y1,color=grey){
    c.setLineDash([6,7]);line(x,y,x1,y1,color,1.3);c.setLineDash([]);
  }
  function bind(key,fn){
    const input=$('#'+key);
    input.oninput=()=>{
      const v=+input.value;
      input.style.setProperty('--value',100*(v-input.min)/(input.max-input.min)+'%');
      const display=fn(v);
      $('#'+key+'-out').textContent=display;input.setAttribute('aria-valuetext',display);
      invalidate();
    };
    input.oninput();
  }
  bind('mass',v=>{
    mass=v;
    if(page===1){birth=3;runCollapse=false}
    $('#birth canvas').setAttribute('aria-label','Радиус горизонта '+f(v*2.95325)+' км');
    return v+' M☉';
  });
  $('#collapse').onclick=()=>{birth=0;runCollapse=true;invalidate()};
  function drawBirth(t){
    const x=340,y=234,k=smooth((birth-.23)/1.53);
    const r=mass*8.15;
    const edge=(1-k)*195+k*r;
    const flash=exp(-pow((birth-1.57)/.25,2));
    ticks(x,y,218,156,'#c7c1ff63');
    circle(x,y,229,null,'#e1ddff1a');circle(x,y,199,null,'#e6d5ff17');
    glow(x,y,242,cream,.46+flash*.40);
    for(let i=0;i<800;i++){
      const a=nums[i]*tau+t*(.15+.36*nums[i+1000]);
      const phase=(nums[i+2300]+t*.092)%1;
      const b=edge+(208-edge)*phase;
      c.globalAlpha=sin(phase*Math.PI)*(.26+.6*nums[i+1900]);
      const tail=.01+nums[i+3900]*.059;
      line(x+b*cos(a),y+b*sin(a),x+(b+2)*cos(a-tail),y+(b+2)*sin(a-tail),i%4?cream:lavender,.32+nums[i+1200]*1.7);
    }
    c.globalAlpha=1;
    hole(x,y,edge);
    const star=1-smooth((birth-1.2)/.55);
    if(star>0){
      c.save();c.globalAlpha=star;
      const g=c.createRadialGradient(x-28,y-20,1,x,y,edge);
      g.addColorStop(0,'#fffce7');g.addColorStop(.68,'#ffb85b');g.addColorStop(.94,'#ff7429');g.addColorStop(1,'#ffefd2');
      circle(x,y,edge,g);
      for(let i=0;i<1000;i++){
        const a=nums[i]*tau,b=sqrt(nums[i+1600])*edge;
        circle(x+b*cos(a),y+b*sin(a),2+nums[i+2400]*6,i%2?'#ff54261a':'#ffffff21');
      }
      c.restore();
    }
    if(flash>.002)glow(x,y,255,'#fff8d2',flash);
    if(birth>1.6){
      c.globalAlpha=smooth((birth-1.6)/.48);
      line(x,y,x+r,y,white,1.4);dot(x+r,y,4.6,cream);circle(x,y,3.8,white);
      text('Rₛ',x+r/2,y-22,23,white);
      c.globalAlpha=1;
    }
    if(birth<1.6)text('Сжатие ядра',x,488,24,white);
    else text('Радиус Шварцшильда ≈ '+f(2.95325*mass)+' км',x,489,27,white,500);
  }

  const layerBtns=Array.from(document.querySelectorAll('.layers button'));
  layerBtns.forEach((b,i)=>b.onclick=()=>{
    layer=i;layerBtns.forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
    invalidate();
  });
  function drawLayers(t){
    const x=340,y=244,colors=[lavender,blue,cream],col=colors[layer];
    glow(x,y,254,cream,layer===2?.37:.16);
    c.save();c.translate(x,y);
    for(let i=0;i<1240;i++){
      const u=nums[i],r=157+u*71,a=nums[i+1300]*tau+t*.32*pow(157/r,1.5);
      c.globalAlpha=(.23+.72*(1-u))*(layer===2?1:.49)*nums[i+2800];
      c.strokeStyle=i%4?cream:'#fff0df';c.lineWidth=nums[i+3200]*2+.45;
      c.beginPath();c.arc(0,0,r,a,a+.012+.45*nums[i+4600]);c.stroke();
    }
    c.restore();
    circle(x,y,150,null,'#ffaa824d');
    for(let i=0;i<5;i++){
      c.save();c.translate(x,y);c.rotate(i*Math.PI/5);
      c.beginPath();c.ellipse(0,0,96,44,0,0,tau);c.lineWidth=1;
      c.strokeStyle=layer===1?'#99e0ff6b':'#99e0ff22';c.stroke();c.restore();
    }
    c.setLineDash(layer===1?[]:[5,5]);
    circle(x,y,96,null,layer===1?blue:'#86dcff9c',layer===1?2.3:1.55);
    c.setLineDash([]);
    for(let i=0;i<3;i++)dot(x+96*cos(i*tau/3+t*.96),y+96*sin(i*tau/3+t*.96),layer===1?5:3,blue);
    hole(x,y,64,lavender);
    const radius=[64,96,187][layer],a=-.75;
    const sx=x+radius*cos(a),sy=y+radius*sin(a);
    const ex=x+191,ey=y-174;
    line(sx,sy,ex,ey,col,1.4);line(ex,ey,ex+93,ey,col,1.4);
    glow(sx,sy,30,col,.65);dot(sx,sy,5,col);
    text(['Rₛ','1,5 Rₛ','Диск'][layer],ex+42,ey-23,24,col,550);
    text(['Горизонт событий','Фотонная сфера','Аккреционный диск'][layer],x,501,24,col,520);
  }

  // Polar null geodesic starting from the left with asymptote at y = b.
  function ray(b){
    const a={u:0,v:1/b},points=[];
    let length=0;
    for(let j=1;j<=3700;j++){
      const phi=j*.004;
      window.orbit.step(a,.004);
      if(a.u<=0)break;
      const r=1/max(.000001,a.u);
      if(r<12){
        const x=340-44*r*cos(phi),y=289-44*r*sin(phi),last=points.at(-1);
        if(last)length+=Math.hypot(x-last.x,y-last.y);
        points.push({x,y,length});
      }else if(points.length)break;
      if(r<=1)break;
    }
    return {points,length};
  }
  ray2=ray(2.32);
  bind('impact',v=>{
    impact=v;ray1=ray(v);
    $('#ray-result').textContent='Первый · '+(v<window.orbit.shadow?'захват':'пролёт');
    return f(v,2)+' Rₛ';
  });
  function drawRay(data,t,col){
    const {points,length}=data;
    c.save();c.beginPath();
    for(const p of points)c.lineTo(p.x,p.y);
    c.lineWidth=2.7;c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=12;c.stroke();
    c.shadowBlur=0;c.lineWidth=1;c.strokeStyle='#fffb';c.stroke();
    let next=92+(t*102)%201;
    for(const p of points)if(p.length>=next&&next<length){
      dot(p.x,p.y,4,col);next+=201;
    }
    c.restore();
  }
  function drawLight(t){
    const x=340,y=289;
    for(let i=0;i<10;i++)circle(x,y,66+i*29,null,'#ccbbff20');
    for(let a=0;a<tau;a+=Math.PI/12)line(x,y,x+355*cos(a),y+355*sin(a),'#ccbbff10');
    hair(0,y,680,y,'#b1a1d966');
    const yy=y-44*impact;
    hair(36,yy,339,yy,'#eaddff55');
    arrow(92,y,92,yy,lavender,1.6,7);arrow(92,yy,92,y,lavender,1.6,7);
    text('b',68,(yy+y)*.5,26,white);
    c.beginPath();c.rect(4,4,672,512);c.clip();
    drawRay(ray2,t,cream);drawRay(ray1,t,lavender);
    hole(x,y,44,cream);
    text('Rₛ',x,y,20);
    const g=c.createLinearGradient(0,0,680,0);
    g.addColorStop(0,'#0000');g.addColorStop(.07,'#000');g.addColorStop(.93,'#000');g.addColorStop(1,'#0000');
    c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(0,0,680,520);c.globalCompositeOperation='source-over';
  }
  bind('radius',v=>{
    radius=1+v/120;
    seconds=60*sqrt(1-1/radius);
    $('#elapsed').textContent='За 60 с вдали у чёрной дыры пройдёт '+f(seconds)+' с';
    return (v===40?'4/3':f(radius,3))+' Rₛ';
  });
  function dial(x,y,duration,t,col,label){
    const r=134;
    glow(x,y,r+31,col,.24);
    circle(x,y,r,'#0e0b1bc2',col+'73',1.8);
    ticks(x,y,r-12,60,col+'96',5);
    circle(x,y,100,null,col+'29');
    const a=tau*duration/60,phase=tau*t*.09*duration/60;
    c.save();
    c.shadowColor=col;c.shadowBlur=16;c.lineWidth=5;c.strokeStyle=col;
    c.beginPath();c.arc(x,y,r,-Math.PI/2,a-Math.PI/2);c.stroke();
    c.restore();
    dot(x+sin(phase)*100,y-cos(phase)*100,4,col);
    text(f(duration),x,y-8,56,white,520);
    text('с',x,y+39,24,col);
    text(label,x,y+184,26,col,500);
  }
  function drawTime(t){
    for(let i=0;i<15;i++){
      const d=(i-7)*7;
      c.beginPath();c.moveTo(20,224+d);
      c.bezierCurveTo(320,25+d*3,348,435+d*2,660,224+d);
      c.strokeStyle='#cfbaff24';c.lineWidth=1;c.stroke();
    }
    dial(177,235,60,t,lavender,'Вдали');
    dial(503,235,seconds,t,cream,'У чёрной дыры');
  }

  bind('distance',v=>{
    distance=v;
    
    if(v===12)$('#force').textContent='Исходное значение Δa на расстоянии 12 Rₛ';
    else $('#force').textContent='Отношение Δa к значению на 12 Rₛ  ≈  '+f(pow(12/v,3))+'×';
    return f(v)+' Rₛ';
  });
  function drawTides(t){
    const y=250,bh=530,x=197;
    const strain=(12-distance)/9, rx=49+strain**2*78,ry=54-31*strain**2;
    for(let i=0;i<18;i++)circle(bh,y,65+i*27,null,'#cdadff24');
    for(let i=-6;i<=6;i++){
      const a=i*.08;
      line(bh,y,bh-533*cos(a),y-533*sin(a),'#c3a9ff1a');
    }
    hole(bh,y,(bh-x)/distance,cream);
    glow(x,y,104,lavender,.17);
    for(let i=0;i<970;i++){
      const a=nums[i+1400]*tau+t*.185,r=pow(nums[i+2400],.48);
      const u=r*sin(a),v=r*cos(a);
      const dx=rx*u*(1+.23*strain*u);
      const dy=ry*v*(1-.24*strain*u);
      c.globalAlpha=.32+.68*nums[i+3400];
      circle(x+dx,y+dy,1.1+nums[i]*1.2,i%5?lavender:white);
    }
    c.globalAlpha=1;
    const amt=30+strain*15;
    arrow(x-rx-10,y,x-rx-amt-23,y,cream,2.4);
    arrow(x+rx+16,y,x+rx+amt+26,y,cream,2.4);
    arrow(x,y-ry-amt-21,x,y-ry-10,blue,2.4);
    arrow(x,y+ry+amt+21,x,y+ry+10,blue,2.4);
    text('Сжатие',x,111,24,blue,520);
    text('Растяжение',x,389,24,cream,520);
    hair(x,445,bh,445);
    line(x,437,x,453,white);line(bh,437,bh,453,white);
    text('r = '+f(distance)+' Rₛ',(x+bh)/2,473,21);
  }
  // Schematic chirp. The wave phase advances twice as fast as the binary.
  function phase(p){
    return tau*(6*min(1,p)+4*min(1,p)**5+26*max(0,p-1));
  }
  function wave(p){
    return sin(phase(p))*(p<1?.13+.86*p**4:exp(-16*(p-1)));
  }
  function drawWaves(t){
    const p=t/7.8,x=340,y=198,dist=152*pow(max(0,1-p),.38),a=phase(p)*.5;
    const ringdown=max(0,p-1),flash=exp(-((p-1)**2)*460);
    glow(x,y,220,lavender,.23+.7*flash);
    for(let i=0;i<32;i++){
      const r=10+((i*11+t*49)%352);
      c.save();c.translate(x,y);
      const q=p-r/875;
      const amp=15*wave(max(.001,q));
      c.rotate(phase(max(.001,q))*.5);
      c.beginPath();c.ellipse(0,0,r+amp*.43,r-amp*.43,0,0,tau);
      c.lineWidth=1.35;
      c.globalAlpha=pow(max(0,1-r/369),1.2)*.58;
      c.strokeStyle=q>1?cream:lavender;c.stroke();c.restore();
    }
    const join=smooth((p-.965)/.035);
    if(p<1){
      for(const sign of [-1,1]){
        const b=a+(sign===1?0:Math.PI), d=sign===1?dist*.89:dist*1.11;
        for(let i=0;i<67;i++){
          const angle=b-i*.018;
          circle(x+cos(angle)*d,y+sin(angle)*d,2.4*(1-i/70),sign===1?cream:lavender);
        }
        hole(x+d*cos(b),y+d*sin(b),(sign===1?32:26)+join*11,sign===1?cream:lavender);
      }
    }
    if(join>0)hole(x,y,(54+7*sin(ringdown*122)*exp(-ringdown*16))*join,white);
    if(flash>.01)glow(x,y,172,'#fff2e4',flash*.89);
    const fade=c.createLinearGradient(0,0,0,382);
    fade.addColorStop(0,'#0000');fade.addColorStop(.14,'#000');fade.addColorStop(.76,'#000');fade.addColorStop(1,'#0000');
    c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(-500,-600,1680,1740);c.globalCompositeOperation='source-over';
    const x0=36,len=608;
    for(let i=0;i<=12;i++)line(x0+i*len/12,390,x0+i*len/12,478,'#c7c1ff22');
    line(x0,434,x0+len,434,'#c7c1ff55');
    const cut=sat(p/1.26), playhead=x0+cut*len;
    function trace(limit,color){
      c.beginPath();
      for(let i=0;i<=limit;i++)c.lineTo(x0+i,434-wave(i/len*1.26)*49);
      c.lineWidth=2.2;c.strokeStyle=color;c.stroke();
    }
    trace(len,'#c8b9ff66');
    c.save();c.shadowColor=lavender;c.shadowBlur=9;
    trace(cut*len,lavender);c.restore();
    dot(playhead,434-wave(cut*1.26)*49,4,white);
    text('Форма сигнала · схема',x0,506,19,grey,410,'left');
    text(p<.95?'Сближение':p<1.04?'Слияние':'Затухание',x0+len,506,19,cream,500,'right');
  }
  function setPause(value){
    frozen=value;
    $('#freeze use').setAttribute('href',frozen?'#play':'#pause');
    $('#freeze span').textContent=frozen?'Продолжить':'Пауза';
  }
  $('#freeze').onclick=()=>{manual=true;setPause(!frozen);invalidate()};
  $('#again').onclick=()=>{manual=true;merger=0;setPause(false);invalidate()};
  function enter(n){
    page=n;canvas=document.querySelectorAll('.slide')[n].querySelector('canvas');
    currentTime=0;
    if(n===1){birth=reduced.matches?3:0;runCollapse=false}
    if(n===6){manual=false;merger=reduced.matches?6.1:0;setPause(reduced.matches)}
    resize();
  }
  function resize(){
    cw=ch=0;
    if(canvas)c=canvas.getContext('2d');
  }
  const functions=[null,drawBirth,drawLayers,drawLight,drawTime,drawTides,drawWaves];
  function draw(dt,animate,dirty,modal){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w<1||h<1)return;
    const resized=w!==cw||h!==ch;
    if(resized){
      const dpr=min(2,max(1.35,devicePixelRatio));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);cw=w;ch=h;
    }
    const play=page===6?!frozen&&(manual||animate):animate||page===1&&runCollapse;
    if(!modal&&play){
      currentTime+=dt;birth+=dt;
      if(birth>2.8)runCollapse=false;
      merger=(merger+dt)%10.55;
    }else if(!dirty&&!resized)return;
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,canvas.width,canvas.height);
    const s=min(canvas.width/680,canvas.height/520);
    c.save();
    c.translate(canvas.width/2,canvas.height/2);c.scale(s,s);c.translate(-340,-260);
    c.lineJoin='round';c.lineCap='round';
    functions[page](page===6?merger:currentTime);
    c.restore();
  }
  function reset(){
    for(const input of document.querySelectorAll('input[type="range"]')){
      input.value=input.defaultValue;input.oninput();
    }
    layerBtns[0].click();
  }
  return {enter,resize,draw,reset};
};

