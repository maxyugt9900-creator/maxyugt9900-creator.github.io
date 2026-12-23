'use strict';
// A fixed-resolution 2D court. Sprites and scenery share the same pixel grid.
const PixelCourt = (()=>{
  const W=400,H=304,ink='#090d2a',light='#fff9cf',gold='#ffe348';
  let g;
  const round = Math.round;
  function box(x,y,w,h,color) {
    g.fillStyle=color; g.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,ex,ey,col,size=1) {
    const n=Math.max(1,Math.abs(round(ex-x)),Math.abs(round(ey-y)));
    for(let i=0;i<=n;i++) box(mix(x,ex,i/n),mix(y,ey,i/n),size,size,col);
  }
  function oval(x,y,w,h,color) {
    for(let j=-h;j<=h;j++) {
      const a=round(Math.sqrt(1-(j/(h+.35))**2)*w);
      box(x-a,y+j,a*2+1,1,color);
    }
  }
  const font={
    A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',
    F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',
    K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',
    P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
    U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',
    Z:'1f01020408101f','!':'04040404040004','0':'0e11131519110e','1':'040c040404040e',
    '2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e'
  };
  function letters(str,x,y,scale,color,slant=0,weight=0) {
    let start=x-(str.length*6-1)*scale/2;
    for(const char of str) {
      const glyph=font[char];
      if (glyph) for(let j=0;j<7;j++) {
        const bits=parseInt(glyph.slice(j*2,j*2+2),16);
        for(let i=0;i<5;i++) if (bits&(16>>i))
          box(start+i*scale+(6-j)*slant,y+j*scale,scale+weight,scale,Array.isArray(color)?color[j]:color);
      }
      start+=scale*6;
    }
  }
  function headline(str,y,color=gold) {
    const x=197;
    for (let i=-2;i<=2;i++) for (let j=-2;j<=4;j++) letters(str,x+i,y+j,3,ink,.8,1);
    letters(str,x,y+2,3,'#b34a30',.8,1);
    letters(str,x,y,3,[light,light,'#fff394',color,color,'#ffcb38','#ffaf2b'],.8,1);
  }
  function stamp(data,x,y,palette) {
    data.forEach((row,dy)=>{
      for(let dx=0;dx<row.length;dx++) if(palette[row[dx]]) box(x+dx,y+dy,1,1,palette[row[dx]]);
    });
  }
  const surface = (x,y)=>[round(200+x*(101+16*y)),round(171+70*y)];
  const inverse = (x,y)=>{const depth=(y-171)/70;return [(x-200)/(101+16*depth),depth]};
  // Paint the static sunset, grandstand, floor and table once.
  function stadium() {
    let seed=4311;
    function rand(n) {seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
    const sky=['#43377a','#60468f','#85509b','#af589c','#d96896','#f57a88','#ff927a','#ffad75','#ffd07d','#ffe59a'];
    sky.forEach((c,i)=>{
      box(0,i*5,W,6,c);
      if (i) for(let k=0;k<34;k++) box(rand(W),i*5-rand(3),rand(13),1,c);
    });
    oval(269,32,18,18,'#ffba73'); oval(269,32,16,16,'#ffdc82'); oval(269,32,14,14,'#fff7ad');
    for(let j=0;j<30;j++) {
      const x=rand(W),y=rand(32);
      for(let k=0;k<5;k++) box(x+rand(24)-10,y-rand(4),rand(30)+1,rand(2)+1,y<19?'#f380a2':'#ffb57d');
      box(x-8,y+1,rand(44)+8,1,'#ffcd8c');
    }
    for (let i=0;i<25;i++) box(rand(W),rand(19),1,1,'#ffe7b0');
    for(let x=0;x<W;x++) {
      const h=round(5*Math.sin(x/23)+4*Math.sin(x/16)+2*Math.sin(x/5));
      box(x,39+h+rand(2),1,20,'#ae5a85');
      box(x,44+round(h*.6)+rand(2),1,17,'#69487d');
    }
    for(let i=0;i<83;i++) {
      const x=rand(405),y=rand(14)+31,w=4+rand(10),c=['#64437b','#754576','#473b72'][rand(3)];
      box(x,y,w,52-y,c);
      box(x,y,1,52-y,x<269?'#443971':'#fe9284');
      for(let j=y+2;j<48;j+=3) for(let k=x+2;k<x+w-1;k+=3)
        if(rand(4)===0) box(k,j,1+rand(2),1,'#ffba83');
    }
    // Twin lower wings, open arch and narrow spire of the harbor skyline.
    const tower='#272958';
    box(126,3,1,16,tower);box(125,9,3,8,tower);box(122,13,9,25,tower);box(120,19,13,15,tower);
    box(116,25,8,26,tower);box(129,25,8,26,tower);box(117,22,4,8,tower);box(132,22,4,8,tower);
    for(let j=0;j<4;j++) {
      box(121+j,32+j,11-j*2,2,tower);
      box(124+j*2,15,1,16,'#463c69');
    }
    for(let y=27;y<49;y+=3) for(let x of [117,119,121,131,133,135]) box(x,y,1,1,rand(3)?'#796184':'#ffae72');
    for (let x of [22,79,314,358]) {
      const d=x<200?1:-1, h=x===79?19:26;
      const crane='#322753';
      line(x,52,x+4*d,h+1,crane,2);line(x+13*d,52,x+4*d,h+1,crane,2);
      line(x-7*d,h+8,x+32*d,h+4,crane,2);line(x+4*d,h,x+25*d,h+5,crane);
      line(x+4*d,h,x-7*d,h+9,crane);
      box(x+26*d,h+6,1,9,crane);box(x+26*d-1,h+14,3,2,crane);
      box(x+4*d,h,2,1,'#ff7382');
    }
    box(0,50,400,8,'#8d577e');
    for(let i=0;i<150;i++) box(rand(W),50+rand(6),2+rand(14),1,rand(4)?'#c06a89':'#f9a38a');
    for(let i=0;i<9;i++) box(250+rand(25),50+rand(6),5+rand(18),1,'#ffcf83');
    // Floodlights
    for(let x of [46,354]) {
      const s=x<200?1:-1;
      line(x,12,x-8*s,62,'#191f49',4);line(x+5,12,x+7-6*s,63,'#191f49',2);
      for(let y=18;y<61;y+=6) line(x-round((y-12)/6)*s,y,x+7-round((y-12)/8)*s,y,'#29305e');
      box(x-16,4,35,15,'#11173b');box(x-15,5,33,12,'#766295');
      for(let j=0;j<2;j++) for(let k=0;k<6;k++) {
        const sx=x-13+k*5,sy=6+j*5;
        box(sx-1,sy-1,6,6,'#f6c4ac');box(sx,sy,4,4,'#fffce1');
      }
      g.globalAlpha=.1;
      for(let j=0;j<56;j++) box(x-13+s*j*.78-j*.4,18+j,29+j*.8,1,'#ffe7bc');
      g.globalAlpha=1;
    }
    box(0,57,W,247,'#141534');box(0,57,W,1,'#d58cb0');
    function fan(x,y) {
      const tee=['#2f3980','#514da0','#397f99','#963e63','#276382','#2f3263','#935670'][rand(7)];
      const skin=['#db8b72','#ae6571','#ffc585','#935577'][rand(4)];
      box(x-1,y,5,4,'#121533');box(x,y+2,3,2,skin);box(x,y+1,2,1,'#604669');
      box(x-1,y+4,5,3,tee);box(x,y+4,2,1,skin);
      if(rand(7)===0) {box(x+4,y+1,1,4,tee);box(x+4,y,1,1,skin)}
    }
    for(let j=0;j<3;j++) {
      box(0,61+7*j,W,1,'#393767');
      for(let i=0;i<60;i++) fan(i*7+rand(3),55+j*7+rand(3));
    }
    box(0,77,W,16,'#111632');box(0,77,W,2,'#53a7b6');box(0,79,W,1,'#e0faff');
    for(let i=0;i<6;i++) box(i*74-22,81,72,10,i%2?'#26336b':'#443665');
    letters('HEARTFLOW',86,82,1,'#ffe595',.36);letters('KAOHSIUNG',313,82,1,'#bbf5ff',.34);
    for(let i=0;i<5;i++) for(let x of [149,221]) line(x+i*7,88,x+i*7+3,83,i%2?'#ee6587':'#fcce75',3);
    for(let y=93;y<H;y++) {
      const w=151+(y-93)*.56;
      const shade=['#434888','#3a4486','#324181','#303b7a','#2c3773','#283368','#202c5e'][Math.floor((y-93)/31)];
      box(200-w,y,2*w,1,shade);
      for(let s of [-1,1]) {
        const edge=200+s*w;
        box(edge-2,y,4,1,'#151b46'); box(edge-2-s*5,y,4,1,'#6476a8');
        box(edge-2-s*10,y,3,1,'#32406a');
      }
    }
    for(let x=-150;x<=150;x+=25) line(200+x,93,200+x*1.8,H,'#b9bfff14');
    for(let y of [102,119,140,166,198,238,287]) {
      const w=139+(y-93)*.56;
      box(200-w,y,2*w,1,'#0d1c482f');
    }
    for(let i=0;i<720;i++) {
      const y=93+rand(212),w=Math.min(193,133+(y-93)*.56);
      box(200-w+rand(2*w),y,2+rand(8),1,i%2?'#c1d8ff0d':'#14205114');
    }
    for(let s of [-1,1]) {
      for(let y=86;y<180;y+=8) for(let x=0;x<40-(y-92)*.55;x+=7) fan(s<0?x:397-x,y+rand(2));
      line(200+s*149,80,200+s*214,194,'#0e163b',4);
      line(200+s*149,80,200+s*214,194,s<0?'#46d9ed':'#f9788c',2);
      line(200+s*130,96,200+s*240,304,'#98acf288',2);
      for(let y of [149,220,280]) for(let i=0;i<3;i++) {
        const x=200+s*(111+(y-94)*.52);
        line(x-i*3*s,y+i*6,x+13*s-i*3*s,y+i*6,'#8491d262',3);
      }
    }
    box(70,96,260,2,'#8292d5');box(0,280,400,2,'#58639d');
    oval(201,244,144,22,'#10183388');
    for(let x of [95,300]) {
      box(x,238,9,24,ink);box(x+1,239,6,19,'#36436a');box(x+2,241,2,16,'#778bac');
      box(x-2,259,13,5,ink);box(x,259,9,2,'#7785b1');
    }
  }
  function table() {
    box(114,100,173,1,ink);
    box(81,241,239,10,ink);box(83,242,235,6,'#13355b');box(85,243,231,2,'#2487a1');
    for(let j=0;j<=140;j++) {
      const w=round(85+32*j/140);
      box(200-w-2,101+j,2*w+5,1,ink);
      box(200-w,101+j,2*w+1,1,'#e1fffa');
      if (j>1 && j<139) {
        const col=['#207998','#1b819e','#16849e','#1487a2','#14849f','#157f9c','#137998','#127495'][Math.floor(j/18)];
        box(202-w,101+j,2*w-3,1,col);
        box(200,101+j,1,1,'#b3edec');
      }
    }
    box(83,240,235,2,'#ddffff');
    box(85,242,231,1,'#57c9d1');
    for(let s of [-1,1]) {
      box(200+s*100-4,245,9,2,'#8ba6c2');
      for(let i=1;i<4;i++) box(200+s*100-6+3*i,246,1,1,ink);
    }
  }
  function net() {
    box(91,160,219,13,'#082348bd');
    for(let i=92;i<310;i+=3) box(i,160,1,12,'#7098b8');
    for(let j=161;j<173;j+=3) box(92,j,218,1,'#7098b8');
    box(90,159,221,2,'#f6fbeb');box(91,161,219,1,'#98c1da');
    for(let x of [90,310]) {
      box(x-3,158,7,19,ink);box(x-2,159,5,15,'#526d8f');box(x-2,160,1,14,'#a7bed3');
      box(x-3,157,7,3,'#a1c2d2');box(x-2,157,4,1,light);
      box(x-4,172,9,3,ink);box(x-2,172,5,1,'#b0a299');
    }
  }
  function layer(paint) {
    const c=document.createElement('canvas');
    c.width=W;c.height=H;
    g=c.getContext('2d');
    paint();
    return c;
  }
  const bg=layer(stadium), board=layer(table);
  const prompts=['POINT!','CPU +1','READY!'].map(str=>layer(()=>headline(str,188)));
  // The head, jersey and racket are separate parts so arm and footwork frames
  // can follow the actual contact point without stretching a bitmap.
  const face = [
    '     ##############     ',
    '   ##22222222222222##   ',
    '  #222222222222222222#  ',
    ' #22222222222222222222# ',
    ' #22222222222222222222# ',
    '#2222222222222222222222#',
    '#2222222222222222222222#',
    '#11221dbbbbbbbbbbd12211#',
    ' #11bbaaaaaaaaaaaabb11# ',
    ' #1baaaaaaaacaaaaaaab1# ',
    ' #1bbaaaaaaaaaaaaaabb1# ',
    ' #1b###aaaaaaaaaa###b1# ',
    ' ###aaw###aaaa###waa### ',
    '#ba#aww#jwbaabwj#wwa#ab#',
    '#bd#aww##waaaaw##wwa#db#',
    ' #bbabwjjwaaaawjjwbabb# ',
    '  ##baabbbaababbbaab##  ',
    '    #baaaaadaaaaaab#    ',
    '    #bbaaaaaaaaaabb#    ',
    '     #bbaa####aabb#     ',
    '      ##baaaaaab##      ',
    '        ##bbbb##        ',
    '          ####          '
  ];
  const styles=[
    [
      '       #     ##    #     ',
      '   #  #2# ###32# ##2#    ',
      '  #2##332#332222#232# #  ',
      '  #223432232232222222#2# ',
      ' #123333232223222223222# ',
      '#1122222222132333322221# ',
      ' #123332222122222222111##',
      '#1122222121111222211111# ',
      ' #111221112211111121111# ',
      ' #111112111#2111121111#  ',
      '  #11#11#11 #11#11#11#   ',
      '  #1# #1 #   #1 #1 #1#   ',
      '   #   #      #  #  #    '
    ],[
      '          #####          ',
      '        ##43332##        ',
      '       #432222221#       ',
      '      #33221212221#      ',
      '     #3322111112221#     ',
      '    #21ttttttttttt12#    ',
      '   #12232222222232221#   ',
      '  #1343222222222233321#  ',
      ' #132222221112222222211# ',
      '#13222111211121111222211#',
      '#1122111111 111111122211#',
      ' #11111#         #11111# ',
      ' #111#             #111# ',
      '  #1#               #1#  '
    ],[
      '          #######        ',
      '       ###3343322##      ',
      '     ##334443333222#     ',
      '    #343333232222222#    ',
      '   #33222222222233222#   ',
      '  #3323322222222233222#  ',
      ' #232322222222222222221# ',
      ' #223222222223122222221# ',
      ' #232222122231112221221# ',
      ' #22222122221#111121221# ',
      ' #2211122211#  #1111221# ',
      ' #21112211##     ###121# ',
      ' #211111##          #11# ',
      ' #11####             #1# '
    ],[
      '        #  ##  ####    # ',
      '      ##2##23##3332####2#',
      '    ##332333443332222221#',
      '  ##3332222222322222221# ',
      ' #33322222222222222211## ',
      '#1322222221111222222211# ',
      ' #122111112222111111111# ',
      ' #111122222222221111111# ',
      ' #ttttttttttttttttttttt# ',
      ' #twwwwtttttttttttttttt# ',
      ' #111111111111111111111# ',
      '  #11#   #1# #11#  #11#  '
    ],[
      '     #       #      ##   ',
      ' #  #2#  #  #3#   ##3#   ',
      ' #3##32##3##332# #332# # ',
      ' #23333233434332#2332##2#',
      '  #234322333323322332321#',
      ' #123332223332222222221# ',
      '#1122222112221222111111##',
      ' #121112221112221122221# ',
      '#1122232111222111112211# ',
      ' #1112211#1221#12111111# ',
      '  #1111#  #11# #11#11##  ',
      '  #1#11#   #1#  #1##1#   ',
      '   # #1#    #    #  #    '
    ]
  ];
  const shirt=[
    '       ##########       ',
    '    ###2bbaaaabb2###    ',
    '  ##4tt32######23tt4##  ',
    ' #44334tt222222tt43344# ',
    ' #4333344tttttt4433333# ',
    ' #33333334444443333223# ',
    ' #23233333333333333222# ',
    '  #223333333333333222#  ',
    '  #223333333333333222#  ',
    '  #123333333333333222#  ',
    '   #2333333333333221#   ',
    '   #2223333333332221#   ',
    '   #t22233333332221t#   ',
    '   #2tt2233333221tt1#   ',
    '   #222tt222222tt211#   ',
    '  #222222tttttt221111#  ',
    '  #122221122221111111#  ',
    '   ##################   '
  ];
  function palette(id) {
    const a=athletes[id];
    return {'#':ink,1:a.hair[0],2:a.hair[1],3:a.hair[2],4:a.hair[3],a:'#ffcb8c',b:'#e38b68',
      d:'#a44f56',c:'#ffe3a5',w:'#fffbe3',t:a.trim,j:id===2?'#3dacd2':'#6c4b55'};
  }
  function jersey(id,x,y,back) {
    const a=athletes[id];
    stamp(shirt,x-12,y,{'#':ink,1:a.kit[0],2:a.kit[1],3:a.kit[2],4:a.kit[3],a:'#ffcc97',b:'#c76a58',t:a.trim});
    if (back) {
      letters('0'+(id+1),x,y+6,1,a.kit[0]);
      letters('0'+(id+1),x,y+5,1,id===2?'#443c9f':light);
    } else {box(x+3,y+7,4,3,a.trim);box(x+4,y+7,2,2,light)}
  }
  function head(id,x,y,back) {
    const p=palette(id);
    if (id===2) {
      oval(x+9,y+8,6,9,ink);oval(x+10,y+8,5,8,p[2]);
      box(x+12,y+5,2,7,p[3]);box(x+12,y+9,3,7,p[2]);box(x+9,y+1,3,3,p.t);
    }
    if (id===3) {
      line(x+8,y+7,x+18,y+4,p.t,2);line(x+8,y+7,x+16,y+9,p.t,2);
    }
    if (!back) {
      stamp(face,x-12,y,p);
      if(id===0) {
        for(let dx of [-9,1]) {
          box(x+dx,y+12,9,1,ink);box(x+dx,y+16,9,1,ink);
          box(x+dx,y+12,1,4,ink);box(x+dx+8,y+12,1,4,ink);
          box(x+dx+1,y+13,2,1,'#9dfcff');
        }
        box(x-1,y+13,2,1,ink);
      }
      if (id===1) {
        box(x-5,y+18,10,1,p[1]);box(x-3,y+20,6,2,p[1]);box(x-1,y+22,2,2,ink);
      }
    } else {
      oval(x,y+10,11,11,ink);oval(x,y+10,10,10,p[1]);
      for(let d of [-1,1]) {
        box(x+d*11-1,y+12,3,5,ink);box(x+d*11,y+13,1,3,p.b);
        for(let k=0;k<4;k++) line(x+(3+k*2)*d,y+9,x+(1+k*2)*d,y+15-k,p[2],2);
      }
      for(let j=-3;j<=3;j++) box(x+j*2,y+16,1,5-(j&1),ink);
    }
    stamp(styles[id],x-12,y-(id===1?6:3),p);
    if(back && id===0) {
      box(x-11,y+11,22,2,'#2253aa');box(x-10,y+11,20,1,'#58e4ff');
      box(x-10,y+12,4,3,'#26a6d1');line(x-10,y+13,x-16,y+16,'#51dff8',2);
    }
  }
  function portrait(canvas,id,mirror=false) {
    g=canvas.getContext('2d');g.clearRect(0,0,32,30);g.save();
    if (mirror) {g.translate(32,0);g.scale(-1,1)}
    jersey(id,16,24,false);head(id,16,4,false);g.restore();
  }
  function limb(x,y,u,v,w,colors) {
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let k=0;k<colors.length;k++) {
      const size=w-k;
      for(let i=0;i<=n;i++) box(mix(x,u,i/n)-size,mix(y,v,i/n)-size,2*size+1,2*size+1,colors[k]);
      v-=k?1:0;y-=k?1:0;
    }
  }
  function racket(x,y,d,near,power) {
    line(x-4*d,y+6,x,y,'#6c403a',3);line(x-4*d,y+6,x,y,'#ffd493',2);
    oval(x,y,6,7,power?gold:ink);oval(x,y,5,6,'#ffdf8c');
    oval(x,y-1,5,5,near?'#182342':'#d52043');
    oval(x-1,y-2,4,4,near?'#304064':'#ff4351');
    box(x-3,y-5,4,1,near?'#788cb0':'#ffa276');
  }
  function athlete(game,slot,time,armOnly=false) {
    const near=slot%2===0, actor=game.players[slot], id=actor.role;
    const a=athletes[id], d=near?1:-1;
    const [cx,cy]=surface(actor.x,d*(1-actor.forward));
    const offset=round(actor.retreat*(near?5:-12));
    const running=Math.abs(actor.move)>.12;
    const frame=running?Math.sign(Math.sin(time*24)):0;
    const bob=running?-2:Math.floor(Math.sin(time*4)+.5);
    const t=clamp(1-actor.swing/.26,0,1);
    const stroke=actor.swing>0 ? Math.sin(t*Math.PI) : 0;
    const x=cx-d*21+round(stroke*d*5), y=(near?cy+55:115)+bob+offset;
    const lean=round(clamp(actor.move*1.4,-4,4));
    const body=x+lean;
    if (!armOnly) {
      oval(x,y,25,4,'#090c2a88');oval(x,y,18,2,'#0d143c');
      for(let s of [-1,1]) {
        const foot=x+s*(16+frame*4),lift=s*frame>0?3:0;
        const knee=x+s*(12+frame*2);
        limb(x+s*6,y-18,knee,y-11,4,[ink,'#ac5862','#f8a674']);
        limb(knee,y-10,foot-s,y-4-lift,3,[ink,'#7489b7','#e3f5f7']);
        box(foot-5,y-5-lift,12,6,ink);box(foot+s*3-4,y-4-lift,9,4,ink);
        box(foot-4,y-4-lift,10,3,'#eff4ff');box(foot-4,y-2-lift,10,1,'#91afd4');
        box(foot-3,y-4-lift,5,2,a.kit[2]);box(foot-1,y-4-lift,2,1,a.trim);
        limb(x+s*5,y-21,x+s*9,y-16,5,[ink,'#23294c','#38416b']);
        box(x+s*11-1,y-21,2,7,a.kit[3]);
      }
      const hand=body-d*(17+frame*2);
      limb(body-d*10,y-34,hand,y-26,4,[ink,'#c66a57','#ffb978']);
      limb(hand,y-26,hand-d*4,y-31,3,[ink,'#df815f','#ffcd91']);
      limb(body-d*9,y-35,body-d*14,y-31,4,[ink,a.kit[1],a.kit[2]]);
      jersey(id,body,y-40,near);
      head(id,body+round(2*d*stroke),y-59,near);
    }
    if (near || armOnly) {
      const extension=round(actor.reach*(near?117:85)*Math.max(0,1-t*2));
      const rx=cx+extension-round(d*stroke*13);
      const ry=cy-(near?6:4)-round(stroke*8)+bob+offset;
      const elbowX=body+d*17,elbowY=near?y-38:84+offset;
      limb(body+d*8,y-34,elbowX,elbowY,4,[ink,a.kit[1],a.kit[2]]);
      limb(elbowX,elbowY,rx-d*4,ry+7,3,[ink,'#d27862','#ffbf80']);
      box(rx-d*4-3,ry+9,6,2,a.trim);
      racket(rx,ry,d,near,slot===0&&game.armed);
    }
  }
  function team(game,side,time,armOnly=false) {
    if (!game.doubles) {athlete(game,side,time,armOnly);return}
    const active=game.turn%2===side?game.turn:game.next(game.turn);
    const near=side===0;
    for (const slot of [active^2,active]) {
      const actor=game.players[slot];
      const onBall=game.turn===slot && game.phase!=='over';
      const overlap=Math.abs(actor.x-game.players[slot^2].x)<.46;
      g.save();
      if (slot!==active && overlap) g.globalAlpha=.44;
      athlete(game,slot,time,armOnly);
      if (!armOnly && (slot===active || !overlap)) {
        const [x,y]=surface(actor.x,(near?1:-1)*(1-actor.forward));
        const cx=x+(near?-21:21);
        const cy=near ? y-24+round(actor.retreat*5) : 36-round(actor.retreat*12);
        const accent=onBall?gold:near?'#67f5ff':'#ff9b91';
        const tag=['1P','A','AI','B'][slot];
        box(cx-11,cy-1,23,13,ink);
        box(cx-10,cy,21,11,onBall?accent:'#101838');
        letters(tag,cx,cy+2,1,onBall?ink:accent);
        if (onBall) for(let j=0;j<4;j++)
          box(cx-3+j,cy+12+j,7-2*j,1,accent);
      }
      g.restore();
    }
  }
  function targetMark(x,y,r,col) {
    for(let d of [-1,1]) {
      box(x+d*(r+1)-2,y,5,1,col); box(x,y+d*(r-1)-2,1,5,col);
      for(let s of [-1,1]) {
        box(x+d*(r-2)-2,y+s*(r-2),5,1,col);
        box(x+d*r,y+s*(r-4)-2,1,5,col);
      }
    }
    box(x-1,y-1,3,3,col);
  }
  function aim(game,time) {
    const [x,y]=surface(game.aim.x,-game.aim.d);
    const ready=game.phase==='ready';
    if (ready || game.incoming) {
      const cross=game.servingCross;
      if (cross) for(let j=0;j<58;j++) {
        const [right]=surface(1,-1+j/70);
        box(202,102+j,right-204,1,'#071a4094');
        box(402-right,102+j,right-202,1,'#ffeb4817');
      }
      for(let s of (cross?[-2,-1]:[-1,1])) for(let j=0;j<57;j+=5) {
        const [u,v]=surface(s/3,-1+j/70);
        box(u,v,1,2,'#cffaff77');
      }
      for(let d of [1/3,2/3]) {
        const [u,v]=surface(1,-d);
        for(let i=401-u;i<(cross?200:u);i+=5) box(i,v,2,1,'#cffaff77');
      }
    }
    if (ready && game.serverId===0) {
      const [sx,sy]=surface(game.players[0].x,.97);
      for(let j=1;j<=20;j++) {
        const t=(j+(time*6)%1)/22;
        box(mix(sx,x,t),mix(sy,y,t),2,2,'#fff39da8');
      }
    }
    g.globalAlpha=game.doubles && game.turn!==0 ? .35 : ready || game.incoming?1:.53;
    oval(x,y,9,6,'#ffee441f');
    const r=9+round(Math.sin(time*5));
    targetMark(x,y+1,r,'#4a370e');targetMark(x,y,r,gold);
    g.globalAlpha=1;
  }
  function sparkle(x,y,c) {
    box(x-2,y,5,1,c);box(x,y-2,1,5,c);box(x,y,1,1,light);
  }
  function drawBall(x,y,rad) {
    oval(x,y,rad+1,rad+1,'#552d38');
    oval(x,y,rad,rad,'#ff8a27');oval(x,y-1,rad-1,rad-1,'#ffed6d');
    box(x-2,y-3,3,2,'#fffef0');box(x-2,y-1,1,1,'#fffef0');
  }
  class Renderer {
    constructor(canvas) {
      this.context=canvas.getContext('2d',{alpha:false});
      this.trail=[]; this.effects=[]; this.time=0;
      this.faces=athletes.map((_,i)=>{
        const c=document.createElement('canvas'); c.width=32;c.height=30;
        portrait(c,i);return c;
      });
    }
    effect(type,ball) {
      if (type==='point') {this.clear();return}
      if (type==='hit') this.trail.length=0;
      const isHit=type==='hit';
      const [x,y]=surface(isHit?ball.x0:ball.posX,isHit?ball.y0:ball.y);
      this.effects.push({x,y:y-(isHit?11:0),isHit,age:0,hot:ball.quality==='perfect'||ball.special});
    }
    clear() {this.effects.length=this.trail.length=0}
    particles(dt) {
      for(const fx of this.effects) {
        fx.age+=dt;
        const f=fx.age/.24;
        g.globalAlpha=clamp(1-f,0,1);
        if (fx.isHit) {
          for(let k=0;k<9;k++) {
            const a=k*Math.PI*2/9, r=5+f*(fx.hot?34:22);
            line(fx.x+r*Math.cos(a),fx.y+r*Math.sin(a),fx.x+(r+5)*Math.cos(a),fx.y+(r+5)*Math.sin(a),k%2?light:gold,fx.hot?2:1);
          }
        } else {
          const r=round(f*13)+4;
          oval(fx.x,fx.y,r,round(r/3),light);oval(fx.x,fx.y,r-2,round(r/3)-1,'#218bab');
        }
        g.globalAlpha=1;
      }
      this.effects=this.effects.filter(f=>f.age<.24);
    }
    ball(game,dt) {
      const b=game.ball;
      if (!b) {
        if (game.phase==='ready') {
          const [x,y]=surface(game.players[game.serverId].x,game.server?-.99:.99);
          drawBall(x,y-16+round(2*Math.sin(this.time*5)),4);
        }
        return;
      }
      const [x,y]=surface(b.posX,b.y), by=round(y-b.z-3);
      const color=b.special?athletes[game.role].trim:Math.abs(b.side)>.1?'#e4aeff':b.top<-.1?'#7dbaff':b.top>.1?'#ff897d':'#fff9cc';
      oval(x,y,5,2,'#091c44a8');
      if (dt && game.freeze<=0) {
        this.trail.push({x,y:by,t:this.time});
        this.trail=this.trail.filter(i=>this.time-i.t<(b.special?.17:.095));
      }
      let last;
      this.trail.forEach((p,i)=>{
        g.globalAlpha=(i+1)/this.trail.length*.82;
        if (last) {
          const r=b.special?4:2;
          line(last.x-r,last.y-r,p.x-r,p.y-r,color,r*2);
          if (b.special) line(last.x-1,last.y-1,p.x-1,p.y-1,light,3);
        }
        last=p;
      });
      g.globalAlpha=1;
      drawBall(x,by,b.y>.1?5:4);
    }
    cutIn(game) {
      const color=athletes[game.role].kit[2];
      box(0,35,W,59,ink);
      for(let j=0;j<50;j++) {
        box(0,39+j,W,1,j%3===0?'#202a54':'#1a2347');
        box((j*149+round(this.time*900))%490-90,39+j,24+(j*23)%76,1,color);
      }
      box(0,36,W,2,gold);box(0,89,W,2,gold);
      g.drawImage(this.faces[game.role],0,5,32,17,26,38,96,51);
    }
    draw(game,dt) {
      this.time+=dt;
      g=this.context;g.imageSmoothingEnabled=false;
      const now=this.time;
      g.drawImage(bg,0,0);
      for(let k=0;k<8;k++) if(Math.sin(now*3+k*3.7)>.7) sparkle(10+k*51,57+k%4*5,light);
      team(game,1,now);
      g.drawImage(board,0,0);
      team(game,1,now,true);
      net();
      aim(game,now);
      const b=game.ball;
      if (game.incoming) {
        const [dx,dy]=surface(b.x,b.d);
        if(!b.bounced) {
          oval(dx,dy,7,3,'#9dffff');oval(dx,dy,5,2,'#1e7499');
        }
        const [rx,ry]=surface(b.endX,b.endY);
        const color=game.remaining<.16?gold:'#7cffff';
        for(let s of [-1,1]) {
          box(rx+s*11-2,ry-4,5,2,color);box(rx+s*13,ry-4,1,8,color);
          box(rx+s*11-2,ry+3,5,2,color);
        }
      }
      team(game,0,now);
      this.particles(dt);
      if (game.incoming) {
        // The last gold segment is the perfect swing window.
        const x=b.endX>0?46:354, y=game.doubles?211:251;
        box(x-32,y-4,65,11,ink);
        box(x-30,y-2,60,7,'#354b7d');
        box(x+4,y-2,14,7,'#288d9f');
        box(x+18,y-2,12,7,gold);
        const pos=x+30-round(60*clamp(game.remaining/.75,0,1));
        box(pos-2,y-5,5,13,ink);box(pos-1,y-4,3,11,light);
        if (game.remaining<.32) {
          letters('HIT!',x,y-15,1,ink,.2);
          letters('HIT!',x,y-16,1,game.remaining<.16?gold:light,.2);
        }
      } else if (b?.quality==='perfect' && b.t<.36) {
        const x=b.x0>0?46:354;
        letters('PERFECT!',x,game.doubles?208:237,1,ink,.3);
        letters('PERFECT!',x,game.doubles?207:236,1,gold,.3);
      }
      if (game.phase==='ready' && !game.paused) {
        g.drawImage(prompts[game.lastPoint??2],0,0);
      }
      this.ball(game,dt);
      if (game.freeze>0 && !game.paused) this.cutIn(game);
    }
  }
  return {Renderer,portrait,inverse};
})();
