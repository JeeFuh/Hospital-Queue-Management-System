/* ==========================================================
   report.js – Daily summary report (any date)
   Needs: config.js (db, DEPTS, ROOMS, esc)
   ========================================================== */

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const avg = list => list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
const minutes = (from, to) => (new Date(to) - new Date(from)) / 60000;

function todayText() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function loadReport() {
  const start = new Date($('date').value + 'T00:00:00');
  const end = new Date(start.getTime() + 86400000);
  $('rdate').textContent = start.toDateString();

  const { data, error } = await db.from('queue_entries').select('*')
    .gte('created_at', start.toISOString()).lt('created_at', end.toISOString());
  if (error) { $('cards').innerHTML = `<p>${esc(error.message)}</p>`; return; }
  render(data);
}

function render(rows) {
  const count = status => rows.filter(r => r.status === status).length;
  const waits = rows.filter(r => r.called_at).map(r => minutes(r.created_at, r.called_at));
  const services = rows.filter(r => r.called_at && r.completed_at && r.status === 'completed')
    .map(r => minutes(r.called_at, r.completed_at));

  // Busiest hour
  const hours = Array(24).fill(0);
  rows.forEach(r => hours[new Date(r.created_at).getHours()]++);
  const peak = Math.max(...hours);
  const h = hours.indexOf(peak);
  const hourText = h => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });

  // Line icons (same style as the admin page)
  const I = {
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    check: '<circle cx="12" cy="12" r="9"/><polyline points="8 12 11 15 16 9"/>',
    cross: '<circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    glass: '<path d="M6 2h12M6 22h12M7 2v4l5 6-5 6v4M17 2v4l-5 6 5 6v4"/>',
    star:  '<polygon points="12 2 15 9 22 9.5 17 14.5 18.5 22 12 18 5.5 22 7 14.5 2 9.5 9 9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    pulse: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'
  };
  const cards = [
    ['ic-blue',   I.users, rows.length,                         'Total patients'],
    ['ic-green',  I.check, count('completed'),                  'Completed'],
    ['ic-red',    I.cross, count('cancelled'),                  'Cancelled'],
    ['ic-amber',  I.glass, count('waiting') + count('serving'), 'Not finished'],
    ['ic-purple', I.star,  rows.filter(r => r.priority).length, 'Priority patients'],
    ['ic-blue',   I.clock, avg(waits) + ' min',                 'Average wait'],
    ['ic-green',  I.pulse, avg(services) + ' min',              'Average service time'],
    ['ic-purple', I.trend, peak ? hourText(h) : '-',            'Busiest hour']
  ];
  $('cards').innerHTML = cards.map(([cls, icon, value, label]) => `
    <div class="card">
      <div class="ic ${cls}"><svg viewBox="0 0 24 24">${icon}</svg></div>
      <div><b>${value}</b><span>${label}</span></div>
    </div>`).join('');

  // By department (includes departments that were removed from the list)
  const depts = [...new Set([...Object.keys(DEPTS), ...rows.map(r => r.department)])];
  $('dept').innerHTML = depts.map(d => {
    const list = rows.filter(r => r.department === d);
    return `<tr><td>${esc(d)}</td><td>${list.length}</td>
      <td>${list.filter(r => r.status === 'completed').length}</td>
      <td>${list.filter(r => r.status === 'cancelled').length}</td></tr>`;
  }).join('');

  // By room (taken from that day's records, so removed rooms still appear)
  const roomNames = [...new Set(rows.filter(r => r.counter).map(r => r.counter))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  $('rooms').innerHTML = roomNames.map(room => `
    <tr><td>${esc(room)}</td><td>${rows.filter(r => r.counter === room && r.called_at).length}</td></tr>`).join('')
    || '<tr><td colspan="2" class="empty">No rooms used</td></tr>';
}

$('date').value = todayText();
$('date').max = todayText();
$('date').onchange = loadReport;
$('print').onclick = () => window.print();
loadReport();