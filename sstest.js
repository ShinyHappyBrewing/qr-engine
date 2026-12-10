// SHINYSIDE test client. Talks only to ss_ functions.
var SS_URL='https://wowdmkxuwysuihgoklki.supabase.co';
var SS_KEY='sb_publishable_nlHqvZhnjR3PO-HsqgY2qw_aCw2yF4Y';
var SS_GAMES={hop_drop:'Hop Drop',hop_eater:'Hop Eater',bar_run:'Bar Run',hop_snake:'Hop Snake',perfect_pour:'Perfect Pour',hop_match:'Hop Match'};
function ssRpc(fn,args){
  return fetch(SS_URL+'/rest/v1/rpc/'+fn,{method:'POST',
    headers:{'apikey':SS_KEY,'Authorization':'Bearer '+SS_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(args||{})}).then(function(r){return r.json()}).catch(function(){return {ok:false,reason:'network'}});
}
var SS_REASONS={characters:'Letters, numbers, spaces, dot, dash and underscore only.',length:'Names are 2 to 20 characters.',not_allowed:'That name is not allowed. Try another.',reserved:'That name is reserved.',taken:'That name is taken.',taken_today:'Someone already has that name today.',email:'That email does not look right.',code:'Code must be exactly 4 digits.',age:'You must be 21 or older to save a name.',locked:'Too many wrong tries. Wait 15 minutes.',wrong:'Name or code is wrong.',no_session:'Session expired. Pick your name again.',too_fast:'Slow down a little.',score:'That score was rejected.',game:'Unknown game.',onsite:'We are open! To save a name, be in the taproom and type the code shown on the TV.',network:'Could not reach the server.'};
function ssMsg(r){return SS_REASONS[r&&r.reason]||'Something went wrong.'}
function ssTok(){try{return localStorage.getItem('ss_test_token')}catch(e){return null}}
function ssSetTok(t){try{t?localStorage.setItem('ss_test_token',t):localStorage.removeItem('ss_test_token')}catch(e){}}
function ssRows(d){return Array.isArray(d)?d:(d&&(d.rows||d.board)||[])}
function ssEsc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ssBadge(b){return b==='owner'?' <span class="bdg own">OWNER</span>':b==='founder'?' <span class="bdg fnd">FOUNDER</span>':''}
function ssBoard(game,period,el){
  ssRpc('ss_leaderboard',{p_game:game,p_period:period}).then(function(d){
    var rows=ssRows(d);
    if(!rows.length){el.innerHTML='<p class="sub">No scores yet. Be the first.</p>';return}
    el.innerHTML='<table>'+rows.map(function(r){return '<tr><td>'+ssEsc(r.rank)+'</td><td>'+ssEsc(r.handle)+ssBadge(r.badge)+'</td><td style="text-align:right">'+ssEsc(r.value!=null?r.value:r.score)+'</td></tr>'}).join('')+'</table>';
  });
}

function ssTv(){var e=document.getElementById('ss_tv');return e?e.value.trim():null}
function ssNeedTv(msgEl){if(!document.getElementById('ss_tv')){var i=document.createElement('input');i.id='ss_tv';i.placeholder='TV code';i.autocomplete='off';i.setAttribute('autocapitalize','off');msgEl.parentNode.insertBefore(i,msgEl);var b=document.createElement('button');b.type='button';b.className='alt';b.id='ss_tvscan';b.textContent='Scan the TV';b.onclick=function(){ssScanTv(i,msgEl)};msgEl.parentNode.insertBefore(b,msgEl)}}

function ssCodeFrom(t){try{var u=new URL(t,location.href),c=u.searchParams.get('c');if(c&&/^[a-z0-9]{3,10}$/i.test(c))return c.toLowerCase()}catch(e){}return /^[a-z0-9]{3,10}$/i.test(t)?t.toLowerCase():null}
function ssLoadQr(cb){if(window.jsQR)return cb();var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js';s.onload=cb;s.onerror=function(){var t=document.createElement('script');t.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';t.onload=cb;t.onerror=cb;document.head.appendChild(t)};document.head.appendChild(s)}
function ssScanTv(inp,msg){
 var st=null,on=false,box=document.getElementById('ss_scanbox');
 function stop(){on=false;if(st){st.getTracks().forEach(function(x){x.stop()});st=null}var b=document.getElementById('ss_scanbox');if(b)b.remove()}
 if(box){stop();return}
 ssLoadQr(function(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.jsQR){msg.textContent='Camera scanning is not available here. Type the code from the TV.';return}
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(function(s){
   st=s;on=true;box=document.createElement('div');box.id='ss_scanbox';box.innerHTML='<video playsinline muted style="width:100%;border-radius:12px;background:#000"></video>';
   inp.parentNode.insertBefore(box,inp.nextSibling.nextSibling||inp.nextSibling);var v=box.firstChild;v.srcObject=s;v.play();
   var cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
   (function loop(){if(!on)return;
    if(v.readyState>=2&&v.videoWidth){var w=Math.min(640,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);
     var r=jsQR(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});
     if(r&&r.data){var c=ssCodeFrom(r.data);if(c){inp.value=c;stop();msg.textContent='Got the TV code. Tap Save again.';return}msg.textContent='That QR code is not the TV code.'}}
    requestAnimationFrame(loop)})()
  }).catch(function(){msg.textContent='Camera is blocked. Allow the camera for this page, or type the code from the TV.'})})}

/* Newsletter: sent from the visitor's own browser so HubSpot sees a real visitor (server-side posts were flagged as spam). */
var ssNewsBusy=false;
function ssNews(r,tok){
 if(ssNewsBusy||!r||!r.news||r.news_sent||!r.email)return;ssNewsBusy=true;
 var ck=(document.cookie.match(/(?:^|; )hubspotutk=([^;]+)/)||[])[1];
 var ctx={pageUri:location.href,pageName:document.title};if(ck)ctx.hutk=ck;
 fetch('https://api.hsforms.com/submissions/v3/integration/submit/45923844/68e143eb-746e-4068-9d1a-8125ec48d390',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:[{name:'email',value:r.email}],context:ctx})})
 .then(function(x){if(x.ok)return ssRpc('ss_news_sent',{p_token:tok})}).catch(function(){}).then(function(){ssNewsBusy=false});
}
