/* Fog & Fern — Multi-Table Vanilla JS (single page)
   Put this file as script.js next to index.html and style.css
   Keep your logo image as logo.png in same folder
*/

/* ---------- storage keys ---------- */
const KEY_MENU = 'ff_menu_v1';
const KEY_SALES = 'ff_sales_v1';
const KEY_BILLNO = 'ff_billno_v1';
const KEY_TABLE_ORDERS = 'ff_table_orders_v1';

/* ---------- load state ---------- */
let menu = JSON.parse(localStorage.getItem(KEY_MENU) || '[]');
let sales = JSON.parse(localStorage.getItem(KEY_SALES) || '[]');
let nextBillNo = Number(localStorage.getItem(KEY_BILLNO) || 1);
let tableOrders = JSON.parse(localStorage.getItem(KEY_TABLE_ORDERS) || '{}');

// initialize tableOrders for 1..9 if missing
for(let t=1;t<=9;t++) if(!Array.isArray(tableOrders[String(t)])) tableOrders[String(t)] = [];

/* ---------- helpers ---------- */
function $(id){ return document.getElementById(id); }
function saveMenu(){ localStorage.setItem(KEY_MENU, JSON.stringify(menu)); }
function saveSales(){ localStorage.setItem(KEY_SALES, JSON.stringify(sales)); }
function saveBillNo(){ localStorage.setItem(KEY_BILLNO, String(nextBillNo)); }
function saveTableOrders(){ localStorage.setItem(KEY_TABLE_ORDERS, JSON.stringify(tableOrders)); }
function formatCurrency(v){ return '₹' + Number(v||0).toFixed(2); }
function pad(n, len=4){ return String(n).padStart(len,'0'); }
function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- tabs ---------- */
const tabBilling = $('tab-billing'), tabAdmin = $('tab-admin'), tabDashboard = $('tab-dashboard');
const panelBilling = $('panel-billing'), panelAdmin = $('panel-admin'), panelDashboard = $('panel-dashboard');
[tabBilling, tabAdmin, tabDashboard].forEach(btn=>{
  btn.addEventListener('click', ()=> {
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    if(btn.id==='tab-billing'){ panelBilling.classList.add('active'); renderMenu(); renderBill(); renderTableButtons(); }
    if(btn.id==='tab-admin'){ panelAdmin.classList.add('active'); renderAdmin(); }
    if(btn.id==='tab-dashboard'){ panelDashboard.classList.add('active'); updateDashboard(); renderRecent(); }
  });
});

/* ---------- multi-table state ---------- */
let currentTable = 1;
function renderTableButtons(){
  const container = document.getElementById('table-row');
  container.innerHTML = '';
  for(let t=1; t<=9; t++){
    const btn = document.createElement('button');
    btn.className = 'table-btn';
    btn.textContent = `Table ${t}`;
    btn.dataset.table = String(t);
    // badge if items present
    const count = tableOrders[String(t)]?.reduce((s,i)=>s+i.qty,0) || 0;
    if(count>0){
      const badge = document.createElement('span');
      badge.className = 'table-badge';
      badge.textContent = count;
      btn.appendChild(badge);
    }
    if(Number(btn.dataset.table) === currentTable) btn.classList.add('active');
    btn.addEventListener('click', ()=>{
      currentTable = Number(btn.dataset.table);
      $('current-table').textContent = String(currentTable);
      document.querySelectorAll('.table-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderBill();
    });
    container.appendChild(btn);
  }
}

/* ---------- menu & billing ---------- */
function renderMenu(){
  const menuContainer = $('menu-items');
  menuContainer.innerHTML = '';
  if(!menu.length){
    menuContainer.innerHTML = '<div class="muted">No items. Add items in Admin.</div>';
    return;
  }
  menu.forEach((it)=>{
    const btn = document.createElement('button');
    btn.className = 'menu-btn';
    btn.textContent = `${it.name} — ${formatCurrency(it.price)}`;
    btn.addEventListener('click', ()=> {
      addToOrder(it);
    });
    menuContainer.appendChild(btn);
  });
}

function addToOrder(item){
  const arr = tableOrders[String(currentTable)];
  const found = arr.find(x => x.id === item.id);
  if(found) found.qty += 1;
  else arr.push({ id: item.id, name: item.name, price: Number(item.price), qty: 1 });
  saveTableOrders(); renderBill(); renderTableButtons();
}

function renderBill(){
  const list = $('order-list');
  list.innerHTML = '';
  const arr = tableOrders[String(currentTable)] || [];
  let subtotal = 0;
  arr.forEach((it, idx) => {
    subtotal += it.price * it.qty;
    const li = document.createElement('li');
    const left = document.createElement('div');
    left.innerHTML = `<strong>${escapeHtml(it.name)}</strong><div style="font-size:12px;color:var(--muted)">₹${it.price.toFixed(2)} x ${it.qty}</div>`;
    const right = document.createElement('div');

    const minus = document.createElement('button'); minus.textContent='−'; minus.className='btn-edit';
    minus.addEventListener('click', ()=>{ if(it.qty>1) it.qty--; else arr.splice(idx,1); saveTableOrders(); renderBill(); renderTableButtons(); });

    const plus = document.createElement('button'); plus.textContent='+'; plus.className='btn-edit';
    plus.addEventListener('click', ()=>{ it.qty++; saveTableOrders(); renderBill(); renderTableButtons(); });

    const rem = document.createElement('button'); rem.textContent='Delete'; rem.className='btn-delete';
    rem.addEventListener('click', ()=>{ arr.splice(idx,1); saveTableOrders(); renderBill(); renderTableButtons(); });

    right.appendChild(minus); right.appendChild(plus); right.appendChild(rem);
    li.appendChild(left); li.appendChild(right);
    li.style.display='flex'; li.style.justifyContent='space-between'; li.style.alignItems='center';
    list.appendChild(li);
  });

  const disc = Number($('discount').value) || 0;
  $('subtotal').textContent = formatCurrency(subtotal);
  $('discount-show').textContent = formatCurrency(disc);
  const total = Math.max(0, subtotal - disc);
  $('total').textContent = formatCurrency(total);
}

/* ---------- admin ---------- */
const addItemForm = $('add-item-form');
if(addItemForm){
  addItemForm.addEventListener('submit', e=>{
    e.preventDefault();
    const name = $('item-name').value.trim();
    const price = Number($('item-price').value);
    const category = $('item-cat').value || 'Other';
    if(!name || isNaN(price)){ alert('Enter valid name & price'); return; }
    const newItem = { id: Date.now(), name, price: Number(price), category };
    menu.push(newItem); saveMenu();
    addItemForm.reset();
    renderAdmin(); renderMenu();
  });
}

function renderAdmin(){
  const list = $('menu-list');
  list.innerHTML = '';
  if(!menu.length){ list.innerHTML = '<p class="muted">No items yet.</p>'; return; }
  menu.forEach((it, idx)=>{
    const row = document.createElement('div'); row.className='menu-item-row';
    const left = document.createElement('div'); left.textContent = `${it.name} — ${formatCurrency(it.price)} (${it.category})`;
    const actions = document.createElement('div');
    const edit = document.createElement('button'); edit.className='btn-edit'; edit.textContent='Edit';
    edit.addEventListener('click', ()=> {
      const newName = prompt('Name', it.name); if(newName===null) return;
      const newPrice = prompt('Price', it.price); if(newPrice===null) return;
      if(newName.trim()==='' || isNaN(Number(newPrice))) return alert('Invalid'); 
      menu[idx].name = newName.trim(); menu[idx].price = Number(newPrice); saveMenu(); renderAdmin(); renderMenu();
    });
    const del = document.createElement('button'); del.className='btn-delete'; del.textContent='Delete';
    del.addEventListener('click', ()=> {
      if(confirm(`Delete "${it.name}"?`)){ menu.splice(idx,1); saveMenu(); renderAdmin(); renderMenu(); }
    });
    actions.appendChild(edit); actions.appendChild(del);
    row.appendChild(left); row.appendChild(actions); list.appendChild(row);
  });
}

/* ---------- generate & print for current table ---------- */
$('btn-generate')?.addEventListener('click', generateAndPrint);
$('btn-clear-table')?.addEventListener('click', ()=>{
  if(!confirm(`Clear all items for Table ${currentTable}?`)) return;
  tableOrders[String(currentTable)] = []; saveTableOrders(); renderBill(); renderTableButtons();
});

function generateAndPrint(){
  const arr = tableOrders[String(currentTable)] || [];
  if(arr.length===0){ alert('Add items to bill'); return; }
  const discount = Number($('discount').value || 0);
  const subtotal = arr.reduce((s,i)=>s+i.price*i.qty,0);
  const total = Math.max(0, subtotal - discount);

  const bill = {
    billNo: pad(nextBillNo,4),
    date: new Date().toISOString(),
    table: String(currentTable),
    items: arr.map(i=>({ name:i.name, qty:i.qty, rate:i.price, amount: i.price*i.qty })),
    subtotal, discount, total
  };

  // persist sale
  sales.unshift({ id: Date.now(), billNo: bill.billNo, date: bill.date, table: bill.table, total: bill.total, items: bill.items });
  saveSales();
  nextBillNo++; saveBillNo();

  // clear only this table
  //tableOrders[String(currentTable)] = []; saveTableOrders();

  // print
  const html = buildReceiptHTML(bill);
  const w = window.open();
  if(!w){
    $('print-area').innerHTML = html;
    window.print();
  } else {
    w.document.write(html); w.document.close();
    setTimeout(()=>{ w.focus(); w.print(); w.close(); }, 400);
  }

  renderBill(); renderTableButtons(); updateDashboard(); renderRecent();
}

/* ---------- receipt html builder (template) ---------- */
function buildReceiptHTML(bill){
  const BUSINESS_NAME = 'Fog & Fern Cafe';
  const ADD1 = 'Dharampur, Himachal Pradesh';
  const INSTAGRAM = '@fogandferncafe';
  const dateStr = new Date(bill.date).toLocaleString();

  const lines = bill.items.map(it=>{
    return `<div style="display:flex;justify-content:space-between;font-size:12px;">
      <div style="flex:1;text-align:left">${escapeHtml(it.name)}</div>
      <div style="width:36px;text-align:right">${it.qty}</div>
      <div style="width:50px;text-align:right">${Number(it.rate).toFixed(2)}</div>
      <div style="width:58px;text-align:right">${Number(it.amount).toFixed(2)}</div>
    </div>`;
  }).join('');

  const receipt = `
  <div id="receipt" style="font-family:monospace; width:80mm; padding:8px; color:#000;">
    <div style="text-align:center; margin-bottom:6px;">
      <img src="logo.png" alt="" style="max-height:40px; display:block; margin:0 auto 6px auto;" onerror="this.style.display='none'"/>
      <div style="font-weight:700; font-size:14px">${BUSINESS_NAME}</div>
      <div style="font-size:11px">${ADD1}</div>
    </div>

    <div style="border-top:1px dashed #000; margin:8px 0;"></div>

    <div style="display:flex;justify-content:space-between; font-size:11px;">
      <div>Bill No : ${bill.billNo}</div>
      <div>${dateStr}</div>
    </div>
    <div style="display:flex;justify-content:space-between; font-size:11px; margin-top:4px;">
      <div>Table : ${escapeHtml(bill.table)}</div>
    </div>

    <div style="border-top:1px dashed #000; margin:8px 0;"></div>

    <div style="font-weight:700; display:flex; justify-content:space-between; font-size:12px;">
      <div style="flex:1;text-align:left">Item</div>
      <div style="width:36px;text-align:right">Qty</div>
      <div style="width:50px;text-align:right">Rate</div>
      <div style="width:58px;text-align:right">Amount</div>
    </div>

    <div style="border-top:1px dashed #000; margin:6px 0;"></div>

    <div class="receipt-items">${lines}</div>

    <div style="border-top:1px dashed #000; margin:8px 0;"></div>

    <div style="display:flex;justify-content:space-between; font-size:12px;">
      <div>Subtotal</div><div>${Number(bill.subtotal).toFixed(2)}</div>
    </div>
    <div style="display:flex;justify-content:space-between; font-size:12px;">
      <div>Discount</div><div>${Number(bill.discount).toFixed(2)}</div>
    </div>

    <div style="border-top:1px dashed #000; margin:6px 0;"></div>

    <div style="display:flex;justify-content:space-between; font-weight:800; font-size:13px;">
      <div>TOTAL</div><div>${Number(bill.total).toFixed(2)}</div>
    </div>

    <div style="border-top:1px dashed #000; margin:8px 0;"></div>

    <div style="text-align:center; font-size:11px; margin-top:8px;">
      <div>Thank you for visiting!</div>
      <div>Follow us on Instagram: ${INSTAGRAM}</div>
    </div>
  </div>
  `;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bill</title></head><body>${receipt}</body></html>`;
}

/* ---------- sales persistence & dashboard ---------- */
function loadSales(){ sales = JSON.parse(localStorage.getItem(KEY_SALES) || '[]'); }
function updateDashboard(){
  loadSales();
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayIndex = startOfDay.getDay();
  const diffToMonday = (dayIndex === 0) ? -6 : (1 - dayIndex);
  const startOfWeek = new Date(startOfDay); startOfWeek.setDate(startOfDay.getDate() + diffToMonday);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const dayTotal = sales.filter(s => new Date(s.date) >= startOfDay).reduce((a,b)=>a+b.total,0);
  const weekTotal = sales.filter(s => new Date(s.date) >= startOfWeek).reduce((a,b)=>a+b.total,0);
  const monthTotal = sales.filter(s => new Date(s.date) >= startOfMonth).reduce((a,b)=>a+b.total,0);

  $('dash-day').textContent = formatCurrency(dayTotal);
  $('dash-week').textContent = formatCurrency(weekTotal);
  $('dash-month').textContent = formatCurrency(monthTotal);
}

/* ---------- recent bills ---------- */
function renderRecent(){
  loadSales();
  const box = $('recent-bills'); if(!box) return;
  box.innerHTML = '';
  if(!sales.length){ box.innerHTML = '<div class="muted">No bills yet.</div>'; return; }
  sales.slice(0,10).forEach(s => {
    const d = new Date(s.date);
    const row = document.createElement('div'); row.className='menu-item-row';
    const left = document.createElement('div'); left.textContent = `#${s.billNo} ${d.toLocaleString()}`;
    const right = document.createElement('div'); right.textContent = formatCurrency(s.total);
    row.appendChild(left); row.appendChild(right); box.appendChild(row);
  });
}

/* ---------- export csv & clear ---------- */
$('export-sales')?.addEventListener('click', () => {
  loadSales();
  if(!sales.length) return alert('No sales to export');
  const rows = ['billNo,date,table,total,items'];
  sales.forEach(s => {
    const items = s.items.map(it=>`${it.name} x${it.qty}`).join('|');
    rows.push(`${s.billNo},"${s.date}",${s.table},${s.total},"${items}"`);
  });
  const blob = new Blob([rows.join('\n')], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='sales.csv'; a.click();
  URL.revokeObjectURL(url);
});

$('clear-sales')?.addEventListener('click', () => {
  if(!confirm('Clear all recorded sales?')) return;
  sales = []; saveSales(); updateDashboard(); renderRecent(); alert('Cleared');
});

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  renderTableButtons();
  renderMenu();
  renderBill();
  renderAdmin();
  updateDashboard();
  renderRecent();
});

/* ---------- Backup & Restore ---------- */
$('backup-data')?.addEventListener('click', () => {
  const data = {
    menu,
    sales,
    tableOrders,
    nextBillNo
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fogandfern_backup_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  alert('Backup downloaded successfully!');
});

$('restore-data')?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (!data.menu || !data.sales || !data.tableOrders) {
        alert('Invalid backup file');
        return;
      }
      if (!confirm('This will replace your current data. Continue?')) return;
      menu = data.menu;
      sales = data.sales;
      tableOrders = data.tableOrders;
      nextBillNo = data.nextBillNo || 1;
      localStorage.setItem('ff_menu_v1', JSON.stringify(menu));
      localStorage.setItem('ff_sales_v1', JSON.stringify(sales));
      localStorage.setItem('ff_table_orders_v1', JSON.stringify(tableOrders));
      localStorage.setItem('ff_billno_v1', String(nextBillNo));
      alert('Data restored successfully! Refreshing...');
      location.reload();
    } catch (err) {
      alert('Failed to restore backup: ' + err.message);
    }
  };
  reader.readAsText(file);
});
