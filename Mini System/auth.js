/* ==========================================================
   auth.js – Protects admin pages
   Only logged-in AND approved staff can stay on the page.
   Pages marked <body data-admin-only="1"> also need the admin role.
   ========================================================== */

// Hide the page until we know the visitor is allowed in
document.documentElement.hidden = true;

async function guard() {
  const { data } = await db.auth.getSession();
  if (!data.session) return location.replace('login.html');

  const { data: profile } = await db.from('staff_profiles')
    .select('status, role').eq('user_id', data.session.user.id).maybeSingle();
  if (!profile || profile.status !== 'approved') return doLogout('login.html?pending=1');

  const isAdmin = profile.role === 'admin';
  const link = document.getElementById('staff-link');
  if (link && isAdmin) link.hidden = false;                      // show "Staff access" to admins only
  if (document.body.dataset.adminOnly && !isAdmin) return location.replace('index.html');

  document.documentElement.hidden = false;
}
guard();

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