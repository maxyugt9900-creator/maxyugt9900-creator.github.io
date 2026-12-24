// 單打規則。球路、架勢與 AI 共用這個純邏輯層，不依賴畫面或計時器。
(() => {
  'use strict';
  const lanes = ['正手', '中路', '反手'];
  const spins = ['快球', '上旋', '下旋', '必殺'];
  const receptions = [
    {name:'正手嗑球', icon:'block', hint:'化解快球、必殺', cost:0},
    {name:'反手快推', icon:'push', hint:'壓制上旋', cost:0},
    {name:'正手刮打', icon:'flick', hint:'挑起下旋', cost:0},
    {name:'明鏡止水', icon:'guard', hint:'必接・回復架勢', cost:2}
  ];
  const attacks = [
    {name:'快推長球', icon:'speed', spin:0, base:59, cost:0},
    {name:'擺短下旋', icon:'chop', spin:2, base:46, cost:0, gain:1},
    {name:'弧圈強攻', icon:'loop', spin:1, base:76, cost:1},
    {name:'雷射光束', icon:'laser', spin:3, base:101, cost:3}
  ];
  const serves = [
    {name:'長球急衝', icon:'speed', spin:0, base:47, cost:0},
    {name:'下旋短球', icon:'chop', spin:2, base:39, cost:0, gain:1},
    {name:'側上旋球', icon:'loop', spin:1, base:58, cost:1},
    {name:'逆旋突襲', icon:'flick', spin:2, base:71, cost:2}
  ];
  const levels = [
    {name:'練習', read:0.32, perfect:.03, strong:.25, range:[33,58], save:0},
    {name:'標準', read:0.65, perfect:.17, strong:.68, range:[45,75], save:.25},
    {name:'強敵', read:0.89, perfect:.34, strong:.9, range:[57,77], save:.60}
  ];
  const target = 5, quick = 55, sweet = 78, maxKi = 3;
  const cap = (v, max) => Math.min(max, Math.max(0,v));
  const charge = elapsed => {
    const phase = (elapsed % 1800)/900;
    return Math.round(30+70*(1-Math.abs(1-phase)));
  };
  const quality = q => q >= sweet ? 100 : q;
  const counter = shot => shot.spin === 3 ? 0 : shot.spin;
  const fighter = () => ({score:0, ki:0, stance:100, pos:1, last:null, bonus:0});
  class Match {
    constructor(level=1, random=Math.random){
      this.level = levels[level] || levels[1];
      this.random = random;
      this.player = [fighter(),fighter()];
      this.stats = {longest:0, perfect:0, lasers:0, read:0, receives:0};
      this.nextPoint();
    }
    get total(){return this.player[0].score+this.player[1].score}
    nextPoint(){
      if (this.over) return;
      this.server = Math.floor(this.total/2)%2 === 0 ? 1 : 0;
      for(const side of this.player) Object.assign(side,{stance:100,pos:1,last:null,bonus:0});
      this.hits=0; this.shot=null; this.winner=null; this.actor=this.server;
    }
    get serving(){return !this.hits}
    get over(){return this.player.some(v=>v.score>=target)}
    get options(){return this.shot ? receptions : this.serving ? serves : attacks}
    get active(){return this.player[this.actor]}
    can(i){return this.winner===null && !!this.options[i] && this.options[i].cost<=this.active.ki}
    power(i,q){
      return this.options[i].base + Math.round((quality(q)-quick)*.35) + this.active.bonus;
    }
    // 跑位越遠越難接。相持時壓力漸增，不能靠同一招一直守。
    impact(i,q){
      const s=this.shot, side=this.active;
      if(i===3) return -Math.min(100-side.stance,q>=sweet?35:20);
      const block = (i===counter(s)?32:8) + Math.round(quality(q)*.27);
      const footwork = Math.abs(side.pos-s.lane)*6;
      const pressure = Math.min(28,2*(this.hits-1));
      return Math.max(6,s.power-block+9+footwork+pressure);
    }
    act(i,q,lane=1){
      if(!this.can(i) || !Number.isInteger(lane) || !lanes[lane] || !(q>=0 && q<=100)) return null;
      const who=this.actor, p=this.active, move=this.options[i], perfect=q>=sweet;
      const before=p.ki;
      p.ki-=move.cost;
      if(who===0 && perfect) this.stats.perfect++;
      if(this.shot){
        const shot=this.shot, hit=this.impact(i,q), read=i===counter(shot);
        p.stance=cap(p.stance-hit,100);
        p.pos=shot.lane;
        if(who===0){this.stats.receives++; if(read)this.stats.read++}
        const missed=p.stance===0;
        if(missed){
          this.winner=1-who;
          this.player[this.winner].score++;
        } else {
          if(read) p.ki=cap(p.ki+1,maxKi);
          p.bonus=perfect?6:0;
        }
        this.shot=null;
        return {type:'receive',who,move,read,perfect,shot,hit,missed,delta:p.ki-before,q};
      }
      const power=this.power(i,q), serving=this.serving;
      const shot={type:'shot',who,move,spin:move.spin,power,lane,perfect,q,serving,
        name: who===1 && move.spin===3 ? '焰羽重殺' : move.name,
        repeated:p.last?.spin===move.spin && p.last.lane===lane};
      p.ki=cap(p.ki+(move.gain||0)+(perfect?1:0),maxKi);
      p.bonus=0;
      p.last={spin:move.spin,lane};
      this.shot=shot;
      this.hits++;
      this.stats.longest=Math.max(this.stats.longest,this.hits);
      if(move.spin===3 && who===0)this.stats.lasers++;
      this.actor=1-who;
      return shot;
    }
    computer(){
      if(this.actor!==1 || this.winner!==null)return null;
      const rng=this.random, side=this.active, lv=this.level;
      const q=rng()<lv.perfect ? 90 : Math.round(lv.range[0]+rng()*(lv.range[1]-lv.range[0]));
      if(this.shot){
        const correct=counter(this.shot);
        let i = rng()<lv.read+(this.shot.repeated ? .28 : 0) ? correct : (correct+1+Math.floor(rng()*2))%3;
        if(this.can(3) && this.impact(i,q)>=side.stance && rng()<lv.save)i=3;
        return {i,q};
      }
      // 第一次發球固定，讓玩家從辨識下旋開始。
      if(this.serving && this.total===0)return {i:1,q:quick,lane:2};
      let i;
      if(this.can(3) && rng()<lv.strong+.18)i=3;
      else if(this.can(2) && rng()<lv.strong*.67)i=2;
      else i=rng()<(side.ki>1 ? .76 : .5)?0:1;
      const pos=this.player[0].pos;
      const lane=pos!==1 && rng()<lv.strong*.68 ? 2-pos : Math.floor(rng()*3);
      return {i,q,lane};
    }
  }
  const rules={Match,target,quick,sweet,maxKi,charge,counter,lanes,spins,levels};
  if(typeof module!=='undefined')module.exports=rules;
  else window.Rally=rules;
})();
