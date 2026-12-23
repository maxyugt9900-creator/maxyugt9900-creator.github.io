'use strict';
// Table coordinates: x goes left to right, y from the CPU (-1) to the player (+1).
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a,b,t) => a+(b-a)*t;
const stepTo = (a,b,amount) => a+clamp(b-a,-amount,amount);
const athletes = [
  { name:'心流', skill:'雷射光束', desc:'高速無旋直球，瞄準空檔一擊穿透。', kit:['#093767','#1162b2','#1da3f5','#73edff'], trim:'#ffde46', hair:['#0b1029','#1a2441','#394976','#677ea8'] },
  { name:'玄鋒將軍', skill:'將軍拔劍', desc:'從所在位置急斬對角長球，逼對手橫移。', kit:['#521739','#9e2948','#cf4053','#ff9264'], trim:'#ffcd57', hair:['#251732','#502f3e','#885157','#cb8770'] },
  { name:'水月', skill:'放短球', desc:'貼網下旋，第二跳前迫使對手衝上來。', kit:['#393a76','#6573c6','#b5deee','#f7faff'], trim:'#5bfffb', hair:['#15133f','#3c2c82','#6a55bc','#b798ff'] },
  { name:'疾風', skill:'旋風側旋', desc:'帶強烈側拐，落桌後加大橫移。', kit:['#123f45','#137265','#26bd7f','#79ed9c'], trim:'#def965', hair:['#093244','#115260','#198787','#70dac3'] },
  { name:'赤焰', skill:'爆裂弧圈', desc:'強烈上旋，落桌後向底線加速。', kit:['#6c193c','#bc253e','#f94a39','#ff9960'], trim:'#ffe38a', hair:['#501431','#991e36','#e73729','#ff8541'] }
];
const spins = ['ANTI','上旋','下旋','左側旋','右側旋','空球'];
const rotation = [[0,0],[1,0],[-1,0],[0,-1],[0,1],[0,0]];
function spinName(top,side) {
  return spins[top>.12?1:top<-.12?2:side<-.12?3:side>.12?4:5];
}
const aimX = [-.78,0,.78], aimD = [.84,.54,.25];
const zoneName = (c,r) => [
  ['左長球','中路長球','右長球'],
  ['左中段','正中央','右中段'],
  ['左短球','中路短球','右短球']
][r][c];

// Slot order is also the legal hitting order. Even slots are on the near side.
const slotNames=['你','對手 A','隊友','對手 B'];
const serviceX=[-.84,-.5,-.16];
const serviceLabel=(c,r)=>['外角','中間','內角'][c]+['長球','中段','短球'][r];

class RallyMatch {
  constructor(event = ()=>{}, random = Math.random, doubles = false) {
    this.doubles = doubles;
    this.event = event;
    this.random = random;
    this.assist = true;
    this.reset(0,1);
  }
  reset(role,difficulty,partner=this.partner) {
    this.role = role;
    this.level = difficulty;
    this.rival = (role+[2,4,1][difficulty])%athletes.length;
    this.lineup=[role,this.rival];
    if (this.doubles) {
      this.partner=athletes[partner] && partner!==role ? partner : (role+2)%athletes.length;
      const remaining=[4,3,1,2,0].filter(id=>id!==role && id!==this.partner);
      this.rival=remaining.includes(this.rival)?this.rival:remaining[0];
      this.lineup=[role,this.rival,this.partner,remaining.find(id=>id!==this.rival)];
    }
    this.score = [0,0];
    this.best = this.rally = this.server = this.energy = this.spin = 0;
    this.returnAim = {x:aimX[2], d:aimD[0]};
    this.serviceAim = {x:serviceX[1], d:aimD[0]};
    this.lastPoint = null;
    this.paused = false;
    this.prepare();
  }
  prepare() {
    this.phase = 'ready';
    this.players = this.lineup.map((role,id)=>{
      const start=id===this.serverId || id===this.next(this.serverId);
      const side=id%2?-1:1;
      return {role, x:this.doubles ? side*(start ? .54 : -.65) : 0,
        forward:0, move:0, swing:0, reach:0, exit:-side, retreat:0};
    });
    this.ball = null;
    this.armed = false;
    this.blocks = 0;
    this.freeze = this.windup = this.early = 0;
    this.manualX = 0;
    this.held = false;
  }
  get serverId() {
    if (!this.doubles) return this.server;
    const total=this.score[0]+this.score[1];
    return (total<20 ? Math.floor(total/2) : 10+total-20)%4;
  }
  next(slot) {return (slot+1)%this.lineup.length}
  get turn() {return this.ball?.to ?? this.serverId}
  get servingCross() {return this.doubles && this.phase==='ready' && this.serverId===0}
  get aim() {return this.servingCross?this.serviceAim:this.returnAim}
  zone(c,r) {return this.servingCross ? serviceLabel(c,r) : zoneName(c,r)}
  get col() {
    const x=this.servingCross ? 2*this.aim.x+1 : this.aim.x;
    return x<-.333?0:x>.333?2:1;
  }
  get row() {return this.aim.d>.666?0:this.aim.d>.333?1:2}
  get remaining() {return this.ball ? this.ball.duration-this.ball.t : Infinity}
  get incoming() {return this.ball?.to===0}
  aimZone(col,row) {
    this.aimAt((this.servingCross?serviceX:aimX)[clamp(col,0,2)],aimD[clamp(row,0,2)]);
  }
  aimAt(x,d) {
    if (this.servingCross) this.serviceAim={x:clamp(x,-.93,-.07),d:clamp(d,.22,.9)};
    else this.returnAim={x:clamp(x,-.91,.91),d:clamp(d,.22,.9)};
  }
  toggleSkill() {
    if (!this.paused && this.energy===100 && this.phase!=='over') this.armed = !this.armed;
  }
  hit() {
    if (this.paused || this.freeze>0) return;
    if (this.phase==='over') {this.reset(this.role,this.level); return}
    if (this.phase==='ready') {
      this.phase = 'play';
      this.lastPoint = null;
      this.rally = 0;
      this.shoot(this.serverId,true);
    } else if (this.incoming) {
      this.windup = .32;
      this.players[0].swing = .19;
      this.early = this.remaining>.32 ? .24 : 0;
    }
  }
  partnerAim(to) {
    // Choose independently of the user's placement, spin and special.
    const side=this.players[to].x>0?-1:1;
    const roll=this.random();
    const x=(roll<.72?side:-side)*(.34+this.random()*.52);
    const spin=[5,1,2,x<0?3:4,1][this.partner];
    const d=this.partner===2 && this.random()<.62 ? .26 : .48+this.random()*.36;
    return {x,d,spin};
  }
  computerAim(to) {
    const level = this.level;
    // Repeated passive blocks let the opponent prepare a wide attack.
    if (this.blocks>=3-level || this.rally>=14 && this.rally%4<2) {
      const dir = this.players[to].x>0?-1:1;
      return {x:dir*(.82+this.random()*.09),d:.79+this.random()*.1,spin:1};
    }
    const far = this.random()<[.28,.48,.7][level];
    const side = far ? (this.players[to].x>0?-1:1) : (this.random()<.5?-1:1);
    const x = side*(.08+this.random()*[.53,.69,.8][level]);
    const d = this.random()<[.09,.21,.28][level] ? .24+this.random()*.09 : .46+this.random()*.41;
    const modes = [[5,5,1,2],[1,2,3,4,5],[1,1,3,4,2]][level];
    const spin = modes[Math.floor(this.random()*modes.length)];
    return {x,d,spin};
  }
  shoot(hitter,serve=false) {
    const from=hitter%2, to=this.next(hitter);
    const me=hitter===0, dir=from?1:-1;
    const prev = this.ball;
    const actor = this.players[hitter];
    const special = me && !serve && this.armed;
    const attack = me && !serve && this.windup>0;
    const perfect = attack && this.windup>=.17;
    const quality = special?'skill':serve?'serve':!me?'cpu':perfect?'perfect':attack?'drive':'block';
    if(me) this.blocks = quality==='block'?this.blocks+1:0;
    const x0 = serve ? clamp(actor.x,-.92,.92) : prev.endX;
    const y0 = serve ? -.99*dir : prev.endY;
    const target=serve && this.doubles ? this.serviceAim : this.returnAim;
    let {x,d,spin} = me ? {...target,spin:this.spin}
      : hitter===2 ? this.partnerAim(to) : this.computerAim(to);
    if (this.doubles && serve && !me) x=dir*(.27+this.random()*.49);
    if (this.doubles) actor.exit=Math.sign(x0) || (from?1:-1);
    let [top,side] = rotation[spin];
    if (!spin && prev) {top = -.75*prev.top; side = -.75*prev.side}
    // The selected spot is the actual bounce. A passive block leaves a safety margin.
    if (quality==='block') {x*=.74; d=mix(.54,d,.72)}
    if (!serve) {
      this.rally++;
      this.best = Math.max(this.best,this.rally);
    }
    let speed = serve ? 1.14 : 1.14+Math.min(.32,.021*this.rally);
    if (from && !serve) speed += [-.12,0,.16][this.level]+Math.min(.36,.13*this.blocks);
    if (hitter===2 && !serve) {
      const goWide=Math.abs(x)>.7 && this.random() < .62;
      speed += goWide ? .37 : this.partner===4 ? .12 : .02;
    }
    if (this.doubles && !serve && from && this.rally>=12)
      speed+=Math.min(.38,(this.rally-11)*.025);
    if (me && !serve) {
      if (special) {
        this.armed = false;
        this.energy = 0;
        this.freeze = .44;
        speed = [2.38,2.04,1.28,1.67,1.9][this.role];
        top = [0,0,-1.5,0,1.9][this.role];
        side = this.role===3 ? (x<0?-1.9:1.9) : 0;
        if (this.role===1) {x=x0>0?-.89:.89; d=.88}
        if (this.role===2) d=.22;
      } else {
        this.energy = Math.min(100,this.energy+(perfect?32:attack?23:14)+(this.doubles?8:0));
        speed += perfect?.46:attack?.26:-.03;
      }
    }
    // Use independent times for the flight and the post-bounce segment.
    // A serve also hits the server's half. A short ball requires stepping in.
    const drop = special && this.role===2;
    const endDepth = drop ? .46 : .66+.41*(d-.22)/.68;
    const endX = clamp(x+(x-x0)*(.095+.09*(1-d))+side*.105,-1.13,1.13);
    const flight = (.72+.09*d+(serve?.05:0))/speed;
    const after = drop ? .23 : (.43-.13*d)/(speed*(1+top*.26));
    const b = this.ball = {
      hitter,to,from,x0,y0,x,d,y: y0,posX:x0,z:12,top,side,quality,special,
      endY:endDepth*dir,endX,flight,duration:flight+after,t:0,serve,bounced:false,
      first:serve?flight*.26:0,firstBounce:false,spin:spinName(top,side)
    };
    actor.swing = .26;
    actor.reach = x0-actor.x;
    this.windup = this.early = 0;
    if (!from) {
      // Read the angle with a delay. A sudden change from deep to short costs time.
      b.delay = [.31,.235,.155][this.level]+(special?.06:0);
      b.error = (this.random()-.5)*[.32,.21,.12][this.level];
    }
    if (this.doubles && hitter===0 && !special && !serve)
      b.delay+=[0,-.018,.03][this.level];
    if (to===2) {
      b.delay=.175;
      b.error=(this.random()-.5)*.18;
    }
    this.event('hit',b);
  }
  point(winner) {
    this.score[winner]++;
    this.lastPoint = winner;
    const points = this.score[0]+this.score[1];
    this.server = Math.floor(points>=20?points-20:points/2)%2;
    this.prepare();
    if (this.score[winner]>=11 && Math.abs(this.score[0]-this.score[1])>=2) this.phase = 'over';
    this.event('point',winner);
  }
  positionBall(b) {
    const dir = b.from?1:-1;
    if (b.t<b.flight) {
      const u = b.t/b.flight;
      b.posX = mix(b.x0,b.x,u)-b.side*.18*Math.sin(Math.PI*u);
      if (this.doubles && b.serve) {
        // The first bounce must also land in the server's own right half.
        const firstX=-dir*.36;
        const k=b.first/b.flight;
        b.posX=u<k ? mix(b.x0,firstX,u/k)
          : mix(firstX,b.x,(u-k)/(1-k))-b.side*.11*Math.sin(Math.PI*(u-k)/(1-k));
      }
      b.y = mix(b.y0,dir*b.d,u);
      let v = u;
      if (b.serve && b.t<b.first) {
        v = b.t/b.first;
        b.z = 13*(1-v)+4*v*(1-v)*3;
      } else {
        if (b.serve) v=(b.t-b.first)/(b.flight-b.first);
        // An arc peaking near the net keeps even short serves above the tape.
        const height = b.special && this.role===0 ? 20 : 22+4*Math.abs(b.top);
        b.z = (b.serve?0:12)*(1-v)+4*v*(1-v)*height;
      }
    } else {
      const u = Math.min(1,(b.t-b.flight)/(b.duration-b.flight));
      b.posX = mix(b.x,b.endX,u);
      b.y = mix(dir*b.d,b.endY,u);
      b.z = u*12+Math.sin(u*Math.PI)*(7-2*b.top);
    }
  }
  run(actor,dest,speed,forward,approach,dt) {
    const before=actor.x;
    actor.x=stepTo(actor.x,clamp(dest,-1.08,1.08),dt*speed);
    actor.move=dt ? (actor.x-before)/dt : 0;
    actor.forward=stepTo(actor.forward,forward,dt*approach);
    actor.swing=Math.max(0,actor.swing-dt);
  }
  movePairs(dt,axis) {
    const b=this.ball;
    if (!b) return;
    const waiting=this.next(b.to);
    for (let id=0;id<4;id++) {
      const actor=this.players[id];
      const receive=id===b.to, nextUp=id===waiting;
      const onDeck=receive || nextUp;
      // Yield after contact, then circle behind the partner until the next turn.
      const manual=id===0 && onDeck && (axis || this.held);
      const read=receive && b.t>(id===0 ? .165 : b.delay);
      const forward=receive && b.t>.14 ? Math.max(0,1-Math.abs(b.endY)) : 0;
      let goal=actor.x, rate=1.8;
      if (manual) {
        goal=axis?axis*1.1:this.manualX;
        rate=3.65;
      } else if (!onDeck) {
        const partner=this.players[id^2];
        if (Math.abs(partner.x)>.57 && partner.x*actor.exit>0 && actor.swing<=0)
          actor.exit=-actor.exit;
        goal=actor.exit*.95;
        rate=2.15;
      } else if (nextUp) {
        goal=0;
        rate=2.05;
      } else if (read && (id!==0 || this.assist)) {
        goal=b.endX+(id===0?0:b.error);
        if (id===0) rate=[1.41,1.22,1.20][this.level];
        else if (id===2) rate=1.53;
        else rate=[1.36,1.64,1.81][this.level];
      }
      actor.retreat=stepTo(actor.retreat,onDeck?0:1,dt*4);
      this.run(actor,goal,rate,forward,id%2?[.55,.76,1.02][this.level]:1.06,dt);
    }
  }
  move(dt,axis) {
    if (this.doubles) return this.movePairs(dt,axis);
    const [p,c] = this.players, b = this.ball;
    const incoming = this.incoming, auto = this.assist && !this.held && !axis;
    let goal = p.x, rate = 3.65;
    if (axis) goal = axis*1.1;
    else if (this.held) goal = this.manualX;
    else if (auto && this.phase==='play') {
      if (incoming && b.t>.165) {
        goal = b.endX;
        rate = [1.41,1.26,1.2][this.level];
      } else if (!incoming) {
        goal = 0;
        rate = .66;
      }
    }
    const read = b && !incoming && b.t>b.delay;
    this.run(p,goal,rate,incoming && b.t>.14?Math.max(0,1-b.endY):0,1.06,dt);
    this.run(c,read?b.endX+b.error:b && !incoming?c.x:0,read?[1.36,1.62,1.975][this.level]:.8,
        read?Math.max(0,1+b.endY):0,[.55,.76,1.02][this.level],dt);
  }
  tick(dt,axis=0) {
    if (this.paused || this.phase==='over') return;
    if (this.freeze>0) {this.freeze=Math.max(0,this.freeze-dt);return}
    this.move(dt,axis);
    this.windup = Math.max(0,this.windup-dt);
    this.early = Math.max(0,this.early-dt);
    const b = this.ball;
    if (!b) return;
    b.t += dt;
    this.positionBall(b);
    if (b.serve && !b.firstBounce && b.t>=b.first) {
      b.firstBounce = true;
      this.event('bounce',b);
    }
    if (!b.bounced && b.t>=b.flight) {
      b.bounced = true;
      this.event('bounce',b);
    }
    if (b.t>=b.duration) {
      const who = b.to, receiver = this.players[who];
      const reach = who===2 ? .24 : who ? [.19,.215,.24][this.level] : this.windup>0 || this.armed ? .34 : .215;
      const distance = Math.hypot(receiver.x-b.endX,Math.max(0,1-Math.abs(b.endY)-receiver.forward)*1.55);
      if (distance<=reach) this.shoot(who);
      else this.point(b.from);
    }
  }
}
