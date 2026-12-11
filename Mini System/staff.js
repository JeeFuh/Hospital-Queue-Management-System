/* ==========================================================
   staff.js – Admin approves or declines staff accounts
   Needs: config.js (db, esc)
   ========================================================== */

const $ = id => document.getElementById(id);
let me = null;                                   // id of the logged-in admin
let people = [];

function toast(message) {
  const t = $('toast');
  t.textContent = message;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// Confirmation pop-up: resolves true (OK) or false (Cancel)
function confirmBox(title, message, ok, danger) {
  $('m-title').textContent = title;
  $('m-body').innerHTML = `<p>${esc(message)}</p>`;
  $('m-ok').textContent = ok;
  $('m-ok').className = 'btn ' + (danger ? 'red' : 'blue');
  $('modal').hidden = false;
  return new Promise(resolve => {
    const close = result => { $('modal').hidden = true; resolve(result); };
    $('m-ok').onclick = () => close(true);
    $('m-cancel').onclick = () => close(false);
  });
}

async function load() {
  const { data: { session } } = await db.auth.getSession();
  me = session.user.id;
  const { data, error } = await db.from('staff_profiles').select('*');
  if (error) return toast('Failed: ' + error.message);
  const order = { pending: 0, approved: 1, rejected: 2 };
  people = data.sort((a, b) => order[a.status] - order[b.status] ||
    new Date(b.created_at) - new Date(a.created_at));
  render();
}

function buttons(p) {
  if (p.user_id === me) return '<span class="hint">You</span>';
  const b = [];
  if (p.status !== 'approved') b.push(`<button class="btn green" onclick="update('${p.user_id}', 'approved')">Approve</button>`);
  if (p.status === 'pending')  b.push(`<button class="btn red" onclick="update('${p.user_id}', 'rejected')">Decline</button>`);
  if (p.status === 'approved') {
    if (p.role === 'staff') b.push(`<button class="btn blue" onclick="setRole('${p.user_id}', 'admin')">Make admin</button>`);
    b.push(`<button class="btn red" onclick="update('${p.user_id}', 'rejected')">Revoke access</button>`);
  }
  return b.join(' ');
}

function render() {
  $('tbody').innerHTML = people.map(p => `
    <tr>
      <td>${esc(p.full_name || '-')}</td>
      <td>${esc(p.email)}</td>
      <td><span class="st ${p.status === 'approved' ? 'completed' : p.status === 'pending' ? 'waiting' : 'cancelled'}">${p.status}</span></td>
      <td>${p.role}</td>
      <td>${new Date(p.created_at).toLocaleDateString()}</td>
      <td>${buttons(p)}</td>
    </tr>`).join('') || '<tr><td colspan="6" class="empty">No accounts yet</td></tr>';
}

async function update(id, status) {
  const p = people.find(x => x.user_id === id);
  const ok = await confirmBox(
    status === 'approved' ? 'Approve access?' : 'Remove access?',
    status === 'approved'
      ? `${p.email} will be able to log in and manage the queue.`
      : `${p.email} will no longer be able to log in.`,
    status === 'approved' ? 'Approve' : 'Yes, remove', status !== 'approved');
  if (!ok) return;
  const { error } = await db.from('staff_profiles').update({ status }).eq('user_id', id);
  toast(error ? 'Failed: ' + error.message : 'Updated');
  load();
}

async function setRole(id, role) {
  const p = people.find(x => x.user_id === id);
  const ok = await confirmBox('Make admin?',
    `${p.email} will be able to approve or remove other staff.`, 'Make admin', false);
  if (!ok) return;
  const { error } = await db.from('staff_profiles').update({ role }).eq('user_id', id);
  toast(error ? 'Failed: ' + error.message : 'Role updated');
  load();
}

$('reload').onclick = load;
$('modal').onclick = e => { if (e.target.id === 'modal') $('m-cancel').click(); };
load();