(() => {
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if($('#choices').childElementCount)$('#language-controls').hidden=false;
  const header=$('header'), openingLink=$('.opening .store'), closingLink=$('.close .store');
  function showDownload(){
    const pinned=openingLink.getBoundingClientRect().bottom<=0 &&
      closingLink.getBoundingClientRect().top>innerHeight;
    header.classList.toggle('pinned',pinned);
  }
  window.addEventListener('scroll',showDownload,{passive:true});
  window.addEventListener('resize',showDownload);
  window.addEventListener('pageshow',showDownload);
  const clock = seconds => Math.floor(seconds/60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
  const players = [];
  function playback(button, state) {
    const name = {pause:'Pause', play:'Play', replay:'Replay'}[state];
    if(button.dataset.playback===state)return;
    button.dataset.playback=state;
    button.innerHTML = icon(state) + '<span>' + name + ' demo</span>';
    button.setAttribute('aria-label',name+' demo of '+button.dataset.topic);
  }

  // Time advances only in view. An explicit pause always wins over scrolling.
  function player(area,button,length,draw) {
    let ms=0, frame=0, last=0, seen=false, paused=reduced.matches;
    const visible = () => seen && !document.hidden;
    function tick(now) {
      frame=0;
      if (!visible() || paused) return;
      if (last) ms = Math.min(length, ms + Math.min(now-last,90));
      last=now;
      draw(ms,true);
      if (ms>=length) sync();
      else frame=requestAnimationFrame(tick);
    }
    function sync(){
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      last=0;
      const active=visible() && !paused && ms<length;
      playback(button, ms>=length?'replay':active?'pause':'play');
      draw(ms,active);
      if (active) frame=requestAnimationFrame(tick);
    }
    function toggle(){
      if (ms>=length) { ms=0; paused=false; }
      else paused=!paused;
      sync();
    }
    button.addEventListener('click',toggle);
    const observer = new IntersectionObserver(([entry])=>{
      seen=entry.isIntersecting && entry.intersectionRatio>=.38;
      sync();
    },{threshold:[0,.38]});
    observer.observe(area);
    document.addEventListener('visibilitychange',sync);
    const instance={
      seek(to,hold=false){ms=Math.min(to,length);paused=hold;sync()},
      toggle,
      motion(){if(reduced.matches)paused=true;sync()}
    };
    players.push(instance);
    sync();
    return instance;
  }
  reduced.addEventListener('change',()=>players.forEach(p=>p.motion()));

  // A continuous surface of fine lines. Only the sample timeline moves it.
  const canvas=$('#wave'), ctx=canvas.getContext('2d');
  let w,h, lastWave=-100, ribbon, glint;
  function fit(){
    const dpr=Math.min(devicePixelRatio||1,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ribbon=ctx.createLinearGradient(0,0,w,0);
    ['#1b4ccd','#0b9acf','#27ebee','#79fcfb','#2180dc','#6654ff','#9f74fe','#ea77fa','#ff698e'].forEach((c,i)=>ribbon.addColorStop(i/8,c));
    glint=ctx.createLinearGradient(0,0,w,0);
    ['#187eff','#45fffb','#efffff','#7da6ff','#f2dfff','#ff8bef','#ff4056'].forEach((c,i)=>glint.addColorStop(i/6,c));
    lastWave=-100;wave(0);
  }
  function wave(ms){
    if (Math.abs(ms-lastWave)<40) return;
    lastWave=ms;
    const t=ms*.001, {sin,cos,PI}=Math;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    const scale=h*(innerWidth<760?.94:.92);
    for(let k=0;k<2;k++){
      const n=k?38:64;
      for(let j=0;j<n;j++){
        const s=j/(n-1), a=.6*sin(t*.92)+.24*sin(t*1.52), b=.72*cos(t*.81);
        const phase=s*1.95 + k*3.1 + .26*a;
        ctx.beginPath();
        for(let x=0;x<=w+3;x+=3){
          const u=x/w, v=u*PI*2;
          const envelope=.56+.33*sin(v*1.7-.85)+.15*cos(3*v-phase+.38*t);
          const base=.055*cos(v*2.2+phase+.3*b)+.10*sin(v*3.15-phase*.8+a);
          const filament=(.19+.047*a)*sin(2.62*v+phase*1.62+b) + .089*cos(v*4.3+phase*.85+b*.75);
          const y=h*.51+scale*(k?.79:1)*(base+envelope*filament+(s-.5)*.064);
          if (!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.strokeStyle=j%15===0?glint:ribbon;
        ctx.globalAlpha=(k?.22:.42)*(.25+.75*sin(s*PI)) + (j%15===0?.12:0);
        ctx.lineWidth=k?.68:.88;ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  fit();
  new ResizeObserver(fit).observe(canvas);
  const review=$('#review blockquote'), key=$('#review-key');
  const quote=review.textContent;
  const spoken=document.createElement('span');
  spoken.className='sr';spoken.textContent=quote;
  const words=quote.split(' ').map((word,i)=>{
    const span=document.createElement('span');span.textContent=(i?' ':'')+word;
    span.setAttribute('aria-hidden','true');return span;
  });
  review.replaceChildren(spoken,...words);
  const duration=6900;
  let previous=-2,oldState='';
  const reviewPlay=$('#review-play'),reviewReplay=$('.review-replay');
  $('#sample').hidden=false;
  const opening=player($('.performance'),reviewPlay,duration,(time,running)=>{
    const done=time>=duration;
    const state=done || (reduced.matches && !running && !time)? 'idle':'recording';
    if(state!==oldState){
      $('.performance').classList.toggle('speaking',state==='recording');
      if(state==='idle' && document.activeElement===key)reviewPlay.focus({preventScroll:true});
      key.hidden=state==='idle';
      reviewReplay.hidden=!key.hidden;
      oldState=state;
    }
    wave(reduced.matches?0:time);
    const i=state==='idle'?words.length:Math.floor(time/390);
    if(i===previous)return;
    previous=i;
    words.forEach((s,j)=>{s.className=j===i?'lit':j>i?'ahead':''});
  });
  key.addEventListener('click',()=>opening.seek(duration));
  const party = [
    "I’m planning a surprise party for Mum on Saturday and I’ve got all these bits in my head and no idea what order to do them in.",
    "Dad’s taking her out for lunch at half one. He’s promised to keep her out until four. Last time I asked him to do something like this they came back half an hour early, so let’s assume we need to be ready by half three.",
    "My train gets in at 10:42. Sophie’s meeting me by the north doors. I need to pick up the cake at eleven and she’s going to get flowers. The woman at the bakery said to bring a bag with a flat bottom. Last year the whole thing slid sideways on the bus.",
    "Actually, Mum and Dad always go to the market on Saturday mornings and you can see straight into the bakery from the fruit stall. Maybe Sophie should get the cake. Mum’s never met her.",
    "We can leave everything at Ben’s until Dad texts to say they’ve left. It’s only a ten-minute walk from his flat, but we’ll need two trips if we’re taking the folding chairs as well.",
    "There are sixteen of us. Mum’s got six chairs in the kitchen and four in the garden, and Ben’s got four. Oh, and there’s the little bench by the pear tree. So that’s fine.",
    "I want to put fairy lights up in the garden. The little brass hooks are still in the wall above the kitchen window. If we start there we can run them all the way across to the tree. Ben’s the only one tall enough to reach the hooks.",
    "If it rains we could move the dining table against the wall and do a buffet. I need to decide that in the morning because there’s no point carrying all those chairs over if we end up indoors.",
    "I found the photo of the three of us on the steps with our ice creams. I think it was the summer we all learnt to swim. There’s a lovely one of Mum on the back of Dad’s bike, too. I want to print those at the station and put them in the old frames.",
    "Oh, and I need to tell everyone to park round the corner. Mum would spot Auntie Sue’s yellow car a mile off.",
    "Can you turn all that into a plan for Saturday? Work backwards from four, when Mum gets home."
  ].map(p=>'<p>'+p+'</p>').join('');
  // Start at the end of a note already in progress. One bar disappears per beat.
  const beat=1150, lost=3*beat, inserted=lost+3350;
  const flat = [
    'Five minutes from the Tube. The front room gets the afternoon sun. Miso would spend all day on that windowsill.',
    'Rent is £1,450 a month, water included. The agent said they’ll fix the leak under the sink before we move in.',
    'They’ll hold the flat for us until five thirty today.'
  ];
  // An existing attachment in Notes. The text below it only appears after Stop.
  const plan=`<svg class="floorplan" viewBox="0 0 240 104" aria-hidden="true">
    <path d="M7 6H233V98H7Z" fill="#efe9e1"/>
    <path d="M7 6H95V98H7Z" fill="#e1e9e9"/><path d="M95 6H142V52H95Z" fill="#dbe5ed"/>
    <g fill="#fff" stroke="#ada599" stroke-width="1">
      <rect x="14" y="13" width="56" height="51" rx="3"/><rect x="16" y="16" width="23" height="10" rx="2"/><rect x="44" y="16" width="23" height="10" rx="2"/>
      <path d="M14 30H70M14 34H70M14 67H27V79H14Z"/><rect x="100" y="11" width="36" height="14" rx="6"/>
      <path d="M150 6V19H218V43H233V6Z"/><rect x="194" y="8" width="17" height="9" rx="2"/>
      <rect x="166" y="73" width="54" height="18" rx="4"/><path d="M172 73V85H214V73M193 73V85"/>
      <circle cx="170" cy="47" r="13"/><rect x="199" y="52" width="20" height="13" rx="2"/>
    </g>
    <g fill="none" stroke="#696864" stroke-width="3">
      <path d="M115 98H7V6H233V98H136M95 6V63M95 84V98M95 52H110M129 52H142V6M142 52V62M142 85V98"/>
      <path d="M95 63H74Q74 84 95 84M142 62H165Q165 85 142 85M115 98V77Q136 77 136 98M110 52V33Q129 33 129 52" stroke-width=".8" stroke="#98958f"/>
      <path d="M7 21V56M233 50V84M25 98H69M165 98H207" stroke="#fff" stroke-width="2"/>
    </g></svg>`;
  const order = 'Anna wants a freddo espresso, medium, with brown sugar. Tom wants a decaf iced oat flat white. Zoe wants an almond cappuccino with no foam, and Nick wants his freddo';
  // The Lock Screen clock and Sparkle’s elapsed time advance together.
  const fastStart=2500, speed=400, partySeconds=15*60+47;
  const fastEnd=fastStart+(partySeconds-1)*1000/speed;
  const reply = 'Let me check… I’ve got the dentist at six on Thursday. How about <mark>Friday at seven</mark>? The place is <mark>Kilo Kitchen</mark>. I’ll book us a table.';
  const samples={
    switch:{topic:'app switching', label:'the restaurant reply', text:'<p>'+reply+'</p>'},
    call:{topic:'interrupted dictation', label:'the coffee order', text:'<p>'+order+'</p>'},
    offline:{topic:'offline dictation', label:'the flat viewing note', text:flat.map(p=>'<p>'+p+'</p>').join('')},
    long:{topic:'the Lock Screen', label:'the party planning prompt', text:party}
  };
  const scenarios = {
    switch:{
      length:14500,
      steps:[[0,'messages','“Let me check…”'],[2500,'calendar','“I’ve got the dentist at six on Thursday. How about Friday at seven?”'],[5900,'maps','“The place is Kilo Kitchen. I’ll book us a table.”'],[8900,'back','Back in Messages. Tap Stop.'],[11600,'done','Ready to send in Messages.']],
      description:'The recording continues in Calendar and Maps. After Stop, the draft in Messages includes Friday at seven and Kilo Kitchen.'
    },
    call:{
      length:6100,
      steps:[[0,'order','“…with no foam, and Nick wants…”'],[1650,'incoming','“…his freddo…”'],[2200,'interrupted','Tap Recover.'],[5600,'recovered','Recovered in Notes.']],
      description:'A call interrupts the office coffee order. Tap Recover to put the saved words back in Notes.'
    },
    offline:{
      length:inserted+500,
      steps:[[0,'good','“…fix the leak…”'],[beat,'weak','“…under the sink…”'],[beat*2,'lastbar','“…before we move in.”'],[lost,'gone','“They’ll hold the flat for us…”'],[lost+1750,'continue','“…until five thirty today.”'],[inserted,'transcribed','The whole note, transcribed offline.']],
      description:'The signal drops from three bars to No Service. Dictation continues for another sentence. The whole note appears after Stop.'
    },
    long:{
      length:fastEnd+1900,
      steps:[[0,'prompt','“I’m planning a surprise party for Mum…”'],
        [fastStart,'locked','Screen locked · '+speed+'× speed'],
        [fastEnd,'locked','“…work backwards from four, when Mum gets home.”'],
        [fastEnd+1200,'party','Ready to send to your AI assistant.']],
      description:'You start dictating in an AI chat and lock the phone. The timer reaches 15 minutes and 47 seconds. When you unlock and stop, the prompt is ready to edit or send.'
    }
  };
  const chat = (person,question,answer) => `
    <div class="contact"><span>${icon('back')}</span><b>${person[0]}</b><span>${person} ›</span></div>
    <div class="conversation"><small>Today 9:40 AM</small><p>${question}</p></div>
    <div class="compose"><span>+</span><div>${answer||'<i></i><span>iMessage</span>'}${answer?icon('send'):icon('mic')}</div></div>`;
  const notes = (title,words='')=>`
    <div class="notebar">${icon('back')} Notes <b>•••</b></div>
    <div class="paper">
      <strong>${title}</strong>${words||'<i></i>'}
    </div>`;
  const calendar = `<div class="cal-head">${icon('back')} January <b>+</b></div>
    <div class="week">${['M 11','T 12','W 13','T 14','F 15','S 16','S 17'].map(d=>'<span>'+d[0]+'<b>'+d.slice(2)+'</b></span>').join('')}</div>
    <h3>Thursday 14</h3><div class="schedule"><span>5 PM</span><span>6 PM</span><span>7 PM</span><span>8 PM</span><strong>Dentist<br><small>6:00 to 7:00 PM</small></strong></div>`;
  const map = `
    <svg class="streets" viewBox="0 0 320 520" preserveAspectRatio="xMidYMin slice">
      <defs><pattern id="grid" width="79" height="51" patternUnits="userSpaceOnUse" patternTransform="rotate(-27)"><path d="M0 0H79V51H0Z" fill="#e9e7e4" stroke="#fff" stroke-width="6"/><path d="M28 0v51" stroke="white" stroke-width="3"/><rect x="34" y="6" width="39" height="36" rx="4" fill="#dedad4"/></pattern></defs>
      <rect width="320" height="520" fill="url(#grid)"/><path d="M-25 155L81 102l38 77L0 239Z M199 345l21-104 117 29v103Z" fill="#b9ddac" stroke="white" stroke-width="5"/>
      <path d="M-52 269L335 70 M49 5L260 425" stroke="white" stroke-width="12"/><path d="M-25 325C115 243 110 259 144 121S270 -5 280 -60" fill="none" stroke="#9cdaf6" stroke-width="28"/>
      <path d="M-50 67C107 85 214 149 355 157M115 -15L353 344" stroke="white" stroke-width="10" fill="none"/>
      <path d="M-50 67C107 85 214 149 355 157" stroke="#ffda86" stroke-width="6" fill="none"/>
      <text transform="translate(52 211) rotate(-27)" fill="#606568" font-size="10">King’s Road</text>
      <text transform="translate(237 132) rotate(12)" fill="#606568" font-size="10">High Street</text>
    </svg>
    <div class="pin"><span>★</span></div>
    <div class="place"><small>Saved places</small><strong>Kilo Kitchen</strong><span>Restaurant · 12 min walk</span></div>`;
  const assistant = filled => `
    <div class="chat-bar"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8h18M3 16h11"/></svg>
      New chat<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5H6Q3 5 3 8V18Q3 21 6 21H16Q19 21 19 18V12M10 14l1-4 8-8 3 3-8 8Z"/></svg>
    </div>
    ${filled?'':'<div class="chat-welcome">What can I help with?</div>'}
    <div class="prompt-box">
      ${filled?'<div class="prompt-text">'+party+'</div>':'<div class="placeholder">Ask anything</div>'}
      <div aria-hidden="true" class="chat-actions"><span>+</span>${icon(filled?'send':'mic')}</div>
    </div>`;
  const lockscreen = `<div class="locked">${icon('padlock')}<div>Thursday, 14 January</div><b>9:41</b>
    <div class="live">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11 1Q12 -1 13 1C14 9 15 10 23 11Q25 12 23 13C15 14 14 15 13 23Q12 25 11 23C10 15 9 14 1 13Q-1 12 1 11C9 10 10 9 11 1Z"/></svg>
      <span><strong>Sparkle</strong><br>Recording…</span><time></time>
    </div></div>`;
  function ui(id,state){
    if (id==='switch'){
      if(state==='calendar')return calendar;
      if(state==='maps')return map;
      return chat('Alex','Still on for Thursday? And what was that restaurant you liked?',state==='done'?reply:'');
    }
    if(id==='call')return notes('Office coffee run',state==='recovered'?'<p>'+order+'</p>':'');
    if(id==='offline')return notes('London flat',plan+(state==='transcribed'?flat.map(p=>'<p>'+p+'</p>').join(''):'<i></i>'));
    return state==='locked'?lockscreen:assistant(state==='party');
  }
  function makeScene(chapter) {
    const id=chapter.id, {steps,description,length}=scenarios[id];
    const {topic,label,text}=samples[id];
    const startSeconds={offline:26,call:12}[id]??1;
    const demo=document.createElement('div');
    demo.className='demo';
    // The animation is decorative. Its outcome and exact words are available
    // on demand at the reader’s own text size, independent of playback.
    demo.innerHTML=`
      <div class="device">
        <div class="glass">
          <div class="status" aria-hidden="true">
            <span>9:41</span><div class="island"><i></i><time>0:01</time></div>
            <div class="radio"><span class="reception"><i></i><i></i><i></i><i></i></span><b>5G</b><span class="battery"></span></div>
          </div>
          <div class="screen" aria-hidden="true"></div>
          <div class="caller" hidden aria-hidden="true"><span>!</span><p>iPhone<big>Spam Likely</big></p>${icon('phone')}</div>
          <div class="dock" hidden>
            <button type="button" class="key"><img src="keyboard-ready.png" alt="" width="1206" height="270"></button>
            <label class="replay-key" for="play-${id}" aria-hidden="true" hidden><img src="keyboard-ready.png" width="1206" height="270" alt=""></label>
            <div aria-hidden="true">${icon('globe')}${icon('mic')}</div>
          </div>
          <div class="handle"></div>
        </div>
      </div>
      <div class="caption" aria-hidden="true"></div>
      <div class="toolbar">
        <button type="button" class="playback" id="play-${id}" data-topic="${topic}">${icon('play')}Play demo</button>
        <div class="progress"></div>
        <button type="button" class="read-sample" aria-expanded="false" aria-controls="text-${id}" aria-label="Read text from ${label}">Read text</button>
      </div>
      <div class="sample-text" id="text-${id}" hidden><p>${description}</p><blockquote>${text}</blockquote></div>`;
    chapter.append(demo);
    const device=$('.device',demo),screen=$('.screen',demo),key=$('.key',demo);
    const play=$('.playback',demo),read=$('.read-sample',demo),sample=$('.sample-text',demo);
    read.addEventListener('click',()=>{
      sample.hidden=!sample.hidden;
      read.setAttribute('aria-expanded',String(!sample.hidden));
      const action=sample.hidden?'Read text':'Hide text';
      read.textContent=action;
      read.setAttribute('aria-label',action+' from '+label);
    });
    const network=$('.radio b',demo), island=$('.island time',demo), track=$('.progress',demo);
    // Let visitors read the status bar at phone size. Mirror the actual indicator.
    let detail;
    if(id==='offline'){
      detail=document.createElement('div');
      detail.className='signal-zoom';
      detail.setAttribute('aria-hidden','true');
      detail.append($('.reception',device).cloneNode(true),document.createElement('b'));
      device.append(detail);
    }
    const phoneClock=$('.status>span',demo);
    let prev, lastSecond, panel, live, lockClock;
    const final=steps.at(-1)[0];
    const controller=player(device,play,length,ms=>{
      let step=steps[0];
      for(const row of steps)if(ms>=row[0])step=row;
      const [,state,cue]=step;
      const complete=ms>=final;
      const rec=state==='interrupted';
      const outside=['calendar','maps','locked'].includes(state);
      const time=id==='long'?Math.min(partySeconds,1+Math.max(0,ms-fastStart)*speed/1000):ms/1000+startSeconds;
      if(step!==prev){
        prev=step;
        device.dataset.frame=state;
        const view=ui(id,state);
        if(view!==panel){
          screen.innerHTML=view;
          panel=view;
          live=$('.live time',screen);
          lockClock=$('.locked>b',screen);
          lastSecond=null;
        }
        if(state==='party'){
          // Show the request at the end of the draft, with the context above it.
          const draft=$('.prompt-text',screen);
          const showOverflow=()=>draft.classList.toggle('has-earlier-text',draft.scrollTop>1);
          draft.scrollTop=draft.scrollHeight;
          showOverflow();
          draft.addEventListener('scroll',showOverflow,{passive:true});
        }
        $('.caption',demo).textContent=cue;
        // The visible keyboard becomes a second hit area for Replay at the end.
        // Keep one Replay in the reading order. Never hide a focused button.
        if(document.activeElement===key && (outside || complete || state==='incoming')){
          play.focus({preventScroll:true});
        }
        key.hidden=complete;
        $('.replay-key',demo).hidden=!complete;
        $('.dock',demo).hidden=outside;
        $('.caller',demo).hidden=state!=='incoming' && !rec;
        key.disabled=state==='incoming';
        key.dataset.key=rec?'recover':complete||key.disabled?'ready':'orbit';
        key.setAttribute('aria-label',rec?'Recover the coffee order':'Show '+label);
        const src='keyboard-'+(rec?'recovered':key.dataset.key)+'.png';
        if($('img',key).getAttribute('src')!==src)$('img',key).src=src;
        device.classList.toggle('inactive',complete||rec||key.disabled);
        const offline=id==='offline' && ms>=lost;
        network.textContent=offline?'No Service':'5G';
        network.parentElement.classList.toggle('disconnected',offline);
        if(id==='offline'){
          $('b',detail).textContent=network.textContent;
          detail.classList.toggle('lost',offline);
        }
      }
      if(Math.floor(time)!==lastSecond){
        lastSecond=Math.floor(time);
        island.textContent=clock(time);
        if(id==='long'){
          phoneClock.textContent='9:'+(41+Math.floor(time/60));
          if(live){
            live.textContent=clock(time);
            lockClock.textContent=phoneClock.textContent;
          }
        }
      }
      if(Number.isFinite(length))track.style.setProperty('--pos',(ms/length*100).toFixed(2)+'%');
    });
    key.addEventListener('click',()=>controller.seek(length));
    // The keyboard returns to its ready image shortly before playback stops.
    // Tapping it during that final hold should replay, not pause the last frame.
    $('.replay-key',demo).addEventListener('click',event=>{
      if(play.dataset.playback!=='replay'){
        event.preventDefault();
        controller.seek(0);
      }
    });
  }
  document.querySelectorAll('.chapter').forEach(makeScene);
  showDownload();
})();
