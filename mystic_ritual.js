/* 只在星夜紫晶的显化期间挂载一层透明画布。所有坐标均为 CSS 像素。 */
window.MysticRitual = (() => {
  const gold = '#ffcf76';
  const colors = {gold,pink:'#ff85ba',mint:'#8bfada',purple:'#cb94ff',blue:'#94dfff'};
  const crystal = ['#bc8aff','#70bdff','#75f9b1','#ffce59','#ff9acd','#ff726f','#ac99df','#dffaff'];
  const potions = {
    heart:['#ff7cae','heart'],gold:[gold,'star'],luna:['#bc88ff','moon'],
    cat:['#ffbdab','paw'],lotus:['#86dcff','lotus'],wing:['#9daaff','wing']
  };
  const endings = ['带着这份心意，去过你喜欢的生活。','你的愿望，值得被认真对待。',
    '愿你在自己的节奏里，慢慢靠近喜欢的生活。','把期待留在星光里，把今天留给自己。','愿你拥有选择自己人生的勇气。'];
  const tau = Math.PI*2;
  const clamp = x => Math.max(0,Math.min(1,x));
  const ramp = (t,a,b) => {const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
  const envelope = (t,a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));
  function paintSymbol(ctx,shape,x,y,r,color,opacity) {
    if(opacity<.01) return;
    ctx.save();
    ctx.translate(x,y);ctx.scale(r,r);
    ctx.globalAlpha=opacity;ctx.fillStyle=color;
    ctx.beginPath();
    if(shape==='heart'){
      ctx.moveTo(0,1);ctx.bezierCurveTo(-2,-.47,-.63,-1.56,0,-.6);
      ctx.bezierCurveTo(.63,-1.56,2,-.47,0,1);
    } else if(shape==='paw'){
      ctx.ellipse(0,.36,.72,.53,0,0,tau);
      for(const k of [-1.5,-.5,.5,1.5]){
        const dx=k*.54,dy=-.93+Math.abs(k)*.37;
        ctx.moveTo(dx+.22,dy);ctx.ellipse(dx,dy,.22,.31,k*.24,0,tau);
      }
    } else if(shape==='moon'){
      ctx.arc(0,0,1,-1.3,1.3,true);ctx.bezierCurveTo(-.76,.56,-.76,-.56,.27,-.96);
    } else if(shape==='lotus'||shape==='wing'){
      for(const sign of [-1,1]){
        for(let i=0;i<3;i++){
          ctx.save();ctx.scale(sign,1);
          if(shape==='lotus'){
            ctx.translate(0,.68);ctx.rotate(.18+i*.51);
            ctx.moveTo(0,0);ctx.quadraticCurveTo(-.45,-.8,0,-1.65);ctx.quadraticCurveTo(.45,-.8,0,0);
          } else {
            ctx.translate(.08,.16+i*.25);ctx.rotate(-.56+i*.14);
            ctx.moveTo(0,0);ctx.quadraticCurveTo(.22,-.45,1.27-i*.25,-.25);
            ctx.quadraticCurveTo(.83-i*.2,.2,0,0);
          }
          ctx.restore();
        }
      }
    } else {
      const n=shape==='star'?5:4;
      for(let j=0;j<2*n;j++){
        const a=Math.PI*j/n-Math.PI/2,d=j%2 ? (n===5 ? .43 : .22) : 1;
        ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
      }
    }
    ctx.fill();ctx.restore();
  }

  function start({scene,circle,tools,letter,state,finish}) {
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lite=reduced || navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4 || navigator.connection?.saveData;
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    const note=document.createElement('div');
    const choices=state.wish?.text?endings:[endings[0],...endings.slice(2)];
    note.className='ms-ending';
    note.setAttribute('role','status');
    note.textContent=choices[Math.floor(Math.random()*choices.length)];
    canvas.className='ms-magic';canvas.setAttribute('aria-hidden','true');
    const width=scene.clientWidth,height=scene.scrollHeight;
    const scale=lite?1:Math.min(devicePixelRatio,1.75);
    canvas.width=width*scale;canvas.height=height*scale;
    canvas.style.height=height+'px';
    ctx.scale(scale,scale);
    ctx.globalCompositeOperation='lighter';
    const container=scene.getBoundingClientRect();
    function box(el){
      const b=el.getBoundingClientRect();
      return {x:b.left-container.left+b.width/2,y:b.top-container.top+scene.scrollTop+b.height/2,w:b.width,h:b.height};
    }
    function object(kind) {
      const img=circle.querySelector('.ms-'+kind+' img'),b=box(img);
      const ratio=img.naturalWidth/img.naturalHeight || .82;
      const h=Math.min(b.h,b.w/ratio);
      return {...b,y:b.y+(b.h-h)/2,w:h*ratio,h};
    }
    const orbit=box(circle.querySelector('.ms-orbit'));
    const radius=Math.min(orbit.w,orbit.h)*.453;
    const flask=object('bottle'), paper=box(letter);
    const center={x:flask.x,y:flask.y+.13*flask.h};
    const sources=[];
    if(state.wish?.text)sources.push({...paper,y:paper.y+paper.h*.31,palette:[gold],shape:'glint',at:1,side:1,letter:true});
    for(const [i,kind] of ['affirmations','sats','crystals'].entries()){
      if(!state[kind].length)continue;
      const img=circle.querySelector('.ms-'+kind+' img');
      const hue=img.getAttribute('src').split('-').pop().split('.')[0];
      const shape=i===1?'moon':hue==='pink'?'heart':hue==='mint'?'paw':hue==='gold'?'star':'glint';
      const palette=i===2?state.crystals.map(id=>crystal[Number(id.slice(7))-1]||gold):[colors[hue]||gold];
      sources.push({...object(kind),shape,palette,at:1.45+i*.48,side:i===2?1:-1});
    }
    const [tone,emblem]=potions[state.bottle]||[gold,'glint'];
    function glow(x,y,size,color,alpha) {
      if(alpha<.005)return;
      const g=ctx.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,color);g.addColorStop(.38,color+'88');g.addColorStop(1,color+'00');
      ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.fillRect(x-size,y-size,size*2,size*2);
    }
    function arc(x,y,r,angle,len,color,alpha) {
      if(alpha<.01)return;
      ctx.beginPath();ctx.arc(x,y,r,angle,angle+len);
      ctx.lineWidth=1.15;ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.stroke();
    }
    // 先落到金环边缘，再沿左右弧线向瓶心收束。
    function track(s,p,side) {
      const angle=Math.atan2(s.y-orbit.y,(s.x-orbit.x)*side);
      const a=angle+(1.08-angle)*p, r=radius*(.86-.48*p);
      const x=orbit.x+side*Math.cos(a)*r,y=orbit.y+Math.sin(a)*r;
      const enter=ramp(p,0,.34),exit=ramp(p,.63,1);
      return {x:(s.x+(x-s.x)*enter)*(1-exit)+center.x*exit,y:(s.y+(y-s.y)*enter)*(1-exit)+center.y*exit};
    }
    function stream(s,t){
      const light=envelope(t,s.at,s.at+.65,3.6,4.85);
      glow(s.x,s.y,s.letter?48:67,s.palette[0],light*.35);
      if(reduced)return;
      const count=lite?7:18;
      for(let i=0;i<count;i++){
        const side=s.letter&&i%2?-1:s.side,color=s.palette[i%s.palette.length];
        const u=(t-2.42-s.at*.34-i/count*.82)/1.83;
        const intensity=envelope(u,-.76,-.49,.88,1)*ramp(t,s.at,s.at+.35);
        if(!intensity)continue;
        const pos=track(s,clamp(u),side);
        const drift=(1-clamp(u))*(u<0?25:12);
        const x=pos.x+Math.cos(i*4.1+t*3)*drift,y=pos.y+Math.sin(i*1.9+t*3)*drift;
        if(i<2&&u>0){
          ctx.beginPath();
          for(let j=0;j<=18;j++){
            const q=track(s,clamp(u-.35+j*.35/18),side);ctx.lineTo(q.x,q.y);
          }
          ctx.strokeStyle=color;ctx.globalAlpha=intensity*.8;ctx.lineWidth=1.55;ctx.stroke();
        }
        glow(x,y,11,color,intensity*.42);
        paintSymbol(ctx,i%4?'glint':s.shape,x,y,i%4?2.6:5.4,i%3?color:'#fff2ce',intensity*.94);
      }
    }
    function render(t) {
      ctx.clearRect(0,0,width,height);
      const wake=envelope(t,0,1.5,6.4,8);
      for(let i=0;i<3;i++){
        const r=radius*[1,.91,.71][i];
        const a=reduced?0:t*(i%2 ? -.6 : .55)+i*2.1;
        const extent=ramp(t,i*.28,1.6+i*.25);
        const power=wake*extent*(.96-.28*envelope(t,2.5,3.4,5.1,5.8));
        arc(orbit.x,orbit.y,r,a,tau*extent,gold,power*.44);
        if(!reduced)for(let k=0;k<8;k++){
          const x=orbit.x+Math.cos(a+k*tau/8)*r,y=orbit.y+Math.sin(a+k*tau/8)*r;
          glow(x,y,14,gold,power*.36);
          paintSymbol(ctx,'glint',x,y,4+i,gold,power*.8);
        }
      }
      if(state.wish?.text)for(let i=0;i<9;i++){
        const x=paper.x+paper.w*.38+Math.cos(i*2.4)*22;
        paintSymbol(ctx,'glint',x,paper.y+24-i*5,2+i%4,gold,envelope(t,1,2,2.8,4.1));
      }
      sources.forEach(s=>stream(s,t));
      const seal=envelope(t,4.15,5.52,6.25,7.55);
      const r=Math.min(flask.h*.54,width*.255);
      glow(center.x,center.y,r*1.38,tone,.19*seal);
      arc(center.x,center.y,r,-Math.PI/2,tau*ramp(t,4.4,5.8),tone,seal);
      if(state.bottle) {
        glow(flask.x,flask.y-flask.h*.405,flask.h*.24,gold,.59*seal);
        if(!reduced) {
          ctx.save();ctx.translate(center.x,center.y);ctx.scale(1,.34);
          for(let i=0;i<3;i++)arc(0,0,flask.w*(.19+i*.075),t*2+i*2,3.5,tone,seal*.76);
          ctx.restore();
        }
      }
      if(!reduced)for(let i=0;i<(lite?12:36);i++){
        const fade=ramp(t,6+i%6*.09,7.96);
        const a=i*2.4+t*.75,d=r*(1+fade*(1+i%5*.28));
        const x=center.x+d*Math.cos(a),y=center.y+d*Math.sin(a);
        const power=seal*(1-fade);
        glow(x,y,12,tone,power*.48);
        paintSymbol(ctx,i%6?'glint':emblem,x,y,i%6?3:7,i%2?tone:'#ffeabb',power);
      }
      paintSymbol(ctx,emblem,center.x,center.y,r*.21,'#fff3cf',seal*.55);
      note.style.opacity=envelope(t,6.34,6.98,8.53,9.33);
    }

    const nav=[tools,letter,circle,...document.querySelectorAll('.top-nav,.world-switch,#themeToggle')];
    const startTime=performance.now(),duration=reduced?2750:9500;
    const interval=1000/(lite?20:30);
    let frame,next=startTime,ended=false;
    const tick=now=>{
      if(ended)return;
      if(now-startTime>=duration)return finish();
      if(now>=next){
        // 按实际时间推进，慢帧直接跳过，避免连续补画。
        next+=interval*(1+Math.floor((now-next)/interval));
        try { render(reduced?6.8+(now-startTime)/duration*2.55:(now-startTime)/1000); }
        catch(error){console.warn(error);finish();return;}
      }
      frame=requestAnimationFrame(tick);
    };
    scene.append(canvas,note);
    nav.forEach(el=>el.inert=true);
    document.body.classList.add('ms-ceremony');
    circle.classList.add('ms-lit');
    if(state.wish?.text)letter.classList.add('ms-writing');
    frame=requestAnimationFrame(tick);
    const timeout=setTimeout(finish,duration+250);
    return ()=>{
      ended=true;clearTimeout(timeout);cancelAnimationFrame(frame);
      canvas.remove();note.remove();
      nav.forEach(el=>el.inert=false);
      document.body.classList.remove('ms-ceremony');
      circle.classList.remove('ms-lit');
      letter.classList.remove('ms-writing');
    };
  }
  return {start};
})();
