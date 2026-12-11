/* ==========================================================
   app.js – Admin page
   Features: add / edit / delete patients (CRUD), call, voice,
   complete / cancel with confirmation, status tabs, pagination
   Needs: config.js (db, DEPTS, ROOMS, loadToday, live, esc)
   ========================================================== */

// ---------- 1. Setup ----------
let rows = [];                       // today's queue entries
let filter = 'all';                  // active status tab
let page = 1;                        // current table page
const PAGE_SIZE = 8;
const VOICE_COOLDOWN_SECONDS = 10;      // minimum wait between voice calls
const lastVoice = {};                 // remembers the last voice call per patient
const STATUSES = ['all', 'waiting', 'serving', 'completed', 'cancelled'];
const $ = id => document.getElementById(id);

const deptOptions = selected => Object.keys(DEPTS)
  .map(d => `<option ${d === selected ? 'selected' : ''}>${d}</option>`).join('');
$('dept').innerHTML = '<option value="">Select department</option>' + deptOptions();


// ---------- 2. Data, toast and modal ----------
// Rooms are stored in Supabase, so every device sees the same list
async function loadRooms() {
  const { data, error } = await db.from('rooms').select('name').order('id');
  if (!error && data) ROOMS.splice(0, ROOMS.length, ...data.map(r => r.name));
}

async function refresh() {
  [rows] = await Promise.all([loadToday(), loadRooms()]);
  render();
}

function toast(message) {
  const t = $('toast');
  t.textContent = message;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// Opens the modal and resolves true (OK) or false (Cancel / Esc / outside click)
function showModal({ title, body, ok = 'Confirm', danger = false }) {
  $('m-title').textContent = title;
  $('m-body').innerHTML = body;
  $('m-ok').textContent = ok;
  $('m-ok').className = 'btn ' + (danger ? 'red' : 'blue');
  $('modal').hidden = false;
  return new Promise(resolve => {
    const close = result => { $('modal').hidden = true; resolve(result); };
    $('m-ok').onclick = () => close(true);
    $('m-cancel').onclick = () => close(false);
  });
}
const confirmBox = (title, message, ok, danger) =>
  showModal({ title, body: `<p>${esc(message)}</p>`, ok, danger });


// ---------- 3. Rendering ----------
function render() {
  renderStats();
  renderRooms();
  renderTabs();
  renderTable();
}

function renderStats() {
  const count = status => rows.filter(r => r.status === status).length;
  $('s-wait').textContent  = count('waiting');
  $('s-serve').textContent = count('serving');
  $('s-done').textContent  = count('completed');
  $('s-total').textContent = rows.length;
}

function renderRooms() {
  $('rooms').innerHTML = ROOMS.map((room, i) => {
    const patient = rows.find(r => r.status === 'serving' && r.counter === room);
    return `
      <div class="room ${patient ? 'busy' : ''}">
        <b>${esc(room)}</b>
        <span class="tag">${patient ? 'Busy' : 'Online'}</span>
        <p>${patient ? esc(patient.queue_no) + ' · ' + esc(patient.patient_name) : 'Available'}</p>
        <button class="room-x" onclick="removeRoom(${i})">Remove</button>
      </div>`;
  }).join('') || '<p class="empty">No rooms yet. Click "Add room".</p>';
}

// Status tabs with counts (All, Waiting, Serving, Completed, Cancelled)
function renderTabs() {
  $('tabs').innerHTML = STATUSES.map(s => {
    const n = s === 'all' ? rows.length : rows.filter(r => r.status === s).length;
    return `<button class="tab ${s === filter ? 'active' : ''}" onclick="setFilter('${s}')">${s} (${n})</button>`;
  }).join('');
}
function setFilter(status) { filter = status; page = 1; renderTabs(); renderTable(); }

// Buttons in the Actions column depend on the patient's status
function actionButtons(r) {
  const b = [];
  if (r.status === 'waiting') {
    b.push(`<button class="btn green" onclick="callNext(${r.id})">Call</button>`);
    b.push(`<button class="btn gray" onclick="editPatient(${r.id})">Edit</button>`);
    b.push(`<button class="btn red" onclick="finish(${r.id}, 'cancelled')">Cancel</button>`);
  }
  if (r.status === 'serving') {
    b.push(`<button class="btn amber" onclick="recallVoice(${r.id})">🔔 Call Voice</button>`);
    b.push(`<button class="btn blue" onclick="finish(${r.id}, 'completed')">Complete</button>`);
    b.push(`<button class="btn red" onclick="finish(${r.id}, 'cancelled')">Cancel</button>`);
  }
  if (r.status === 'completed' || r.status === 'cancelled') {
    b.push(`<button class="btn red" onclick="deletePatient(${r.id})">Delete</button>`);
  }
  return b.join(' ');
}

function renderTable() {
  // Order: serving → waiting → completed → cancelled, priority first, then oldest first
  const order = { serving: 0, waiting: 1, completed: 2, cancelled: 3 };
  const list = [...rows]
    .filter(r => filter === 'all' || r.status === filter)
    .sort((a, b) =>
      order[a.status] - order[b.status] ||
      (b.priority - a.priority) ||
      new Date(a.created_at) - new Date(b.created_at));

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  page = Math.min(page, pages);
  const start = (page - 1) * PAGE_SIZE;
  const visible = list.slice(start, start + PAGE_SIZE);

  $('tbody').innerHTML = visible.map(r => `
    <tr>
      <td>
        <b class="mono">${esc(r.queue_no)}</b>
        ${r.priority ? '<span class="tag pr">Priority</span>' : ''}
      </td>
      <td>${esc(r.patient_name)}</td>
      <td><span class="tag">${esc(r.department)}</span></td>
      <td>
        <span class="st ${r.status}">${r.status}</span>
        ${r.counter ? ' · ' + r.counter : ''}
      </td>
      <td>${new Date(r.created_at).toLocaleTimeString()}</td>
      <td>${actionButtons(r)}</td>
    </tr>`).join('') ||
    '<tr><td colspan="6" class="empty">No patients in this list</td></tr>';

  renderPager(list.length, start, visible.length, pages);
}

function renderPager(total, start, shown, pages) {
  $('pager').innerHTML = !total ? '' : `
    <span>Showing ${start + 1}–${start + shown} of ${total}</span>
    <div>
      <button class="btn gray" onclick="goPage(-1)" ${page <= 1 ? 'disabled' : ''}>Prev</button>
      <span class="pg">Page ${page} of ${pages}</span>
      <button class="btn gray" onclick="goPage(1)" ${page >= pages ? 'disabled' : ''}>Next</button>
    </div>`;
}
function goPage(step) { page += step; renderTable(); }


// ---------- 4. Actions (Create, Update, Delete, Call) ----------

// CREATE – add a patient and generate a queue number (e.g. G001)
$('form').onsubmit = async e => {
  e.preventDefault();
  const dept = $('dept').value;
  const prefix = DEPTS[dept];
  const seq = rows.filter(r => r.queue_no.startsWith(prefix)).length + 1;
  const queue_no = prefix + String(seq).padStart(3, '0');

  const { error } = await db.from('queue_entries').insert({
    queue_no,
    patient_name: $('name').value.trim(),
    department: dept,
    priority: $('prio').checked
  });
  if (error) return toast('Failed: ' + error.message);

  $('result').hidden = false;
  $('result-no').textContent = queue_no;
  e.target.reset();
  refresh();
};

// UPDATE – edit name, department or priority of a waiting patient
async function editPatient(id) {
  const r = rows.find(x => x.id === id);
  const ok = await showModal({
    title: 'Edit patient · ' + r.queue_no,
    ok: 'Save changes',
    body: `
      <label>Patient name</label>
      <input id="e-name" maxlength="60" value="${esc(r.patient_name)}">
      <label>Department</label>
      <select id="e-dept">${deptOptions(r.department)}</select>
      <label class="check"><input type="checkbox" id="e-prio" ${r.priority ? 'checked' : ''}> Priority</label>`
  });
  if (!ok) return;

  const name = $('e-name').value.trim();
  if (!name) return toast('Name cannot be empty');
  const { error } = await db.from('queue_entries')
    .update({ patient_name: name, department: $('e-dept').value, priority: $('e-prio').checked })
    .eq('id', id);
  toast(error ? 'Failed: ' + error.message : 'Patient updated');
  refresh();
}

// DELETE – remove a finished record (with confirmation)
async function deletePatient(id) {
  const r = rows.find(x => x.id === id);
  const ok = await confirmBox('Delete record?',
    `${r.queue_no} · ${r.patient_name} will be permanently removed.`, 'Delete', true);
  if (!ok) return;
  const { error } = await db.from('queue_entries').delete().eq('id', id);
  toast(error ? 'Failed: ' + error.message : 'Record deleted');
  refresh();
}

// Add a new room
async function addRoom() {
  let n = ROOMS.length + 1;
  while (ROOMS.includes('Room ' + n)) n++;
  const ok = await showModal({
    title: 'Add room',
    ok: 'Add room',
    body: `<label>Room name</label><input id="r-name" maxlength="30" value="Room ${n}">`
  });
  if (!ok) return;

  const name = $('r-name').value.trim();
  if (!name) return toast('Room name cannot be empty');
  if (ROOMS.some(r => r.toLowerCase() === name.toLowerCase())) return toast('That room already exists');
  const { error } = await db.from('rooms').insert({ name });
  toast(error ? 'Failed: ' + error.message : 'Room added');
  refresh();
}

// Remove a room (not allowed while a patient is being served there)
async function removeRoom(i) {
  const room = ROOMS[i];
  if (rows.some(r => r.status === 'serving' && r.counter === room)) {
    return toast(room + ' is busy. Complete the patient first.');
  }
  const ok = await confirmBox('Remove room?', `${room} will be removed from the list.`, 'Remove', true);
  if (!ok) return;
  const { error } = await db.from('rooms').delete().eq('name', room);
  toast(error ? 'Failed: ' + error.message : 'Room removed');
  refresh();
}

// Call a waiting patient – the admin confirms which room to send them to
async function callNext(id) {
  if (!ROOMS.length) return toast('No rooms yet. Add a room first.');
  const r = rows.find(x => x.id === id);
  const isBusy = room => rows.some(x => x.status === 'serving' && x.counter === room);
  const free = ROOMS.filter(room => !isBusy(room));
  if (!free.length) return toast('All rooms are busy. Complete a patient first.');

  // Suggest the room named after the patient's department, otherwise the first free room
  const match = free.find(room => room.toLowerCase().includes(r.department.toLowerCase()));
  const suggested = match || free[0];
  const options = ROOMS.map((room, i) => `
    <option value="${i}" ${isBusy(room) ? 'disabled' : ''} ${room === suggested ? 'selected' : ''}>
      ${esc(room)}${isBusy(room) ? ' (busy)' : ''}
    </option>`).join('');

  const ok = await showModal({
    title: 'Call patient',
    ok: 'Call patient',
    body: `
      <p><b class="mono">${esc(r.queue_no)}</b> · ${esc(r.patient_name)}<br>
         Department: <b>${esc(r.department)}</b></p>
      <label>Send to room</label>
      <select id="c-room">${options}</select>`
  });
  if (!ok) return;

  const room = ROOMS[$('c-room').value];
  if (isBusy(room)) return toast(room + ' is busy. Choose another room.');
  await db.from('queue_entries')
    .update({ status: 'serving', counter: room, called_at: new Date().toISOString() })
    .eq('id', id);
  toast(`${r.queue_no} called to ${room}`);
  refresh();
}

// Ask the display screen to announce the number again
// (needs confirmation and a short cooldown so it can't be spammed)
async function recallVoice(id) {
  const r = rows.find(x => x.id === id);
  const wait = VOICE_COOLDOWN_SECONDS * 1000 - (Date.now() - (lastVoice[id] || 0));
  if (wait > 0) return toast(`Please wait ${Math.ceil(wait / 1000)}s before calling again.`);

  const ok = await confirmBox('Repeat voice call?',
    `Announce ${r.queue_no} again on the display screen (${r.counter})?`, 'Call voice');
  if (!ok) return;

  lastVoice[id] = Date.now();
  const { error } = await db.from('queue_entries')
    .update({ recall_at: new Date().toISOString() }).eq('id', id);
  toast(error ? 'Failed: ' + error.message : '🔔 Voice call sent to the display screen');
}

// Complete or cancel a patient – asks for confirmation first
async function finish(id, status) {
  const r = rows.find(x => x.id === id);
  const done = status === 'completed';
  const ok = await confirmBox(done ? 'Complete this patient?' : 'Cancel this patient?',
    `${r.queue_no} · ${r.patient_name}`, done ? 'Complete' : 'Yes, cancel', !done);
  if (!ok) return;
  await db.from('queue_entries')
    .update({ status, completed_at: new Date().toISOString() }).eq('id', id);
  refresh();
}


// ---------- 5. Events & start-up ----------
$('refresh').onclick = async () => {
  const btn = $('refresh');
  btn.disabled = true;
  btn.textContent = 'Refreshing...';
  await refresh();
  btn.textContent = '✔ Refreshed';
  setTimeout(() => { btn.textContent = 'Refresh'; btn.disabled = false; }, 800);
};

$('add-room').onclick = addRoom;
$('modal').onclick = e => { if (e.target.id === 'modal') $('m-cancel').click(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('modal').hidden) $('m-cancel').click();
});

setInterval(() => $('clock').textContent = new Date().toLocaleString(), 1000);
live(refresh);                                   // realtime updates + 5s polling