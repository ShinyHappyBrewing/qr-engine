// SHINYSIDE -> Members tab. Adds new SHINYSIDE members and keeps the newsletter opt-in column up to date.
// It never deletes or overwrites anything: existing rows only get "Yes" in Email opt-in and a note.
// Columns used: A Name, B Email, D Program, G Join date, H Email opt-in, K Notes. Column J (formula) is never touched.
var SUPABASE_URL = 'https://wowdmkxuwysuihgoklki.supabase.co';
var PUB_KEY = 'sb_publishable_nlHqvZhnjR3PO-HsqgY2qw_aCw2yF4Y';
var FEED_KEY = '33b51ceb2b081b7010edbbaef64d1e680f84';
var TAB = 'Members';
var FIRST_ROW = 6;

// Pure planning step: given the sheet's current rows and the feed, say what to change.
function planChanges(rows, feed) {
  var byEmail = {};
  rows.forEach(function (r, i) {
    String(r[1] || '').split(/[;,]/).forEach(function (e) {
      e = e.trim().toLowerCase();
      if (e && !(e in byEmail)) byEmail[e] = i;
    });
  });
  var updates = {}, appends = [];
  feed.forEach(function (f) {
    var em = String(f.email || '').trim().toLowerCase();
    if (!em) return;
    var i = byEmail[em];
    if (i === undefined) {
      byEmail[em] = 'new';
      appends.push({ handle: f.handle, email: em, saved_at: f.saved_at, news: !!f.news });
      return;
    }
    if (i === 'new') {
      // second name on the same new email (a couple): add the name to the note of the row being added
      var a = appends.filter(function (x) { return x.email === em; })[0];
      if (a) { a.extra = (a.extra || []).concat([f.handle]); a.news = a.news || !!f.news; }
      return;
    }
    var u = updates[i] || (updates[i] = { names: [], news: false });
    if (u.names.indexOf(f.handle) < 0) u.names.push(f.handle);
    u.news = u.news || !!f.news;
  });
  return { updates: updates, appends: appends };
}

function syncShinyside() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var props = PropertiesService.getScriptProperties();
    var since = props.getProperty('since') || null;
    var res = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/ss_sheet_feed', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { apikey: PUB_KEY, Authorization: 'Bearer ' + PUB_KEY },
      payload: JSON.stringify({ p_key: FEED_KEY, p_since: since })
    });
    if (res.getResponseCode() !== 200) throw new Error('Feed error ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
    var feed = JSON.parse(res.getContentText());
    if (feed.length) {
      var sh = SpreadsheetApp.getActive().getSheetByName(TAB);
      var last = Math.max(sh.getLastRow(), FIRST_ROW);
      var rows = sh.getRange(FIRST_ROW, 1, last - FIRST_ROW + 1, 11).getValues();
      var plan = planChanges(rows, feed);
      Object.keys(plan.updates).forEach(function (i) {
        var u = plan.updates[i], row = FIRST_ROW + Number(i);
        if (u.news) {
          var h = sh.getRange(row, 8);
          if (String(h.getValue()).toLowerCase() !== 'yes') h.setValue('Yes');
        }
        var kc = sh.getRange(row, 11), note = String(kc.getValue() || '');
        var add = u.names.filter(function (n) { return note.indexOf('SHINYSIDE: ' + n) < 0; });
        if (add.length) kc.setValue((note ? note + ' | ' : '') + add.map(function (n) { return 'SHINYSIDE: ' + n; }).join(' | '));
      });
      // next free row = first row after the last row that has a name or an email
      var next = FIRST_ROW;
      rows.forEach(function (r, i) { if (r[0] !== '' || r[1] !== '') next = FIRST_ROW + i + 1; });
      plan.appends.forEach(function (a) {
        var names = [a.handle].concat(a.extra || []);
        sh.getRange(next, 1, 1, 2).setValues([[a.handle, a.email]]);
        sh.getRange(next, 4).setValue('SHINYSIDE');
        sh.getRange(next, 7).setValue(new Date(a.saved_at));
        sh.getRange(next, 8).setValue(a.news ? 'Yes' : 'No');
        sh.getRange(next, 11).setValue(names.map(function (n) { return 'SHINYSIDE: ' + n; }).join(' | '));
        next++;
      });
    }
    props.setProperty('since', new Date(Date.now() - 3600 * 1000).toISOString());
  } finally {
    lock.releaseLock();
  }
}

// Run this ONCE to start the every-10-minutes schedule.
function install() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncShinyside') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncShinyside').timeBased().everyMinutes(10).create();
  syncShinyside();
}
