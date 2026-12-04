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

  const cards = [
    ['ic-blue',   '👥', rows.length,                 'Total patients'],
    ['ic-green',  '✔', count('completed'),           'Completed'],
    ['ic-amber',  '✖', count('cancelled'),           'Cancelled'],
    ['ic-purple', '⏳', count('waiting') + count('serving'), 'Not finished'],
    ['ic-amber',  '★', rows.filter(r => r.priority).length, 'Priority patients'],
    ['ic-blue',   '⏱', avg(waits) + ' min',          'Average wait'],
    ['ic-green',  '🩺', avg(services) + ' min',       'Average service time'],
    ['ic-purple', '📈', peak ? hourText(h) : '-',     'Busiest hour']
  ];
  $('cards').innerHTML = cards.map(([cls, icon, value, label]) => `
    <div class="card">
      <div class="ic ${cls}">${icon}</div>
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

  // By room
  $('rooms').innerHTML = ROOMS.map(room => `
    <tr><td>${room}</td><td>${rows.filter(r => r.counter === room && r.called_at).length}</td></tr>`).join('');
}

$('date').value = todayText();
$('date').max = todayText();
$('date').onchange = loadReport;
$('print').onclick = () => window.print();
loadReport();