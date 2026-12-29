// Online saves, save codes, the shared deck library and anonymous match records (Supabase).
// Everything here is optional: if the network or the database can't be reached, the game carries on with its browser saves.
(function(){
  const URL0='https://tdikifhetruknqssoxii.supabase.co',KEY='sb_publishable_f8sPYFT8Q8RjE4NSyAOQ7Q_8SWXfWlF';
  // kept outside the game's own "clash" keys, so a fresh start, a backup or a restore never carries them along
  const SESS='eggsb',LINK='eggsave';
  const H=window.OLHOOK;if(!H)return;const $=H.$,esc=H.esc;
  const O={status:'connecting',last:0,err:''};window.ONLINE=O;
  // copies of the game hosted elsewhere (like the one on Claude) can't reach the online saves: say where they do work
  const MAIN='theeggcelentcarder.github.io/egg-card-clash',AWAY=!/(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);
  const awayMsg=`Online saves only work in the main version of the game, at <a href="https://${MAIN}/" target="_blank" rel="noopener">${MAIN}</a>. Here, your progress is saved in this browser.`;
  const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
  const now=()=>Math.floor(Date.now()/1000);

  async function call(method,path,body,auth=true){
    const h={apikey:KEY,'Content-Type':'application/json'};
    if(auth){const s=await session();if(!s)throw new Error('offline');h.Authorization='Bearer '+s.access_token}
    const ac=new AbortController(),t=setTimeout(()=>ac.abort(),12000);
    try{const r=await fetch(URL0+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:ac.signal});
      const txt=await r.text();if(!r.ok)throw new Error(r.status+' '+txt.slice(0,120));return txt?JSON.parse(txt):null}
    finally{clearTimeout(t)}}

  // an invisible account per browser: signed in anonymously the first time, then kept fresh with its refresh token
  let sessP=null;
  function session(){if(sessP)return sessP;sessP=(async()=>{let s=ls.get(SESS);
      if(s&&s.expires_at>now()+60)return s;
      try{if(s&&s.refresh_token){s=await call('POST','/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token},false)}else throw 0}
      catch(_){try{s=await call('POST','/auth/v1/signup',{},false)}catch(e){O.status='offline';O.err=String(e.message||e);return null}}
      if(!s||!s.access_token){O.status='offline';return null}
      s.expires_at=s.expires_at||now()+(s.expires_in||3600);ls.set(SESS,{access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at,uid:s.user&&s.user.id});return ls.get(SESS)})();
    sessP.finally(()=>{setTimeout(()=>{sessP=null},0)});return sessP}

  // ---- save codes: 16 characters (80 random bits), shown as EGG-XXXX-XXXX-XXXX-XXXX ----
  const ALPH='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const newCode=()=>{const b=new Uint8Array(16);crypto.getRandomValues(b);return [...b].map(x=>ALPH[x%32]).join('')};
  const showCode=c=>'EGG-'+c.match(/.{4}/g).join('-');
  // typed codes forgive dashes, spaces, lower case, the EGG- start, and O/I/L typed for 0/1
  const normCode=t=>{let c=String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');if(c.length===19&&c.startsWith('EGG'))c=c.slice(3);return c};
  const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');

  // ---- what gets saved: every key the game keeps (the same set as Export backup) ----
  // the same set as Export backup, minus the start screen's flying-egg state (it changes all the time and isn't progress)
  const SKIP=k=>/^clash_fly/.test(k);
  const BK=()=>Object.keys(localStorage).filter(k=>(k.startsWith('clash_')||k==='clashMusic'||k==='clashSound')&&!SKIP(k));
  // match reviews are left out: the game redoes them on its own, they are most of the save's size, and they change every few seconds
  // while the reviewer works (which would mean an upload every few seconds)
  // (also the older quick-review notes the reviews no longer show; the luck notes stay). About 13 KB less per match
  const RVK=['ex','oex','ey','oey','wx','wy','dbg','rv','orv','tip','hs','hbo','g','gap','bo','win','ob'];
  const leanH=h=>{for(const L of ['recent','saved','deep'])for(const m of (h&&h[L])||[])for(const t of m.turns||[])for(const k of RVK)delete t[k];return h};
  const lean=v=>{try{return JSON.stringify(leanH(JSON.parse(v)))}catch(_){return v}};
  // a save slot holds a whole other game: its match list gets the same treatment
  const leanSlot=v=>{try{const o=JSON.parse(v),d=o&&o.data;if(d&&typeof d==='object'&&typeof d.hist==='string')d.hist=lean(d.hist);return JSON.stringify(o)}catch(_){return v}};
  const keysNow=()=>{const o={};for(const k of BK()){const v=localStorage.getItem(k);o[k]=k==='clash_hist'?lean(v):/^clash_slot\d$/.test(k)?leanSlot(v):v}return o};
  const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+'.'+s.length};
  const hasProgress=()=>!!localStorage.getItem('clash_prof')||[1,2,3].some(n=>localStorage.getItem('clash_slot'+n));
  const summary=keys=>{try{const p=JSON.parse(keys.clash_prof||'null');if(!p)return 'no game yet';return `Rank ${p.rank||0} · ${Number(p.coins||0).toLocaleString()} coins · ${(p.owned||[]).length} cards`}catch(_){return 'a saved game'}};
  // progress is what can clash between devices; everything else (settings, theme, sound, which settings tab was open) belongs to the device
  const PROG=k=>/^clash_(prof|decks2|cur|tut|introDone|battle|hist|slot\d|active)$/.test(k);
  const progOf=keys=>{const o={};for(const k of Object.keys(keys).sort())if(PROG(k))o[k]=keys[k];return JSON.stringify(o)};
  // keepDevice: a save pulled from your other device brings its progress but leaves this device's settings alone
  function applyKeys(keys,keepDevice){for(const k of BK())if(!keepDevice||PROG(k))localStorage.removeItem(k);for(const k in keys)if(typeof keys[k]==='string'&&(k.startsWith('clash_')||k==='clashMusic'||k==='clashSound')&&(!keepDevice||PROG(k)))localStorage.setItem(k,keys[k])}

  // uploads: 20 seconds after the game last saved, and at most once a minute (a battle saves every turn), plus right away when you leave the page
  let pushT=0,pushing=false,dirty=false,lastPush=0;O.T={wait:20000,min:60000};   // (tests shorten these)
  async function push(force){if(pushing||O.status==='conflict'){dirty=true;return}const L=ls.get(LINK);if(!L||!hasProgress())return;
    if(!force&&Date.now()-lastPush<O.T.min){schedule(O.T.min-(Date.now()-lastPush)+500);return}
    if(H.TABLOCK)return;   // another tab is playing this save: it does the saving
    const keys=keysNow(),txt=JSON.stringify(keys),h=fnv(txt);if(h===L.sent){dirty=false;return}
    pushing=true;dirty=false;lastPush=Date.now();
    try{let r=await call('POST','/rest/v1/rpc/push_save',{p_save:L.id,p_base:L.rev,p_data:{keys},p_v:H.GAME_V});
      if(r===null){await call('POST','/rest/v1/rpc/claim_save',{p_code:L.code});r=await call('POST','/rest/v1/rpc/push_save',{p_save:L.id,p_base:L.rev,p_data:{keys},p_v:H.GAME_V})}   // a new browser login: rejoin the save with its code
      if(typeof r==='number'&&r>0){L.rev=r;L.sent=h;ls.set(LINK,L);O.status='on';O.last=Date.now()}
      else if(typeof r==='number'&&r<0){await conflict(L)}}
    catch(e){O.status='offline';O.err=String(e.message||e);dirty=true}
    finally{pushing=false;if(dirty)schedule()}}
  function schedule(ms=O.T.wait){clearTimeout(pushT);pushT=setTimeout(()=>push(),ms)}

  // another device saved since this one last did: let the player pick which progress to keep
  async function conflict(L){if($('dlg').open){O.status='on';schedule(15000);return}   // another window is open: ask once it's closed
    O.status='conflict';let row=null;try{row=(await call('GET','/rest/v1/saves?save_id=eq.'+L.id+'&select=rev,data,updated_at'))[0]}catch(_){O.status='offline';return}
    if(!row){O.status='offline';return}
    const mine=keysNow(),theirs=(row.data&&row.data.keys)||{};
    if(progOf(mine)===progOf(theirs)){L.rev=row.rev;L.sent='';ls.set(LINK,L);O.status='on';schedule(500);return}   // same progress, only settings differ: nothing to choose, just save
    $('dlgB').innerHTML=`<h2 style="font-size:20px">Newer progress on another device</h2><p style="margin:6px 0">This save code was also played somewhere else since this device last saved. Which progress do you want to keep?</p>
      <div class="row" style="flex-direction:column;align-items:stretch;gap:8px;margin-top:10px"><button class="go" data-pick="them"><b>The other device</b><br><small>${esc(summary(theirs))} · saved ${new Date(row.updated_at).toLocaleString()}</small></button>
      <button data-pick="me"><b>This device</b><br><small>${esc(summary(mine))}</small></button></div>`;
    $('dlgB').onclick=e=>{const b=e.target.closest('[data-pick]');if(!b)return;$('dlgB').onclick=null;$('dlg').close();
      if(b.dataset.pick==='them'){(async()=>{let r2=row;try{r2=(await call('GET','/rest/v1/saves?save_id=eq.'+L.id+'&select=rev,data'))[0]||row}catch(_){}   // the other device may have saved again while this was open: take its latest
        applyKeys((r2.data&&r2.data.keys)||theirs,true);L.rev=r2.rev;L.sent=fnv(JSON.stringify(keysNow()));ls.set(LINK,L);sessionStorage.setItem('clash_pulled','dev');location.reload()})()}
      else{L.rev=row.rev;L.sent='';ls.set(LINK,L);O.status='on';push()}};
    let picked=false;$('dlgB').addEventListener('click',e=>{if(e.target.closest('[data-pick]'))picked=true},{capture:true});
    $('dlg').addEventListener('close',()=>{if(!picked&&O.status==='conflict'){O.status='on';$('dlgB').onclick=null;schedule(60000)}},{once:true});   // closed without choosing: nothing is overwritten, and it asks again in a minute
    try{$('dlg').showModal()}catch(_){O.status='on';schedule(15000)}}

  // first visit with a game: make the online save and its code
  async function link(){let L=ls.get(LINK);if(L)return L;if(!hasProgress())return null;
    const code=newCode(),keys=keysNow();const id=await call('POST','/rest/v1/rpc/create_save',{p_code_hash:await sha(code),p_data:{keys},p_v:H.GAME_V});
    L={id,code,rev:1,sent:fnv(JSON.stringify(keys)),fresh:1};ls.set(LINK,L);O.status='on';O.last=Date.now();return L}
  // a new save shows its code once, when you're not in a battle or another window: Safari wipes a site's saves after a week away, and the code is the way back
  setInterval(()=>{const L=ls.get(LINK);if(!L||!L.fresh||H.B||document.hidden||document.body.classList.contains('tut'))return;let open=false;try{open=!!document.querySelector('dialog[open]')}catch(_){}if(open)return;
    L.fresh=0;ls.set(LINK,L);O.codeDlg(null,true)},4000);

  let syncing=null;
  function sync(){if(!syncing)syncing=sync0().finally(()=>{syncing=null});return syncing}   // one at a time, so a first save is never made twice
  async function sync0(){try{const s=await session();if(!s)return;const L=await link();if(!L){O.status='on';return}
      const row=(await call('GET','/rest/v1/saves?save_id=eq.'+L.id+'&select=rev'))[0];
      if(!row){await call('POST','/rest/v1/rpc/claim_save',{p_code:L.code})}   // a new browser login: rejoin
      else if(row.rev>L.rev){const full=(await call('GET','/rest/v1/saves?save_id=eq.'+L.id+'&select=rev,data'))[0];const theirs=(full&&full.data&&full.data.keys)||{};
        if(progOf(theirs)===progOf(keysNow())){L.rev=full.rev;L.sent='';ls.set(LINK,L);O.status='on';push();return}   // the other device only changed its settings
        if(fnv(JSON.stringify(keysNow()))===L.sent){applyKeys(theirs,true);L.rev=full.rev;L.sent=fnv(JSON.stringify(keysNow()));ls.set(LINK,L);sessionStorage.setItem('clash_pulled','dev');location.reload();return}
        await conflict(L);return}
      O.status='on';push()}
    catch(e){O.status='offline';O.err=String(e.message||e)}}

  // ---- watch the game's own saving, and upload shortly after it changes ----
  const sI=Storage.prototype.setItem,sR=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){sI.call(this,k,v);if(this===localStorage&&typeof k==='string'&&k.startsWith('clash')&&!SKIP(k)){dirty=true;if(ls.get(LINK))schedule();else if(k==='clash_prof'&&O.status!=='offline')setTimeout(sync,2000)}};
  Storage.prototype.removeItem=function(k){sR.call(this,k);if(this===localStorage&&typeof k==='string'&&k.startsWith('clash')&&!SKIP(k)){dirty=true;if(ls.get(LINK))schedule()}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty)push(true);if(document.visibilityState==='visible')sync()});
  addEventListener('pagehide',()=>{if(dirty)push(true)});

  // ---- dialogs: your code, and opening a save with a code ----
  O.codeDlg=(back,first)=>{const L=ls.get(LINK);
    $('dlgB').innerHTML=L?`<h2 style="font-size:20px">${first?'Your game is saved online':'Your save code'}</h2><p style="margin:6px 0">${first?'Here is your save code. Write it down or take a screenshot: it\u2019s how you get your game back on another device, or if this browser ever clears its data. You can find it again in Settings \u2192 Game.':'This code brings your whole game back on any device, or if this browser ever loses its saves. Keep it somewhere safe, like a note or a photo.'} <b>Don\u2019t share it with anyone:</b> whoever has it can open and play your save.</p>
      <p style="font:400 clamp(13px,4.4vw,20px) Silkscreen;letter-spacing:1px;margin:14px 0;user-select:all;text-align:center;white-space:nowrap" id="olCode">${showCode(L.code)}</p>
      <div class="row"><button class="go" data-copy="1">Copy</button><button data-back="1">${back?'Back':first?'Got it':'Close'}</button></div><p id="olMsg" style="color:var(--soft);margin:6px 0 0"></p>`
     :`<h2 style="font-size:20px">Your save code</h2><p style="margin:6px 0">${O.status==='offline'?(AWAY?awayMsg:'The game can\u2019t reach its online saves right now, so there is no code yet. Your progress is still saved in this browser.'):'Your code appears once you\u2019ve started a game.'}</p><div class="row"><button data-back="1">${back?'Back':'Close'}</button></div>`;
    $('dlgB').onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.copy){navigator.clipboard&&navigator.clipboard.writeText(showCode(L.code)).then(()=>{$('olMsg').textContent='Copied.'},()=>{$('olMsg').textContent='Select the code and copy it yourself.'})}
      if(b.dataset.back){$('dlgB').onclick=null;if(back)back();else $('dlg').close()}};
    if(!$('dlg').open)$('dlg').showModal()};
  O.useDlg=back=>{$('dlgB').innerHTML=`<h2 style="font-size:20px">Use a save code</h2><p style="margin:6px 0">Type the code from your other device (EGG-…). Its save replaces what this browser has.</p>
      <input id="olIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="EGG-XXXX-XXXX-XXXX-XXXX" style="width:100%;font:400 16px Silkscreen;padding:10px;margin:6px 0" aria-label="Save code">
      <div class="row"><button class="go" data-go="1">Open save</button><button data-back="1">${back?'Back':'Cancel'}</button></div><p id="olMsg" style="color:var(--soft);margin:6px 0 0"></p>`;
    $('dlgB').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.back){$('dlgB').onclick=null;if(back)back();else $('dlg').close();return}
      if(!b.dataset.go)return;const code=normCode($('olIn').value),msg=$('olMsg');
      if(code.length!==16){msg.textContent='A save code has 16 letters and numbers after EGG-.';return}
      b.disabled=true;msg.textContent='Looking for that save…';
      try{const rows=await call('POST','/rest/v1/rpc/claim_save',{p_code:code});const row=rows&&rows[0];
        if(!row){msg.textContent='No save has that code. Check it and try again.';b.disabled=false;return}
        const theirs=(row.data&&row.data.keys)||{};
        const go=()=>{applyKeys(theirs);ls.set(LINK,{id:row.save_id,code,rev:row.rev,sent:fnv(JSON.stringify(keysNow()))});sessionStorage.setItem('clash_pulled','1');location.reload()};
        if(hasProgress())H.confirmDlg('Replace this browser\u2019s save?',`This browser has ${summary(keysNow())}. The code\u2019s save has ${summary(theirs)}. The code\u2019s save will replace it.`,'Replace','Cancel',yes=>{if(yes)go();else O.useDlg(back)});else go()}
      catch(err){if(AWAY)msg.innerHTML=awayMsg;else msg.textContent='The online saves can\u2019t be reached right now. Try again in a moment.';b.disabled=false}};
    if(!$('dlg').open)$('dlg').showModal();setTimeout(()=>{const i=$('olIn');if(i)i.focus()},50)};
  O.statusText=()=>O.status==='on'?(O.last?'On · saved '+new Date(O.last).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'On'):O.status==='conflict'?'Waiting for your choice':O.status==='offline'?(AWAY?'Only in the main version · saving in this browser':'Offline · saving in this browser only'):'Connecting…';

  // ---- shared deck library: finished test battles, trusted once 3 different players agree ----
  O.deckLookup=async M=>{if(!M||M.pre||M.lib)return;try{const rows=await call('GET','/rest/v1/deck_results?deck_key=eq.'+encodeURIComponent(M.key)+'&game_v=eq.'+encodeURIComponent(H.GAME_V)+'&select=p,user_id&limit=25');
      if(!rows||rows.length<3||H.MM!==M)return;const med=a=>{const b=a.slice().sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
      const p=M.p.map((_,i)=>Math.min(1,Math.max(0,med(rows.map(r=>+r.p[i]||0)))));
      M.lib=1;M.p=p;M.prior=p.slice();M.w=p.map(x=>x*H.MM_G);M.n=p.map(()=>H.MM_G);M.q=[];clearTimeout(M.job);M.job=null;M.cur=null;H.mmShow(M)}catch(_){}};
  O.deckDone=async M=>{if(!M||M.pre||M.lib||M.sent||!M.n.every(n=>n>=H.MM_G))return;M.sent=1;try{await call('POST','/rest/v1/deck_results',{deck_key:M.key,game_v:H.GAME_V,p:M.w.map((w,i)=>+(w/M.n[i]).toFixed(3)),n:Math.min(...M.n)})}catch(_){}};

  // ---- anonymous match records for training the opponents (turn off in Settings → Game) ----
  const KEEP=['r','t','ar','en','sc','h','pk','pko','op','rr','rrK','orr','orK','m','o','tp','sa','hl','bn'];
  O.match=async m=>{if(H.ST&&H.ST.share===false)return;try{const d={won:m.won,hold:m.hold,mast:m.mast,mp:m.mp,mrep:m.mrep,sty:m.sty,rounds:m.rounds,init:m.init,dk:m.dk,fam:m.fam,decks:m.decks,
      turns:(m.turns||[]).map(t=>{const o={};for(const k of KEEP)if(t[k]!==undefined)o[k]=t[k];return o})};
      if(JSON.stringify(d).length>58000)return;await call('POST','/rest/v1/matches',{game_v:H.GAME_V,data:d})}catch(_){}};

  // start a little after loading, so the first screen isn't slowed down
  setTimeout(sync,1500);
  try{const pv=sessionStorage.getItem('clash_pulled');if(pv){sessionStorage.removeItem('clash_pulled');setTimeout(()=>{try{H.alertPop(pv==='dev'?'Loaded your newer progress from your other device.':'Your save was loaded from your save code.',3500)}catch(_){}},1200)}}catch(_){}
})();
