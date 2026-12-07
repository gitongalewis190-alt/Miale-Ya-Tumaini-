/* Miale ya Tumaini · supabase-client.js
   Every database call goes through window.MTDB. If config.js is not filled in, MTDB.on is false
   and the site falls back to browser storage, so nothing breaks before the project exists. */
(function () {
  'use strict';
  var cfg = window.MT_CONFIG || {};
  var ready = !!(window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey && !/YOUR-/.test(cfg.supabaseUrl + cfg.supabaseAnonKey));
  var sb = ready ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;
  var BUCKET = 'media';

  function ok(res) { if (res && res.error) throw res.error; return res ? res.data : null; }
  function deviceId() { return window.MT ? MT.deviceId() : 'unknown'; }

  var DB = {
    on: ready,
    client: sb,

    /* named-people sign-in (optional module): every call goes through a security-definer function; see supabase/migrations/2026-12-08_named-people.sql */
    rpc: function (name, args) { return sb.rpc(name, args || {}).then(ok); },

    /* admin account: created on the first visit, then sign-in */
    adminExists: function () { return sb.rpc('admin_exists').then(ok); },
    signUp: function (email, password) { return sb.auth.signUp({ email: email, password: password }).then(ok); },
    signIn: function (email, password) { return sb.auth.signInWithPassword({ email: email, password: password }).then(ok); },
    signOut: function () { return sb.auth.signOut(); },
    claimAdmin: function () { return sb.rpc('claim_admin').then(ok); },
    isAdmin: function () {
      return sb.auth.getSession().then(function (r) {
        if (!r.data || !r.data.session) return false;
        return sb.rpc('is_admin').then(ok);
      });
    },

    /* site content and settings: one JSON row ('content') */
    loadContent: function () { return sb.from('site_settings').select('value').eq('key', 'content').maybeSingle().then(ok).then(function (r) { return r ? r.value : null; }); },
    saveContent: function (value) { value = window.MT && MT.publicCopy ? MT.publicCopy(value) : value; return sb.from('site_settings').upsert({ key: 'content', value: value, updated_at: new Date().toISOString() }, { onConflict: 'key' }).then(ok); },

    /* comments: visitors insert (unapproved), the public reads approved ones, admins approve and delete */
    submitComment: function (c) {
      return sb.from('comments').insert({ name: c.name || null, message: c.message, signature: c.signature || null, consent: true, approved: false }).then(ok);
    },
    listComments: function (all) {
      /* the signature column is private: the public query leaves it out, and admins read it through the admin_comments() function */
      if (all) return sb.rpc('admin_comments').then(ok);
      /* comments on short videos carry a short_id and stay with their clip. If the column does not exist yet, ask without the filter. */
      var base = function () { return sb.from('comments').select('id,name,message,approved,created_at').eq('approved', true).order('created_at', { ascending: false }).limit(300); };
      return base().is('short_id', null).then(function (r) { return r.error ? base().then(ok) : r.data; });
    },
    setCommentApproved: function (id, approved) { return sb.from('comments').update({ approved: approved, approved_at: approved ? new Date().toISOString() : null }).eq('id', id).then(ok); },
    deleteComment: function (id) { return sb.from('comments').delete().eq('id', id).then(ok); },

    /* anonymous analytics: events (clicks), visits and visitor preferences */
    track: function (kind, detail) { if (!sb) return; sb.from('events').insert({ kind: String(kind).slice(0, 30), detail: String(detail || '').slice(0, 200), device_hash: deviceId() }).then(function () {}, function () {}); },
    visit: function (kind, lang) { if (!sb) return; sb.from('visits').insert({ device_hash: deviceId(), device_kind: kind, lang: lang }).then(function () {}, function () {}); },
    savePrefs: function (prefs) { if (!sb) return; sb.from('visitor_prefs').insert({ device_hash: deviceId(), prefs: prefs }).then(function () {}, function () {}); },
    stats: function () {
      return Promise.all([
        sb.from('visits').select('device_hash,device_kind,lang,created_at').order('created_at', { ascending: false }).limit(5000).then(ok),
        sb.from('events').select('kind,detail,device_hash,created_at').order('created_at', { ascending: false }).limit(5000).then(ok)
      ]).then(function (r) {
        return {
          visits: r[0].map(function (v) { return { t: Date.parse(v.created_at), dev: v.device_kind, id: v.device_hash, lang: v.lang }; }),
          events: r[1].map(function (e) { return { t: Date.parse(e.created_at), k: e.kind, d: e.detail || '' }; })
        };
      });
    },

    /* media: files in the 'media' storage bucket, metadata in the media table */
    listMedia: function () { return sb.from('media').select('*').order('created_at', { ascending: true }).then(ok); },
    publicUrl: function (path) { return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; },
    uploadFile: function (path, blob) { return sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false }).then(ok); },
    removeFile: function (path) { return sb.storage.from(BUCKET).remove([path]).then(ok); },
    insertMedia: function (row) { return sb.from('media').insert(row).select().single().then(ok); },
    updateMedia: function (id, patch) { return sb.from('media').update(patch).eq('id', id).then(ok); },
    deleteMedia: function (id) { return sb.from('media').delete().eq('id', id).then(ok); },
    /* data management (admin): delete old events, blank donor phone numbers in gift reports */
    purgeEvents: function (days) { return sb.rpc('purge_events', { p_days: days }).then(ok); },
    redactPhones: function () { return sb.rpc('redact_event_phones').then(ok); },
    incrementPlays: function (id) { if (sb) sb.rpc('increment_plays', { p_id: id }).then(function () {}, function () {}); },

    /* ---- master brief additions. Each call fails quietly when supabase/migrations/2026-12-07_master-brief.sql has not been run yet;
       the callers fall back to the device and say so. ---- */
    /* upload with a progress callback (supabase-js has none), straight to the storage API with the session token or the public key */
    uploadWithProgress: function (path, blob, onProgress, bucket) {
      return (sb ? sb.auth.getSession() : Promise.resolve({ data: {} })).then(function (r) {
        var token = (r && r.data && r.data.session && r.data.session.access_token) || cfg.supabaseAnonKey;
        return new Promise(function (res, rej) {
          var x = new XMLHttpRequest();
          x.open('POST', cfg.supabaseUrl + '/storage/v1/object/' + (bucket || BUCKET) + '/' + path);
          x.setRequestHeader('apikey', cfg.supabaseAnonKey); x.setRequestHeader('Authorization', 'Bearer ' + token);
          x.setRequestHeader('x-upsert', 'false'); x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
          x.upload.onprogress = function (e) { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
          x.onload = function () { if (x.status >= 200 && x.status < 300) res(); else { var m = ''; try { m = JSON.parse(x.responseText).message; } catch (e) {} rej(new Error(m || ('Upload failed (' + x.status + ')'))); } };
          x.onerror = function () { rej(new Error('The connection dropped during the upload.')); };
          x.send(blob);
        });
      });
    },
    /* originals of protected photos: a PRIVATE bucket. Reading needs a real admin account (see the migration). */
    uploadOriginal: function (id, blob) { return sb.storage.from('originals').upload(String(id) + '.jpg', blob, { contentType: 'image/jpeg', upsert: true }).then(ok); },
    downloadOriginal: function (id) { return sb.storage.from('originals').download(String(id) + '.jpg').then(ok); },
    removeOriginal: function (id) { return sb.storage.from('originals').remove([String(id) + '.jpg']).then(ok); },
    probe: function () {
      var out = { originals: false, likes: false, comments: false };
      if (!sb) return Promise.resolve(out);
      return Promise.all([
        sb.storage.from('originals').list('', { limit: 1 }).then(function (r) { out.originals = !r.error; }, function () {}),
        sb.rpc('short_like_counts').then(function (r) { out.likes = !r.error; }, function () {}),
        sb.from('comments').select('short_id').limit(1).then(function (r) { out.comments = !r.error; }, function () {})
      ]).then(function () { return out; });
    },
    /* short videos: likes without sign-in. One like per device per clip (the device hash is the same anonymous one used for visits). */
    likeCounts: function () { return sb.rpc('short_like_counts').then(ok); },
    toggleLike: function (shortId) { return sb.rpc('toggle_short_like', { p_short: String(shortId), p_device: deviceId() }).then(ok); },
    listShortComments: function (shortId) { return sb.from('comments').select('id,name,message,created_at').eq('short_id', String(shortId)).eq('approved', true).order('created_at', { ascending: false }).limit(100).then(ok); },
    submitShortComment: function (shortId, c) { return sb.from('comments').insert({ name: c.name || null, message: c.message, consent: true, approved: false, short_id: String(shortId) }).then(ok); },
    /* every approved comment of one kind is public; this lists the rest for the admin's approvals queue */
    /* staff-side server functions (ARTEN, messages, video thumbnails). The site never holds a key for them. */
    fn: function (name, body, headers) {
      return sb.functions.invoke(name, { body: body || {}, headers: headers || {} }).then(function (r) { if (r.error) throw r.error; return r.data; });
    }
  };
  window.MTDB = DB;
})();
