// SHINYSIDE test client. Talks only to ss_ functions.
var SS_URL='https://wowdmkxuwysuihgoklki.supabase.co';
var SS_KEY='sb_publishable_nlHqvZhnjR3PO-HsqgY2qw_aCw2yF4Y';
var SS_GAMES={hop_drop:'Hop Drop',hop_eater:'Hop Eater',bar_run:'Bar Run',hop_snake:'Hop Snake',perfect_pour:'Perfect Pour',hop_match:'Hop Match'};
function ssRpc(fn,args){
  return fetch(SS_URL+'/rest/v1/rpc/'+fn,{method:'POST',
    headers:{'apikey':SS_KEY,'Authorization':'Bearer '+SS_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(args||{})}).then(function(r){return r.json()}).catch(function(){return {ok:false,reason:'network'}});
}
var SS_REASONS={characters:'Letters, numbers, spaces, dot, dash and underscore only.',length:'Names are 2 to 20 characters.',not_allowed:'That name is not allowed. Try another.',reserved:'That name is reserved.',taken:'That name is taken.',taken_today:'Someone already has that name today.',email:'That email does not look right.',code:'Code must be exactly 4 digits.',age:'You must be 21 or older to save a name.',locked:'Too many wrong tries. Wait 15 minutes.',wrong:'Name or code is wrong.',no_session:'Session expired. Pick your name again.',too_fast:'Slow down a little.',score:'That score was rejected.',game:'Unknown game.',network:'Could not reach the server.'};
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
