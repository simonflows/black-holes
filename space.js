/* Compact, offline Schwarzschild ray tracer. Distances along an orbit use Rs = 1. */
(() => {
  const TAU = Math.PI * 2;
  const shadow = 1.5 * Math.sqrt(3);
  const accel = u => u * (1.5*u - 1);

  // u = Rs/r, v = du/dφ. A ray starts at infinity with derivative Rs/b.
  // RK4 is shared by the disk renderer and the light-path experiment.
  function step(a,h) {
    const {u,v}=a, k1=accel(u), k2=accel(u+h*v/2);
    const k3=accel(u+h*v/2+h*h*k1/4), k4=accel(u+h*v+h*h*k2/2);
    a.u+=h*v+h*h*(k1+k2+k3)/6;
    a.v+=h*(k1+2*k2+2*k3+k4)/6;
    return a;
  }
  window.orbit = {step, shadow};

  // Compute once per load. Store the inverse radius at each (impact, angle).
  function geodesics() {
    const w=2048,h=1024, data=new Uint8Array(w*h*2);
    for(let i=0;i<w;i++){
      const state={u:0,v:1/(Math.max(.0001,i/(w-1)*8)*shadow)};
      for(let j=1;j<h;j++){
        step(state,3*Math.PI/(h-1));
        if(state.u<=0) break;
        let z=Math.min(65535,Math.round(state.u*65535));
        let k=(i+j*w)*2;
        data[k] = z>>8; data[k+1] = z & 255;
        if(z===65535){
          for(k+=w*2;k<data.length;k+=w*2) data[k]=data[k+1]=255;
          break;
        }
      }
    }
    return data;
  }

  const vs=`
  attribute vec2 position;
  void main(){gl_Position=vec4(position,0.,1.);}
  `;
  const fs=`
  precision highp float;
  uniform sampler2D paths;
  uniform sampler2D flow;
  uniform vec2 center;
  uniform float seconds, incline, tilt, radius;
  const float pi=3.14159265359;
  float fall(float x){return 1./(1.+x*x);}
  float invR(float b, float phi){
    vec2 uv=vec2(b*.125,phi/(3.*pi));
    vec4 pair=texture2D(paths,(uv*vec2(2047.,1023.)+.5)/vec2(2048.,1024.));
    return dot(pair.ra,vec2(256.,1.))/257.;
  }
  // The geodesic plane crosses the disk every π radians. Project the
  // intersection into the two in-plane axes to get its orbital azimuth.
  vec3 emission(float inv, float angle, float cosV, float order){
    float r=1./max(.0001,inv);
    float d=log(r*.41);
    float edge=smoothstep(1.86,2.77,r)*(1.-smoothstep(12.,20.,r));
    float omega=.046*pow(3./r,1.5);
    float v=.08+.414*d;
    vec2 uv=vec2(angle/(2.*pi)+omega*seconds,v);
    vec2 uv2=vec2(angle/(2.*pi)+omega*seconds*.76+.29,v*.92+.025);
    float patches=texture2D(flow,vec2(uv2.x*5.,v*.31+.5)).r;
    uv.y+=(patches-.5)*.011;
    float n=texture2D(flow,uv).r;
    float m=texture2D(flow,uv2).r;
    float dust=exp(3.96*(n-.49)+1.79*(m-.49)+1.6*(patches-.49));
    float lane=.54+.13*sin(d*50.+1.3*n)+.09*sin(d*167.);
    float flux=edge*pow(3.1/r,2.12)*(.13+dust*lane);
    flux*=1.12-.45*cosV;
    flux*=1.04+1.95*exp(-abs(r-2.95)*2.1);
    vec3 col=mix(vec3(1.,.49,.22),vec3(1.,.74,.65),smoothstep(2.8,4.5,r));
    col=mix(col,vec3(.57,.33,1.),smoothstep(3.54,6.65,r));
    col=mix(col,vec3(.34,.32,.88),smoothstep(9.,17.,r));
    col+=.11*vec3(.31,.28,1.)*(m+n);
    return col*flux*order;
  }
  void main(){
    vec2 p=(gl_FragCoord.xy-center)/radius;
    float b=length(p);
    float cs=cos(tilt), sn=sin(tilt);
    vec2 q=mat2(cs,-sn,sn,cs)*p;
    vec2 e=q/max(b,.0001);
    float si=sin(incline), co=cos(incline);
    float phi=atan(si,-co*e.y);
    float angle=atan(cos(phi)*co-sin(phi)*e.y*si,sin(phi)*e.x);
    vec3 light=emission(invR(b,phi),angle,e.x,1.);
    light*=1.+.48*smoothstep(.15,.43,-e.y);
    light+=emission(invR(b,phi+pi),angle+pi,e.x,.49);
    light+=emission(invR(b,phi+2.*pi),angle,e.x,.46);
    float f=b-1.;
    float edge=fall(f*128.)*.81+fall(f*33.)*.26+fall(f*10.)*.12;
    float atmo=fall(f*3.1)*.14+fall(f*1.1)*.035;
    float side=1.-.39*e.x*smoothstep(.04,.72,b);
    float glare=fall((q.y+si*1.35)*5.)*fall(q.x*.62);
    float shine=fall(q.y*3.)*fall(q.x*.5);
    vec3 hot=vec3(1.,.58,.36);
    vec3 haze=vec3(1.,.37,.19)*(edge+atmo)+vec3(.43,.25,.68)*shine*.26;
    haze+=hot*glare*.29;
    haze*=smoothstep(.76,1.03,b)+glare*.44;
    haze+=vec3(.74,.27,.11)*fall((b-1.23-e.y*.146)*5.2)*.49;
    haze+=vec3(.87,.41,.25)*fall((q.y+si*1.35)*12.)*fall(q.x*.6)*.83;
    haze+=vec3(.82,.30,.15)*fall(q.y*5.)*fall((abs(q.x)-1.4)*1.33)*.73;
    haze*=smoothstep(.76,1.24,b)+.30*fall((q.y+si*1.35)*11.);
    haze+=vec3(.44,.19,.94)*.108*fall((b-1.6)*2.)*smoothstep(.93,1.14,b);
    float mask=1.-smoothstep(1.04,1.4,b);
    vec3 color=light+haze*side;
    color+=vec3(.82,.47,.29)*fall(260.*f)*.68;
    color+=vec3(.50,.28,.8)*fall((b-1.42)*2.)*.061*smoothstep(.94,1.45,b);
    color*=1.-.41*smoothstep(1.66,2.6,b)*smoothstep(.15,.55,abs(e.y));
    color=1.-exp(-color*1.53);
    color*=1.-smoothstep(6.7,7.99,b);
    float alpha=max(mask,max(color.r,max(color.g,color.b)));
    gl_FragColor=vec4(color,alpha);
  }`;
  function setup(canvas,texture) {
    const gl=canvas.getContext('webgl',{antialias:false,premultipliedAlpha:true,depth:false,alpha:true});
    if(!gl) return null;
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,vs);
    attach(gl.FRAGMENT_SHADER,fs);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const loc=key=>gl.getUniformLocation(program,key);
    function map(name,unit,repeat) {
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      gl.uniform1i(loc(name),unit);
    }
    map('paths',0,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,2048,1024,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,geodesics());
    map('flow',1,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    const t=loc('seconds'), i=loc('incline'), r=loc('tilt'), c=loc('center'), s=loc('radius');
    return (time,pitch,roll,x,y,size,scale)=>{
      const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale);
      if(!w||!h) return;
      if(canvas.width!==w||canvas.height!==h) {
        canvas.width=w; canvas.height=h;
        gl.viewport(0,0,w,h);
      }
      gl.uniform2f(c,x*scale,h-y*scale);
      gl.uniform1f(s,size*scale);
      gl.uniform1f(t,time);
      gl.uniform1f(i,pitch);
      gl.uniform1f(r,roll);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  window.createSpace = (canvas,ready) => {
    const img=new Image();
    img.onload=()=>{
      try {ready(setup(canvas,img));} catch(error){console.warn(error);ready(null);}
    };
    img.onerror=()=>ready(null);
    img.src=window.flowTexture;
  };
})();
