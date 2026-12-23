'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const court=$('court'), render=new PixelCourt.Renderer(court);
  const pressed=new Set(), pointers=new Map();
  let audio, sound=true, pendingRole=0;
  function unlock() {
    if (!sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch {audio=null}
  }
  function tone(hz,to,length,volume=.06,delay=0,type='sine') {
    if(!sound || !audio || audio.state!=='running') return;
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
    osc.type=type; osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+length);
    gain.gain.setValueAtTime(volume,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+length);
  }
  function onEvent(type,data) {
    render.effect(type,data);
    if(type==='bounce') tone(890,490,.066,.055);
    else if(type==='point') {
      const notes=data===0?[659,880,1175]:[392,330,262];
      notes.forEach((n,i)=>tone(n,n,.17,.05,i*.075,'triangle'));
    } else if(data.special) {
      tone(160,1040,.44,.085,0,'triangle');tone(1600,170,.36,.09,.4,'sawtooth');
    } else {
      tone(data.from?590:440,138,.085,.13,0,'triangle');
      tone(1400,510,.036,.045);
      if(data.quality==='perfect') tone(880,1320,.16,.04,.035);
    }
  }
  const single=new RallyMatch(onEvent), doubles=new RallyMatch(onEvent,Math.random,true);
  let game=new URLSearchParams(location.search).get('mode')==='doubles'?doubles:single;

  function switchMode(next) {
    if (game!==next) {
      unpress();
      if (game.phase==='play') game.paused=true;
      game=next;
      const url=new URL(location.href);
      if (game.doubles) url.searchParams.set('mode','doubles');
      else url.searchParams.delete('mode');
      history.replaceState(null,'',url);
      render.clear();
      lastKey='';
      scorePortraits();
      sync();
      render.draw(game,0);
    }
    focusCourt();
  }
  function label(el,t) {if(el.textContent!==String(t)) el.textContent=t}
  function active(el,value) {
    if(el.getAttribute('aria-pressed')!==String(value)) el.setAttribute('aria-pressed',value);
  }
  function icon(el,name) {el.querySelector('use').setAttribute('href','#i-'+name)}
  function focusCourt() {court.focus({preventScroll:true})}
  function unpress() {pressed.clear();pointers.clear();game.held=false}
  const modal=()=>document.querySelector('dialog[open]');
  const busy=()=>game.paused || !!modal();
  function pause() {
    if (game.phase==='over' || modal()) return;
    game.paused=!game.paused;
    unpress();sync();
  }
  function openDialog(id) {
    unpress();
    $(id).showModal();
  }
  function preview(role) {
    pendingRole=role;
    if (game.doubles) {
      const partner=$('partner');
      [...partner.children].forEach((option,i)=>option.disabled=i===role);
      if (partner.selectedIndex===role || partner.selectedIndex<0)
        partner.selectedIndex=(role+2)%athletes.length;
      previewTeam();
    }
    [...$('roster').children].forEach((el,i)=>active(el,i===role));
    const a=athletes[role];label($('profile'),a.skill+'　'+a.desc);
  }
  function previewTeam() {
    const trial=new RallyMatch(()=>{},Math.random,true);
    trial.reset(pendingRole,$('difficulty').selectedIndex,$('partner').selectedIndex);
    label($('teamPreview'),'對手 A　'+athletes[trial.lineup[1]].name+'　　 對手 B　'+athletes[trial.lineup[3]].name);
  }
  function settings() {
    $('difficulty').selectedIndex=game.level;
    if (game.doubles) $('partner').selectedIndex=game.partner;
    preview(game.role);
    openDialog('setup');
  }
  function scorePortraits() {
    document.body.setAttribute('data-mode',game.doubles?'double':'single');
    active($('single'),!game.doubles);
    active($('double'),game.doubles);
    label($('cpuTitle'),game.doubles?'CPU A':'CPU');
    if (game.doubles) {
      label($('name3'),athletes[game.partner].name);
      label($('name4'),athletes[game.lineup[3]].name);
    }
    PixelCourt.portrait($('p1'),game.role);
    PixelCourt.portrait($('p2'),game.rival,true);
    label($('name1'),athletes[game.role].name);
    label($('name2'),athletes[game.rival].name);
    label($('level'),['入門','穩定','高手'][game.level]);
  }
  function buildInputs() {
    $('single').onclick=()=>switchMode(single);
    $('double').onclick=()=>switchMode(doubles);
    $('partner').onchange=previewTeam;
    $('difficulty').onchange=()=>{if (game.doubles) previewTeam()};
    for (let i=0;i<9;i++) {
      const key=document.createElement('button'),c=i%3,r=Math.floor(i/3);
      key.setAttribute('aria-label',zoneName(c,r));
      key.title=zoneName(c,r);
      key.innerHTML='<svg aria-hidden="true"><use href="#i-aim"/></svg>';
      key.onclick=()=>{game.aimZone(c,r);focusCourt();sync()};
      $('grid').append(key);
    }
    spins.forEach((s,i)=>{
      const btn=document.createElement('button');
      btn.innerHTML='<kbd>'+(i+1)+'</kbd>'+s;
      btn.onclick=()=>{game.spin=i;sync();focusCourt()};
      $('spins').append(btn);
    });
    athletes.forEach((a,i)=>{
      const btn=document.createElement('button');
      btn.innerHTML='<canvas width="32" height="30"></canvas>'+a.name;
      btn.onclick=()=>preview(i);
      PixelCourt.portrait(btn.firstChild,i);
      $('roster').append(btn);
      const option=document.createElement('option');
      option.textContent=a.name+'　·　'+['空球控制','斜線快攻','下旋放短','側旋變線','上旋快攻'][i];
      $('partner').append(option);
    });
    for(const id of ['choose','opponent','settings']) $(id).onclick=settings;
    $('new').onclick=()=>{
      game.reset(pendingRole,$('difficulty').selectedIndex,$('partner').selectedIndex);
      render.clear();scorePortraits();sync();$('setup').close();
    };
    $('sound').onclick=()=>{
      sound=!sound;active($('sound'),sound);icon($('sound'),sound?'sound':'mute');
      if(sound) {unlock();tone(659,880,.15)}
      focusCourt();
    };
    $('help').onclick=()=>openDialog('instructions');
    $('bgm').onclick=()=>openDialog('music');
    document.querySelectorAll('dialog').forEach(d=>{
      d.addEventListener('close',focusCourt);
      d.addEventListener('click',e=>{
        const r=d.getBoundingClientRect();
        if(e.target===d && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) d.close();
      });
    });
    $('assist').onclick=()=>{game.assist=!game.assist;sync();focusCourt()};
    $('pause').onclick=()=>{pause();focusCourt()};
    $('laser').onclick=()=>{game.toggleSkill();sync();focusCourt()};
    $('hit').onclick=()=>{unlock();game.hit();sync();focusCourt()};
    actionPointer($('hit'),()=>game.hit());
  }
  // Respond to touch at pointer-down, without also registering its synthetic click.
  function actionPointer(btn,action) {
    const keyboardClick=btn.onclick;
    btn.onclick=e=>{if(e.detail===0) keyboardClick()};
    btn.onpointerdown=e=>{
      if(e.button!==0 || btn.disabled) return;
      e.preventDefault();unlock();action();sync();focusCourt();
    };
  }
  function status() {
    if(game.paused) return ['比賽暫停','按 P 或繼續'];
    if(game.phase==='over') return [game.lastPoint===0?'本局勝利':'對手勝出','按再戰一局重新挑戰'];
    if(game.phase==='ready') {
      const deuce=Math.min(...game.score)>=10 && game.score[0]===game.score[1];
      const point=deuce?'平分加賽':Math.max(...game.score)>=10?'局點':null;
      if (game.doubles) {
        const server=game.serverId;
        const pair=slotNames[server]+' 發 → '+slotNames[game.next(server)]+' 接';
        return [pair,point || (server===0?'瞄準左半桌發球':'按開始回合')];
      }
      return [game.server?'對手發球':'我方發球',point || (game.server?'準備好再按接發球':'選好落點，按發球或空白鍵')];
    }
    const b=game.ball;
    if(b.special) return [athletes[game.role].skill,'必殺技發動！'];
    if (game.doubles && !game.incoming) {
      const receiver=slotNames[game.turn];
      const title=b.quality==='perfect'?'完美擊球！':slotNames[b.hitter]+' · '+b.spin;
      return [title,receiver+' 接球'+(game.next(game.turn)===0?'，你準備':'')];
    }
    if(game.incoming) {
      const tip=game.early?'太早了，再揮一次':game.remaining<=.16?'現在揮拍！':game.remaining<=.32?'進入擊球區':'看準落桌時機';
      return [(game.doubles?'輪到你':'來球')+' · '+b.spin,tip];
    }
    return [{serve:'發球',block:'自動擋回',drive:'快攻',perfect:'完美擊球！'}[b.quality]+' · '+b.spin,
      game.energy===100?(game.armed?'必殺技已預備':'必殺技就緒'):'瞄準下一板'];
  }
  let lastKey='',lastBanner='';
  function sync() {
    const [message,tip]=status();
    const key=[game.doubles,game.turn,game.partner,game.role,game.rival,game.phase,game.paused,...game.score,game.rally,game.energy,
      game.spin,game.row,game.col,game.assist,game.armed,game.freeze>0,message,tip].join('/');
    if (lastKey===key) return;
    lastKey=key;
    const playing=game.phase==='play',over=game.phase==='over',a=athletes[game.role];
    label($('you'),game.score[0]);label($('ai'),game.score[1]);
    label($('rally'),String(game.rally).padStart(2,'0')); label($('best'),game.best);
    for (let id=0;id<game.players.length;id++)
      $('serve'+(id+1)).style.visibility=game.serverId===id&&!over?'visible':'hidden';
    label($('status'),message);label($('tip'),tip);
    label($('target'),game.zone(game.col,game.row));
    if (game.doubles) {
      const route=$('turnTrack').children;
      for (let i=0;i<4;i++) {
        const slot=(game.serverId+i)%4;
        const item=route[2*i];
        label(item,slotNames[slot]);
        item.setAttribute('data-team',slot%2?'red':'blue');
        item.setAttribute('aria-current',String(!over && slot===game.turn));
      }
    }
    label($('aimHeading'),game.servingCross?'斜線發球':'落點控制');
    label($('aimHint'),game.servingCross?'九宮格對應左半桌，發球後恢復全桌':'點選對面球桌，或用方向鍵瞄準');
    [...$('grid').children].forEach((el,i)=>{
      const name=game.zone(i%3,Math.floor(i/3));
      if (el.title!==name) {el.title=name;el.setAttribute('aria-label',name)}
      active(el,i===game.row*3+game.col);
    });
    [...$('spins').children].forEach((el,i)=>active(el,i===game.spin));
    active($('assist'),game.assist);
    label($('skill'),game.armed?'已預備':a.skill);
    label($('energyText'),game.energy+'%');
    $('meter').firstChild.style.width=game.energy+'%';
    $('laser').disabled=game.energy<100 || over || game.paused;
    $('laser').title=a.skill+'　'+a.desc;
    active($('laser'),game.armed);
    const otherTurn=game.doubles && playing && !game.incoming;
    $('hit').disabled=game.paused || otherTurn;
    const action=game.doubles && game.serverId!==0?'開始回合':game.server?'接發球':'發球';
    label($('hit').querySelector('strong'),over?'再戰一局':otherTurn?slotNames[game.turn]+' 接球':playing?'揮拍':action);
    icon($('hit'),playing?'bolt':'play');
    $('pause').disabled=over;
    label($('pause').querySelector('span'),game.paused?'繼續':'暫停');
    icon($('pause'),game.paused?'play':'pause');
    const banner=game.paused?'暫停':over?(game.score[0]>game.score[1]?'勝利！':'再接再厲'):'';
    if(lastBanner!==banner) {
      lastBanner=banner;
      $('banner').hidden=!banner;
      label($('banner').firstChild,banner);
      label($('banner').lastChild,over?game.score.join('  –  ')+'　最長來回 '+game.best+' 板':'按 P 或繼續回到比賽');
    }
    $('cut').hidden=game.freeze<=0 || game.paused;
    label($('cut'),a.skill);
  }

  function pointOnCourt(e) {
    const rect=court.getBoundingClientRect();
    return PixelCourt.inverse((e.clientX-rect.left)*400/rect.width,(e.clientY-rect.top)*304/rect.height);
  }
  function moveControl(e) {
    const kind=pointers.get(e.pointerId);
    if(!kind || busy()) return;
    const [x,y]=pointOnCourt(e);
    if(kind==='aim') game.aimAt(x,-y);
    else {game.manualX=clamp(x,-1.08,1.08);game.held=true}
    sync();
  }
  court.addEventListener('pointerdown',e=>{
    if(e.button!==0 || busy()) return;
    e.preventDefault();focusCourt();
    const [x,y]=pointOnCourt(e);
    if(y<0 && (y< -1.15 || Math.abs(x)>1.15)) return;
    pointers.set(e.pointerId,y<0?'aim':'move');
    court.setPointerCapture(e.pointerId);
    moveControl(e);
  });
  court.addEventListener('pointermove',moveControl);
  for(const k of ['pointerup','pointercancel','lostpointercapture']) court.addEventListener(k,e=>{
    pointers.delete(e.pointerId);
    game.held=[...pointers.values()].includes('move');
  });
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  window.addEventListener('keydown',e=>{
    if (modal() || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    const k=e.code;
    if (k==='Space' && e.target.closest?.('button,a,select,input')) return;
    if (!dirs[k] && !['Space','KeyA','KeyD','KeyP','KeyL'].includes(k) && !/^(Digit[1-6]|Numpad[1-9])$/.test(k)) return;
    e.preventDefault();
    if(e.repeat) return;
    if(k==='KeyP') {pause();return}
    if (busy()) return;
    pressed.add(k);
    if(k==='Space') {unlock();game.hit()}
    else if(k==='KeyL') game.toggleSkill();
    else if(dirs[k]) game.aimZone(game.col+dirs[k][0],game.row+dirs[k][1]);
    else if(k.startsWith('Digit')) game.spin=Number(k.at(-1))-1;
    else if(k.startsWith('Numpad')) {
      const i=Number(k.at(-1))-1;
      game.aimZone(i%3,2-Math.floor(i/3));
    }
    sync();
  });
  window.addEventListener('keyup',e=>pressed.delete(e.code));
  function blur() {
    unpress();
    if(game.phase==='play' && !game.paused && !modal()) pause();
  }
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) blur()});
  let prev=0;
  function frame(now) {
    const dt=Math.min(.06,(now-prev)/1000);
    prev=now;
    if(!busy()) {
      const axis=Number(pressed.has('KeyD'))-Number(pressed.has('KeyA'));
      // Small steps keep a single missed frame from skipping an impact.
      for(let rest=dt;rest>0;rest-=1/120) game.tick(Math.min(rest,1/120),axis);
      sync();render.draw(game,dt);
    }
    requestAnimationFrame(frame);
  }
  buildInputs();scorePortraits();sync();render.draw(game,0);requestAnimationFrame(frame);
})();
