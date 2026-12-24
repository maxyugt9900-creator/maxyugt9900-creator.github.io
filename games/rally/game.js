(() => {
  'use strict';
  const {Match,quick,sweet,counter,charge,spins,lanes,levels}=window.Rally;
  const $=id=>document.getElementById(id);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const moves=all('.move'), sides=all('.side'), aims=all('#aim button'), levelsUI=all('#levels button');
  const sv=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const get=(key,def)=>{try{return localStorage.getItem('rally-v1-'+key)??def}catch{return def}};
  const save=(key,v)=>{try{localStorage.setItem('rally-v1-'+key,v)}catch{}};
  let enabled=get('effects','on')==='on', context, bank;
  function audioUI(){
    $('audio').setAttribute('aria-pressed',enabled);
    $('audio').innerHTML=sv(enabled?'sound':'silent');
  }
  function unlock(){
    if(!enabled)return;
    try{
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        fetch('rally/hits.mp3').then(r=>r.arrayBuffer()).then(a=>context.decodeAudioData(a))
          .then(buffer=>{bank=buffer}).catch(()=>{enabled=false;audioUI()});
      }
      if(context.state==='suspended')context.resume().catch(()=>{});
    }catch{enabled=false;audioUI()}
  }
  function effect(n){
    if(!enabled||!context||!bank)return;
    const s=context.createBufferSource(),amp=context.createGain();
    s.buffer=bank; amp.gain.value=[.38,.76,.96][n];
    s.connect(amp);amp.connect(context.destination);s.start(0,[.032,.85,1.73][n],.33);
  }
  audioUI();
  $('audio').onclick=()=>{enabled=!enabled;save('effects',enabled?'on':'off');audioUI();if(enabled){unlock();effect(0)}};
  const arena=new Arena($('field'),effect);
  const littleBall='<path fill="#ffab30" d="M23 2h5v1h2v2h1v5h-1v1h-2v1h-5v-1h-2V9h-1V5h1V3h2z"/><path fill="#fffcd6" d="M23 2h5v1h1v5h-1v2h-5V9h-2V4h2z"/>';
  const paddle=color=>'<path fill="#a47147" d="M3 27l10-10 4 4L7 32H3z"/><path fill="#ffc77a" d="M2 27l10-10 3 3L5 30H2z"/><path fill="#0a1226" d="M7 11h2V8h3V6h9v2h3v3h2v8h-2v3h-3v3H10v-3H7z"/><path fill="'+color+'" d="M8 12h2V9h3V7h7v2h3v2h2v7h-2v3h-3v2h-8v-2H9v-3H8z"/><path fill="#fff" opacity=".8" d="M10 12h2v-2h3v-2h5v2h-4v2h-3v3h-3z"/><path fill="#101735" opacity=".5" d="M12 20h6v-2h3v-3h2v4h-2v2h-3v2h-6z"/>';
  const icons={
    block:'<path fill="#51e3ff" d="M1 3h8v2h5v2h4l-5 8H7v-2H4V9H1zm19 17h3v-4h5v2h-2v4h-3v5h-3z"/>'+paddle('#2ba8f6')+littleBall,
    push:'<path fill="#2ebadc" d="M1 7h13v3H1zm2 6h20v3H3zM0 19h16v3H0z"/>'+paddle('#ff5851')+'<path fill="#fff1b4" d="M14 2h11v2H14zm-4 3h11v2H10z"/>'+littleBall,
    flick:paddle('#40d1b9')+'<path fill="#47fff0" d="M5 24h9v-2h5v-2h3v-4h2V9h4v10h-2v3h-3v2h-4v2h-6v1H5z"/><path fill="#d3fffc" d="M15 27h6v-2h4v-3h2v-3h2v5h-2v2h-5v2h-7z"/>'+littleBall,
    guard:'<path fill="#c49aff" d="M14 2h4v2h5v2h6v11h-2v5h-3v3h-3v2h-3v3h-4v-3h-3v-2H8v-3H5v-5H3V6h6V4h5z"/><path fill="#522e9b" d="M14 5h4v2h5v2h3v8h-2v4h-3v2h-3v3h-4v-3h-3v-2H8v-4H6V9h3V7h5z"/><path fill="#e5deff" d="M15 7h2v5h2v2h4v2h-4v2h-2v5h-2v-5h-2v-2H9v-2h4v-2h2z"/>',
    speed:'<path fill="#218da6" d="M1 24h10v3H1zm5-7h13v3H6zm-5-6h13v3H1z"/><path fill="#68f6ff" d="M0 18h7v-3h5v-3h4V8h8v5h-7v3h-5v3H7v2H0zm10 6h6v-3h4v-3h5v3h-4v3h-4v2h-7z"/>'+littleBall,
    chop:'<g transform="translate(0 32) scale(1 -1)">'+paddle('#35d4ec')+'</g><path fill="#54ffcf" d="M1 5h6v2h4v2h3v3h3v4h2v4h-4v-3h-3v-5H8V9H1zM13 22h8v2h-2v3h-2v3h-2v-3h-2z"/>'+littleBall,
    loop:'<path fill="#ec89ff" d="M2 22h3v-8h3V9h5V6h12v3H14v3h-4v4H8v9H6v3H2z"/><path fill="#9c81ff" d="M11 25h4v-6h2v-5h7v3h-4v4h-2v6h-7z"/>'+littleBall,
    laser:'<path fill="#ff6322" d="M1 26h5v-5h3v-4h3v-5h5V8h6V4h7v9h-4v3h-3v4h-5v4h-7v3H6v3H1z"/><path fill="#ffce40" d="M3 27l19-22 5 7zm2-9L15 3v7zm13 9 9-11h4z"/><path fill="#fffebb" d="M6 25 24 5l4 4z"/>'+littleBall
  };
  const art=key=>'<svg viewBox="0 0 32 32" class="skill" aria-hidden="true" shape-rendering="crispEdges">'+icons[key]+'</svg>';

  let g, selected, lane, running=false, hold=null, version=0, raf=0;
  let level=Number(get('level','1')),pick;
  if(!Number.isInteger(level)||!levels[level])level=1;
  const modals=()=>$('manual').open||$('settings').open;
  const ready=()=>!running && !modals() && !g.over && g.winner===null && g.actor===0;
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,arena.reduced.matches?Math.min(ms,230):ms));
  const duration=shot=>arena.reduced.matches?180:shot.spin===3?385:shot.serving?735:560;
  function score(){
    sides.forEach((el,i)=>{
      const p=g.player[i];
      el.querySelector('.track>div').style.width=p.stance+'%';
      el.querySelector('.status b').textContent=p.stance;
      el.querySelector('.ki').setAttribute('aria-label','鬥氣 '+p.ki+' 格');
      el.querySelectorAll('.ki i').forEach((t,k)=>t.classList.toggle('on',k<p.ki));
      document.querySelectorAll('.numbers span')[i].textContent=p.score;
    });
  }
  function caption(top,title,sub,tone=''){
    $('turn').textContent=top;
    $('title').textContent=title;
    $('title').dataset.tone=tone;
    $('subtitle').textContent=sub;
  }
  const rally=()=> '第 '+String(Math.max(g.hits,1)).padStart(2,'0')+' 拍';
  const position=n=>lanes[n]+(n===1?'':'位');
  const detail=s=>position(s.lane)+' ‧ 威力 '+s.power;
  const word=()=>g.shot?'接球':g.serving?'發球':'回擊';
  function showShot(s){
    const name=s.spin===3?s.name:s.serving?['快球發球','上旋發球','下旋發球'][s.spin]:s.name;
    caption(rally()+'　'+(s.who?'赤羽':'心流')+(s.serving?'發球':'回擊'),name,detail(s),s.spin===3?'gold':s.who?'red':'cyan');
  }
  function forecast(q){
    if(running||g.winner!==null)return;
    let text='',danger=false;
    if(g.shot){
      const loss=g.impact(selected,q);
      danger=loss>=g.active.stance;
      text=danger?'架勢會歸零':loss<0?'回復架勢 '+(-loss):!loss?'必接成功':'預計架勢 −'+loss;
    }else text='出球威力 '+g.power(selected,q);
    $('forecast').textContent=(q>=sweet?'完美！':hold?'':'輕點　')+text;
    $('forecast').classList.toggle('danger',danger);
  }
  function meter(q){
    $('fill').style.width=q+'%';
    $('meter').querySelector('i').style.left='calc('+q+'% - 2px)';
    $('meter').setAttribute('aria-valuenow',q);
    $('value').textContent=q+'%';
    $('deck').classList.toggle('hot',q>=sweet);
  }
  function lockUI(busy){
    running=busy;
    $('deck').classList.toggle('busy',busy);
    $('go').disabled=busy;
    moves.forEach((el,i)=>el.disabled=busy||!g.can(i));
    aims.forEach(el=>el.disabled=busy);
    if(busy){
      $('action').textContent='出拍中…';
      $('forecast').textContent='';
      $('aim').hidden=true;
    }
  }
  function choose(i){
    if(running||hold||!g.can(i))return;
    selected=i;
    moves.forEach((v,j)=>v.setAttribute('aria-pressed',String(j===i)));
    const move=g.options[i];
    if(g.shot){
      const right=counter(g.shot);
      const loss=g.impact(i,quick);
      if(i===3)$('advice').innerHTML='消耗 2 格鬥氣，<b>必定接球</b>並回復架勢。';
      else if(i!==right)$('advice').innerHTML=spins[g.shot.spin]+'來球，試試<b>'+g.options[right].name+'</b>。';
      else if(loss>=g.active.stance){
        $('advice').textContent=g.impact(i,100)<g.active.stance?'蓄氣到金色區，守住這一拍！':g.can(3)?'架勢不足，用明鏡止水救球！':'架勢不足，這一拍已守不住。';
      }else $('advice').innerHTML='剋制'+spins[g.shot.spin]+'！接住可<b>'+(g.active.ki<3?'補 1 格鬥氣':'保留滿格鬥氣')+'</b>。';
    }else{
      $('advice').innerHTML='赤羽守<b>'+lanes[g.player[1].pos]+'</b>，'+(move.spin===3?'瞄準空檔使出必殺！':'打向空檔讓她多跑幾步。');
    }
    forecast(quick);
  }
  function aim(i){
    if(running||hold||g.shot)return;
    lane=i;
    aims.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    arena.mark={side:1,lane};
    forecast(quick);
  }
  function drawMoves(incoming){
    moves.forEach((el,i)=>{
      const move=g.options[i],ok=g.can(i);
      el.classList.toggle('locked',!ok);
      el.classList.toggle('suggested',!!incoming && counter(incoming)===i);
      let cost=move.cost?'<span class="cost">'+(ok?'':sv('lock'))+'<i>'+move.cost+'</i></span>':'';
      const hint=move.hint||(spins[move.spin]+'・威力 '+g.power(i,quick)+(move.gain?'<em>◆+1</em>':''));
      el.innerHTML=art(move.icon)+'<span><strong>'+move.name+'</strong><small>'+hint+'</small></span>'+cost;
      const label=move.name+' '+el.querySelector('small').textContent+(move.cost?' 消耗 '+move.cost+' 格鬥氣':'');
      el.setAttribute('aria-label',label+(ok?'':' 鬥氣不足'));
      el.title=label;
    });
  }
  function promptTurn(result){
    const incoming=g.shot;
    arena.stopAt(0);arena.focus=null;
    arena.pending=incoming;
    arena.mark=null;
    if(incoming)showShot(incoming);
    else if(g.serving)caption('第 '+(g.total+1)+' 球','輪到你發球','選擇球路與落點','cyan');
    else caption(rally()+'　接球成功',result.perfect?'完美接球':result.move.name,result.perfect?'回擊威力 +6':result.delta>0?'鬥氣 +1':result.hit<0?'架勢 +'+(-result.hit):'準備回擊',result.perfect?'gold':'cyan');
    $('phase').textContent=word()+'行動';
    $('action').textContent='按住蓄氣';
    $('release').textContent='放開'+word();
    $('aim').hidden=!!incoming;
    $('advice').textContent='';
    drawMoves(incoming);
    lockUI(false);
    meter(0);
    if(!incoming)aim(1);
    choose(incoming && g.total===0 && g.hits===1 ? counter(incoming) : 0);
  }
  function endPoint(event){
    const won=g.winner===0, shot=event.shot;
    const why=(won?'赤羽':'心流')+'沒能接住「'+shot.name+'」，架勢歸零。';
    $('deck').hidden=true;$('result').hidden=false;
    caption(g.over?'對戰結束':'第 '+g.total+' 球',won?'心流得分':'赤羽得分','來回 '+g.hits+' 拍',won?'cyan':'red');
    $('outcome').textContent=g.over?(won?'拿下勝利！':'本局落敗'):(g.server===Math.floor(g.total/2)%2?'交換發球':'繼續對決');
    $('reason').textContent=why;
    $('records').innerHTML=g.over?
      '<span>最長 '+g.stats.longest+' 拍</span><span>完美 '+g.stats.perfect+' 次</span><span>雷射光束 '+g.stats.lasers+' 次</span>':
      '<span>下一球　'+(Math.floor(g.total/2)%2===0?'赤羽':'心流')+'發球</span><span>保留鬥氣　'+g.player[0].ki+' / 3</span>';
    $('next').textContent=g.over?'再戰一局　↻':'下一球　→';
    running=false;
  }
  async function computerServe(v){
    lockUI(true);
    $('phase').textContent='準備接球';
    $('advice').textContent='等赤羽發球後，依旋轉選擇接球招式。';
    $('action').textContent='赤羽發球';
    const plan=g.computer(),shot=g.act(plan.i,plan.q,plan.lane);
    drawMoves(shot);
    moves.forEach(el=>el.setAttribute("aria-pressed","false"));
    meter(0);score();showShot(shot);
    const ms=duration(shot);
    arena.launch(shot,ms);
    await delay(ms+40);
    if(v===version)promptTurn();
  }
  function startPoint(){
    cancelHold();
    const v=++version;
    arena.reset();score();
    $('result').hidden=true;$('deck').hidden=false;
    g.server===1 ? computerServe(v) : promptTurn();
  }
  function newMatch(){
    g=new Match(level);
    $('level').textContent=levels[level].name;
    $('config').title=levels[level].name+'・難度與重開';
    startPoint();
  }
  async function play(q){
    if(!ready())return;
    const v=version;
    const event=g.act(selected,q,lane);
    if(!event)return;
    arena.pending=null;arena.mark=null;
    lockUI(true);
    meter(q);
    $('phase').textContent=event.move.name;
    $('advice').textContent=event.perfect?'完美蓄氣！':q===quick?'穩定出拍':'蓄氣 '+q+'%';
    score();
    if(event.type==='receive'){
      if(event.move.cost){
        arena.special(event.move.name,0);
        await delay(570);if(v!==version)return;
      }
      arena.receive(event);
      caption(rally(),event.missed?'接球失誤':event.read?'成功化解':'接住了',event.move.name,event.missed?'red':'cyan');
      await delay(event.missed?710:420);if(v!==version)return;
      if(event.missed)endPoint(event);
      else promptTurn(event);
      return;
    }
    if(event.spin===3){
      arena.special(event.name,0);
      await delay(590);if(v!==version)return;
    }
    caption(rally()+'　'+(event.perfect?'完美出拍':'心流出拍'),event.name,detail(event),event.spin===3?'gold':'cyan');
    let ms=duration(event);
    arena.launch(event,ms);
    await delay(ms+35);if(v!==version)return;
    arena.stopAt(1);
    const defend=g.computer();
    const cpuMove=g.options[defend.i];
    if(defend.i===3){
      arena.special(cpuMove.name,1);
      await delay(580);if(v!==version)return;
    }
    const response=g.act(defend.i,defend.q);
    arena.receive(response);score();
    $('action').textContent='赤羽行動中';
    $('phase').textContent='對手接球';
    $('advice').textContent=response.missed?'赤羽架勢歸零！':response.read?'赤羽看穿球路，接住了。':'赤羽用'+response.move.name+'接住了。';
    caption(rally()+'　赤羽接球',response.missed?'突破防守':response.move.name,
      response.hit<0?'架勢 +'+(-response.hit):'架勢 −'+response.hit,response.missed?'gold':'red');
    await delay(620);if(v!==version)return;
    if(response.missed){endPoint(response);return}
    const plan=g.computer();
    const shot=g.act(plan.i,plan.q,plan.lane);
    $('phase').textContent='對手蓄氣';
    $('advice').textContent='赤羽瞄準你的'+position(shot.lane)+'。';
    caption('赤羽蓄氣',shot.name,spins[shot.spin]+' ‧ 威力 '+shot.power,'red');
    const start=performance.now(),wait=arena.reduced.matches?170:475;
    await new Promise(done=>{
      function ramp(t){
        if(v!==version)return done();
        const progress=Math.min(1,Math.max(0,(t-start)/wait));
        arena.focus={side:1,q:progress*shot.q};
        if(progress<1)requestAnimationFrame(ramp);
        else done();
      }
      requestAnimationFrame(ramp);
    });
    if(v!==version)return;
    if(shot.spin===3){
      arena.special(shot.name,1);
      await delay(590);if(v!==version)return;
    }
    score();showShot(shot);ms=duration(shot);arena.launch(shot,ms);
    $('phase').textContent='對手回擊';$('advice').textContent='看清來球旋轉，準備接球。';
    await delay(ms+40);if(v!==version)return;
    promptTurn();
  }

  function updateCharge(t){
    if(!hold)return;
    const q=charge(Math.max(0,t-hold.at));
    arena.focus={side:0,q};meter(q);forecast(q);
    $('action').textContent=q>=sweet?'完美時機':'蓄氣中';
    raf=requestAnimationFrame(updateCharge);
  }
  function begin(id){
    if(!ready()||hold)return;
    unlock();
    hold={at:performance.now(),id};
    $('deck').classList.add('holding');
    updateCharge(hold.at);
  }
  function cancelHold(){
    if(!hold)return;
    hold=null;cancelAnimationFrame(raf);
    arena.focus=null;meter(0);$('action').textContent='按住蓄氣';
    $('deck').classList.remove('holding');
    forecast(quick);
  }
  function release(id){
    if(!hold||hold.id!==id)return;
    const elapsed=performance.now()-hold.at;
    const q=elapsed<190?quick:charge(elapsed);
    cancelHold();play(q);
  }
  const go=$('go');
  go.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!ready())return;
    e.preventDefault();
    go.setPointerCapture(e.pointerId);begin(e.pointerId);
  });
  go.addEventListener('pointerup',e=>release(e.pointerId));
  for(const ev of ['pointercancel','lostpointercapture'])go.addEventListener(ev,e=>{
    if(hold?.id===e.pointerId)cancelHold();
  });
  go.addEventListener('contextmenu',e=>e.preventDefault());
  go.addEventListener('click',e=>{
    if(e.detail===0 && !hold && ready()){unlock();play(quick)}
  });
  window.addEventListener('blur',cancelHold);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHold()});
  moves.forEach((el,i)=>el.onclick=()=>{choose(i);unlock()});
  aims.forEach((el,i)=>el.onclick=()=>aim(i));
  $('next').onclick=()=>{
    if(g.winner===null || running || modals())return;
    unlock();
    if(g.over)newMatch();
    else {g.nextPoint();startPoint()}
  };
  $('info').onclick=()=>{cancelHold();$('manual').showModal()};
  const showLevels=i=>{
    pick=i;
    levelsUI.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  };
  $('config').onclick=()=>{cancelHold();showLevels(level);$('settings').showModal()};
  levelsUI.forEach((el,i)=>el.onclick=()=>showLevels(i));
  $('newMatch').onclick=()=>{
    $('settings').close();level=pick;save('level',level);unlock();newMatch();
  };
  all('.close').forEach(el=>el.onclick=()=>el.closest('dialog').close());
  document.addEventListener('keydown',e=>{
    if(modals()||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='Escape'){cancelHold();return}
    if(e.code==='Space'){
      e.preventDefault();
      if(e.repeat)return;
      if(!$('result').hidden)$('next').click();
      else begin('keyboard');
    }else if(ready()&&!e.repeat){
      if(/^[1-4]$/.test(e.key)){choose(Number(e.key)-1);unlock()}
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        if(!g.shot)aim((lane+(e.key==='ArrowLeft'?2:1))%3);
      }
    }
  });
  document.addEventListener('keyup',e=>{
    if(e.code==='Space'){e.preventDefault();release('keyboard')}
  });
  newMatch();
})();
