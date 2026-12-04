/* ==========================================================
   auth.js – Protects admin pages
   ========================================================== */

// Hide the page until we know the visitor is logged in
document.documentElement.hidden = true;
db.auth.getSession().then(({ data }) => {
  if (!data.session) location.replace('login.html');
  else document.documentElement.hidden = false;
});

// Log out: clear the session, wipe leftover saved logins, go to the login page
async function doLogout(destination = 'login.html') {
  try { await db.auth.signOut({ scope: 'local' }); } catch (err) { console.error(err); }
  [localStorage, sessionStorage].forEach(store =>
    Object.keys(store)
      .filter(key => key.startsWith('sb-'))
      .forEach(key => store.removeItem(key)));
  location.replace(destination);
}
document.getElementById('logout').onclick = e => { e.preventDefault(); doLogout(); };

// Auto logout after 15 minutes without activity
const IDLE_MINUTES = 15;
let idleTimer;
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => doLogout('login.html?timeout=1'), IDLE_MINUTES * 60000);
}
['click', 'keydown', 'mousemove', 'touchstart'].forEach(ev =>
  document.addEventListener(ev, resetIdle, { passive: true }));
resetIdle();