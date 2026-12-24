// 港灣夜場。只在重排時重畫遠景，球路和撞擊效果使用獨立的前景圖層。
(() => {
  'use strict';
  const colors=['#3cedff','#ff744b'];
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=n=>Math.min(1,Math.max(0,n));
  const arc=(a,b,t,up)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)-4*t*(1-t)*up});
  const glow=(c,x,y,r,tint)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  };
  const line=(c,a,b,color,width=1)=>{
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const poly=(c,fill,...points)=>{
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
  };
  const circle=(c,p,r,color)=>{
    c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  class Arena {
    constructor(el,sound){
      this.el=el;
      this.sound=sound;
      this.sky=el.querySelector('#sky').getContext('2d');
      this.c=el.querySelector('#court').getContext('2d');
      this.portraits=Array.from(el.querySelectorAll('.portrait'));
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
      this.resize();
      this.reset();
      this.observer=new ResizeObserver(()=>this.resize());
      this.observer.observe(el);
      this.paint=this.paint.bind(this);
      this.frame=requestAnimationFrame(this.paint);
    }
    reset(){
      this.ball=null;this.flight=null;this.parts=[];this.focus=null;this.mark=null;
      this.pending=null;this.miss=null;this.rest();
      this.el.querySelectorAll('.pop,#cutin').forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
    }
    rest(){
      this.portraits.forEach(p=>p.classList.remove('strike'));
    }
    resize(){
      const {width:w,height:h,left,top}=this.el.getBoundingClientRect();
      if(!w||!h)return;
      const d=Math.min(2,devicePixelRatio||1);
      for(const c of [this.c,this.sky]){
        c.canvas.width=Math.round(w*d);c.canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);
      }
      this.lastWidth=null;this.w=w;this.h=h;this.r=Math.max(5,Math.min(w*.011,h*.033));
      this.paddles=this.portraits.map((e,i)=>{
        const rect=e.getBoundingClientRect();
        const edge=i ? w-(rect.left-left+rect.width*.15) : rect.left-left+rect.width*.83;
        return {x:i?w-edge:edge,y:rect.top-top+rect.height*(i ? .645 : .608)};
      });
      this.background();
    }
    background(){
      const {w,h,sky:c}=this;
      let seed=1178;
      const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
      const wash=c.createLinearGradient(0,0,0,h);
      ['#060d21','#0b1e3d','#324578','#132848','#090f21'].forEach((v,i)=>wash.addColorStop(i/4,v));
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      glow(c,w*.5,h*.65,w*.3,'#5685ed4a');
      for(let i=0;i<82;i++){
        c.fillStyle=['#5498d9','#d5ecff','#4395c6'][i%3];
        c.globalAlpha=random()*.66+.17;
        const x=w*(.23+random()*.54),y=h*random()*.55;
        c.fillRect(Math.round(x),Math.round(y),i%8?1:2,i%8?1:2);
      }
      c.globalAlpha=1;
      const u=Math.max(1,Math.floor(w/430));
      for(let i=0;i<2;i++){
        for(let x=0;x<w;){
          const y=Math.floor(h*(.46+random()*.18+.07*i)), bw=(4+Math.floor(random()*12))*u;
          c.fillStyle=i?'#101b37':'#223563';c.fillRect(x,y,bw,h-y);
          c.fillRect(x+bw*.2,y-4*u,bw*.5,5*u);
          if(random()>.6){c.fillRect(x+3*u,y-9*u,1,9*u);c.fillStyle='#ff9374';c.fillRect(x+3*u,y-10*u,u,u)}
          c.fillStyle=i?'#467eb7':'#728ac6';
          for(let yy=y+2*u;yy<h*.73;yy+=4*u){
            for(let xx=x+u;xx<x+bw-u;xx+=3*u)if(random()>.6)c.fillRect(xx,yy,2*u,u);
          }
          x+=bw+Math.floor(random()*2);
        }
      }
      // 港邊雙塔、環場照明與看台
      const tx=Math.floor(w*.596),by=Math.floor(h*.465);
      c.fillStyle='#16284a';
      c.fillRect(tx-4*u,by,9*u,h*.22);c.fillRect(tx-8*u,by+8*u,17*u,h*.19);
      c.fillRect(tx,by-10*u,u,10*u);c.fillStyle='#fc916a';c.fillRect(tx,by-10*u,2*u,2*u);
      c.fillStyle='#549bd5';for(let i=1;i<15;i++)c.fillRect(tx-3*u,by+i*3*u,u*6,u);
      c.fillStyle='#060e22';c.fillRect(0,h*.68,w,h*.32);
      for(let j=0;j<5;j++){
        const y=h*(.672+j*.018);
        for(let x=0;x<w;x+=4*u){
          c.fillStyle=['#587caf','#be586b','#1a3058','#0265ad','#507bb8','#0c1734'][Math.floor(random()*6)];
          c.fillRect(x+random()*3,y,2*u,2*u);
        }
      }
      const vignette=c.createLinearGradient(0,0,w,0);
      for(const [t,v] of [[0,'#050a18'],[.26,'#060d20'],[.4,'#050a180a'],[.6,'#050a180a'],[.74,'#070d20'],[1,'#060a19']])vignette.addColorStop(t,v);
      c.fillStyle=vignette;c.fillRect(0,0,w,h);
      for(const dir of [-1,1]){
        const center=w*.5+dir*w*.145;
        const x=center-dir*3*u, y=h*.36;
        const beam=c.createLinearGradient(x,y,w/2,h*.72);
        beam.addColorStop(0,'#a6e3ff44');beam.addColorStop(1,'#558fff00');
        poly(c,beam,[x-dir*10*u,y],[x+dir*10*u,y],[w*.5,h*.84],[w*.5-dir*w*.13,h*.72]);
        glow(c,x,y,32*u,'#419dff8c');
        c.fillStyle='#c8ecff';
        for(let l=-3;l<=3;l++)for(let row=0;row<2;row++)c.fillRect(x+l*u*3,y+u*(row*2+dir*l*.48),u*2.2,u*1.4);
      }
      for(let y=1;y<h;y+=4){c.fillStyle='#0208181c';c.fillRect(0,y,w,1)}
    }
    contact(side){
      const a=this.paddles[side];
      return {x:a.x+(side?-1:1)*this.r*1.3,y:a.y-this.r*.55};
    }
    bounce(side,lane){
      const {w,h}=this;
      const depth=side ? 2-lane : lane;
      return {x:w*(side ? .64 : .36),y:h*(.756+.056*depth)-this.r};
    }
    trajectory(f,t){
      const {who,spin,lane,serving}=f.shot, start=this.contact(who),end=this.contact(1-who);
      if(!serving)start.x+=(who?-1:1)*this.r*1.7;
      const a=this.bounce(who,1),b=this.bounce(1-who,lane);
      const peak=this.h*[.145,.22,.175,.128][spin];
      if(serving){
        if(t<.18)return arc(start,a,t/.18,this.h*.025);
        if(t<.77)return arc(a,b,(t-.18)/.59,this.h*.315);
      }else if(t<.77)return arc(start,b,t/.77,peak);
      return arc(b,end,(t-.77)/.23,this.h*.042);
    }
    launch(shot,ms){
      this.ball=null;this.mark=null;this.focus=null;
      this.rest();
      if(!shot.serving && !this.reduced.matches)this.portraits[shot.who].classList.add('strike');
      this.flight={shot,start:performance.now(),ms,bounce:0};
      this.burst(this.contact(shot.who),colors[shot.who],shot.spin===3?32:14);
      this.sound(shot.spin===3?2:1);
    }
    stopAt(side){this.rest();this.flight=null;this.ball=side}
    burst(p,color,n){
      if(this.reduced.matches)return;
      for(let i=0;i<n;i++){
        const a=Math.random()*2*Math.PI, v=this.r*(3+Math.random()*6);
        this.parts.push({x:p.x,y:p.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,time:performance.now(),color:i%3?color:'#fff7bd'});
      }
    }
    receive(event){
      const p=this.contact(event.who);
      this.burst(p,event.missed?'#ff4c37':colors[event.who],24);
      if(event.missed){this.miss={p,time:performance.now(),dir:event.who?1:-1};this.ball=null}
      else this.ball=event.who;
      const el=this.el.querySelector('#hit'+event.who);
      el.textContent=event.hit<0?'+'+(-event.hit):event.hit===0?'守住':'−'+event.hit;
      el.animate([{opacity:1,transform:'translateY(0)'},{opacity:1,offset:.63},{opacity:0,transform:'translateY(-24px)'}],{duration:900});
      if(!event.missed)this.sound(event.move.cost===2?2:0);
    }
    special(name,side){
      if(!this.reduced.matches && name!=='明鏡止水')this.portraits[side].classList.add('strike');
      const el=this.el.querySelector('#cutin');el.style.setProperty('--color',colors[side]);el.textContent=name;
      el.animate([{opacity:0,translate:'-15% 0'},{opacity:1,translate:'0 0',offset:.17},{opacity:1,translate:'0 0',offset:.74},{opacity:0,translate:'12% 0'}],{duration:this.reduced.matches?200:640});
    }
    table(){
      const {c,w,h}=this;
      const top=h*.715,front=h*.909,mid=w*.5,l=w*.222,r=w-l,lf=w*.288,rf=w-lf;
      const beam=c.createLinearGradient(l,0,r,0);
      beam.addColorStop(0,'#33e8ff');beam.addColorStop(.48,'#7293ff');beam.addColorStop(.52,'#caa0ff');beam.addColorStop(1,'#ff7753');
      for(const x of [w*.26,w*.711]){
        c.fillStyle='#071020';c.fillRect(x,front,w*.029,h*.1);
        c.fillStyle='#345682';c.fillRect(x+w*.007,front,w*.006,h*.1);
      }
      c.fillStyle='#07101e';c.fillRect(l-2,front-2,r-l+4,h*.055);
      c.fillStyle='#153665';c.fillRect(l,front,r-l,h*.037);
      c.fillStyle=beam;c.fillRect(l,front+h*.035,r-l,Math.max(2,h*.009));
      const surface=c.createLinearGradient(0,top,0,front);
      surface.addColorStop(0,'#1269ab');surface.addColorStop(1,'#104575');
      poly(c,surface,[lf,top],[rf,top],[r,front],[l,front]);
      c.strokeStyle='#b2eaff';c.lineWidth=Math.max(1.6,h*.008);c.stroke();
      line(c,{x:(lf+l)/2,y:(top+front)/2},{x:(rf+r)/2,y:(top+front)/2},'#89cde7',h*.006);
      for(const side of [0,1]){
        const x=side?r:l;
        line(c,{x,y:front},{x:side?rf:lf,y:top},side?'#ffd4b8':'#bafaff',w*.005);
        for(let j=0;j<4;j++){
          const offset=(side?-1:1)*(j*6+3)*this.r*.55;
          c.fillStyle=['#5aa0d5','#416ba3'][j%2];c.fillRect(x+offset,front+h*.011,this.r*1.5,h*.014);
        }
      }
      // 斜角可見的網帶與立柱
      const u=h*.14,x0=mid-u*.16,x1=mid+u*.16, far=top-h*.018,near=front+h*.021;
      poly(c,'#081b36d6',[x0,far-u],[x1,near-u],[x1,near],[x0,far]);
      for(let i=0;i<8;i++){
        const y=far-u*i/8;
        line(c,{x:x0,y},{x:x1,y:y+near-far},'#6693af',.9);
      }
      for(let i=0;i<=4;i++){
        const x=mix(x0,x1,i/4),y=mix(far,near,i/4);
        line(c,{x,y:y-u},{x,y},i%4?'#4f789c':'#04122b',i%4?1:5);
      }
      line(c,{x:x0,y:far-u},{x:x1,y:near-u},'#e9fcff',h*.012);
      c.fillStyle='#97dff5';c.fillRect(x1-u*.08,near-u,u*.15,u);
      c.fillStyle='#142a47';c.fillRect(x1-u*.14,near-u*.08,u*.3,u*.17);
      if(this.mark){
        const {side,lane}=this.mark,spot=this.bounce(side,lane);
        c.beginPath();c.ellipse(spot.x,spot.y+this.r,2.3*this.r,this.r*.8,0,0,2*Math.PI);
        c.fillStyle='#ffda5844';c.fill();c.strokeStyle='#ffe37c';c.lineWidth=1.7;c.stroke();
        c.fillStyle='#fff2a9';c.fillRect(spot.x-3,spot.y+this.r-1,6,2);
      }
    }
    trail(f,t){
      const {c,r}=this;
      let p=this.trajectory(f,t);
      const color=f.shot.spin===3?'#ffde66':colors[f.shot.who];
      for(let j=1;j<=20;j++){
        const p2=this.trajectory(f,Math.max(0,t-j*.012));
        c.globalAlpha=(1-j/21)*.86;
        line(c,p,p2,color,2*r*(1-j/21));
        if(j<11)line(c,p,p2,'#fff8b2',.7*r*(1-j/11));
        p=p2;
      }
      c.globalAlpha=1;
    }
    paint(time){
      this.frame=requestAnimationFrame(this.paint);
      if(!this.flight && !this.focus && !this.miss && !this.parts.length && time-this.prevTime<32)return;
      this.prevTime=time;
      if(this.reduced.matches && !this.flight && !this.focus && !this.miss && this.last===this.ball && this.lastMark===this.mark && this.lastWidth===this.w && this.lastHeight===this.h)return;
      const {w,h,c,flight:f,r,focus}=this;
      this.last=this.ball;this.lastMark=this.mark;this.lastWidth=w;this.lastHeight=h;
      c.clearRect(0,0,w,h);
      if(!this.reduced.matches){
        for(let i=0;i<40;i++){
          const side=i%2;
          const k=(time/2200+i*.367)%1;
          const x=(side?1:0)*w+(side?-1:1)*w*((i*.147)% .30-k*.029);
          const y=h*(.02+(i*.147)%1-.32*k);
          c.globalAlpha=Math.sin(k*3.1416)*.8;
          c.fillStyle=colors[side];c.fillRect(x,y,i%3===0?6:3,2);
        }
        c.globalAlpha=1;
      }
      this.table();
      let p;
      if(f){
        const t=clamp((time-f.start)/f.ms),shot=f.shot;
        if(shot.serving && t>=.18 && !f.bounce){
          this.burst(this.bounce(shot.who,1),'#77caff',6);this.sound(0);f.bounce=1;
        }
        if(t>=.77 && f.bounce!==2){
          this.burst(this.bounce(1-shot.who,shot.lane),'#ffde73',10);this.sound(0);f.bounce=2;
        }
        this.trail(f,t);p=this.trajectory(f,t);
        if(t===1)this.stopAt(1-shot.who);
      }else if(this.miss){
        const {time:start,p:a,dir}=this.miss,t=clamp((time-start)/330);
        p={x:a.x+dir*t*w*.43,y:a.y+h*t*t*.41};
        if(t===1){this.miss=null;this.lastWidth=null}
      }else if(this.ball!==null){
        p=this.contact(this.ball);
        if(this.pending && !this.reduced.matches){
          this.trail({shot:this.pending},1);
        }
        if(!this.reduced.matches)p.y+=Math.sin(time/315)*r*.32;
      }
      if(focus){
        const {side,q}=focus,col=q>=78?'#ffd850':colors[side],a=this.contact(side);
        glow(c,a.x,a.y,r*(4+q/9),col+'82');
        if(!this.reduced.matches){
          for(let j=0;j<9;j++){
            const ang=j*Math.PI*2/9+time*.002,dist=2+((time*.005+j*1.35)%6);
            const ray=i=>({x:a.x+Math.cos(ang)*i*r,y:a.y+Math.sin(ang)*i*r});
            line(c,ray(dist),ray(dist+q/36),col,r*.22);
          }
        }
      }
      if(p){
        glow(c,p.x,p.y,3.4*r,'#ffc229aa');
        circle(c,p,r*1.05,'#e48e23');circle(c,{x:p.x,y:p.y-r*.1},r,'#ffdb51');
        circle(c,{x:p.x-r*.15,y:p.y-r*.22},r*.74,'#fffeeb');
      }
      this.parts=this.parts.filter(b=>{
        const t=clamp((time-b.time)/370);
        if(t===1)return false;
        c.fillStyle=b.color;c.globalAlpha=1-t;
        c.fillRect(b.x+b.dx*t,b.y+b.dy*t+2*r*t*t,Math.max(2,r*.43),Math.max(2,r*.28));
        return true;
      });
      c.globalAlpha=1;
    }
  }
  window.Arena=Arena;
})();
