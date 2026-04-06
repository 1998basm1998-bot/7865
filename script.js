// --- Data Structure & Initial Setup ---
const defaultData = {
    settings: { taxPercent: 10, defaultProfit: 50 },
    companies: [],
    history: []
};

let appData = JSON.parse(localStorage.getItem('dhifafData')) || defaultData;
let currentCompanyId = null;

// Save Data
function saveData() {
    localStorage.setItem('dhifafData', JSON.stringify(appData));
    updateDashboard();
}

// Log Operation
function logOp(text) {
    appData.history.unshift({ text, date: new Date().toLocaleString('ar-IQ') });
    if(appData.history.length > 10) appData.history.pop();
}

// --- Navigation Logic ---
document.querySelectorAll('.bottom-nav .nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
        
        if(btn.dataset.target === 'tab-companies') {
            closeCompanyDetails();
            renderCompaniesList();
        }
        if(btn.dataset.target === 'tab-reports') renderReports();
    });
});

document.querySelectorAll('.inner-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.inner-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.inner-content').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
    });
});

// --- Calculations ---
function calculateCompanyStats(company) {
    let containers = 0, profits = 0, payments = 0, fees = 0;
    company.containers.forEach(c => { containers += c.count; profits += c.totalProfit; });
    company.payments.forEach(p => { payments += p.amount; });
    company.clearance.forEach(c => { fees += c.fees; });
    return { containers, profits, payments, fees };
}

function calculateGlobalStats() {
    let totalComp = appData.companies.length;
    let totalCont = 0, totalProfits = 0;
    appData.companies.forEach(c => {
        let stats = calculateCompanyStats(c);
        totalCont += stats.containers;
        totalProfits += stats.profits;
    });
    let totalTaxes = (totalProfits * appData.settings.taxPercent) / 100;
    let netProfit = totalProfits - totalTaxes;
    return { totalComp, totalCont, totalProfits, totalTaxes, netProfit };
}

// --- Dashboard ---
function updateDashboard() {
    const stats = calculateGlobalStats();
    document.getElementById('stat-companies').innerText = stats.totalComp;
    document.getElementById('stat-containers').innerText = stats.totalCont;
    document.getElementById('stat-profits').innerText = stats.totalProfits.toLocaleString();
    document.getElementById('stat-taxes').innerText = stats.totalTaxes.toLocaleString();
    document.getElementById('stat-net').innerText = stats.netProfit.toLocaleString();

    const historyUl = document.getElementById('recent-operations');
    historyUl.innerHTML = '';
    appData.history.forEach(h => {
        historyUl.innerHTML += `<li><small>${h.date}</small> - ${h.text}</li>`;
    });
}

// --- Companies Management ---
document.getElementById('form-company').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('comp-name').value;
    const newComp = {
        id: Date.now(), name, phone: document.getElementById('comp-phone').value,
        containers: [], payments: [], clearance: [], bills: []
    };
    appData.companies.push(newComp);
    logOp(`إضافة شركة: ${name}`);
    saveData(); e.target.reset(); renderCompaniesList();
    Swal.fire('نجاح', 'تمت إضافة الشركة', 'success');
});

function renderCompaniesList() {
    const list = document.getElementById('companies-list');
    list.innerHTML = '';
    const selectFilter = document.getElementById('filter-company');
    selectFilter.innerHTML = '<option value="all">كل الشركات</option>';

    appData.companies.forEach(c => {
        let stats = calculateCompanyStats(c);
        list.innerHTML += `
            <div class="card 3d-box" onclick="openCompanyDetails(${c.id})">
                <div>
                    <strong>${c.name}</strong><br>
                    <small>حاويات: ${stats.containers} | دفعات: ${stats.payments.toLocaleString()}</small>
                </div>
                <button class="delete-btn" onclick="event.stopPropagation(); deleteCompany(${c.id})"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        selectFilter.innerHTML += `<option value="${c.id}">${c.name}</option>`;
    });
}

window.deleteCompany = function(id) {
    Swal.fire({ title: 'تأكيد الحذف', icon: 'warning', showCancelButton: true }).then(r => {
        if(r.isConfirmed) {
            appData.companies = appData.companies.filter(c => c.id !== id);
            logOp('حذف شركة من النظام');
            saveData(); renderCompaniesList();
        }
    });
}

// --- Company Details ---
window.openCompanyDetails = function(id) {
    currentCompanyId = id;
    const comp = appData.companies.find(c => c.id === id);
    document.getElementById('current-company-name').innerText = comp.name;
    document.getElementById('companies-main-view').style.display = 'none';
    document.getElementById('company-details-view').style.display = 'block';
    
    // Set default profit
    document.getElementById('cont-profit').value = appData.settings.defaultProfit;
    document.getElementById('cont-date').valueAsDate = new Date();
    document.getElementById('pay-date').valueAsDate = new Date();
    document.getElementById('bill-date').valueAsDate = new Date();
    
    renderCompanyData();
}

window.closeCompanyDetails = function() {
    currentCompanyId = null;
    document.getElementById('companies-main-view').style.display = 'block';
    document.getElementById('company-details-view').style.display = 'none';
}

function renderCompanyData() {
    if(!currentCompanyId) return;
    const comp = appData.companies.find(c => c.id === currentCompanyId);
    
    const tCont = document.querySelector('#table-containers tbody'); tCont.innerHTML = '';
    comp.containers.forEach(x => tCont.innerHTML += `<tr><td>${x.count}</td><td>${x.profitPer}</td><td>${x.totalProfit}</td><td>${x.date}</td><td><i class="fa-solid fa-trash delete-btn" onclick="delItem('containers',${x.id})"></i></td></tr>`);
    
    const tPay = document.querySelector('#table-payments tbody'); tPay.innerHTML = '';
    comp.payments.forEach(x => tPay.innerHTML += `<tr><td>${x.amount}</td><td>${x.date}</td><td>${x.notes}</td><td><i class="fa-solid fa-trash delete-btn" onclick="delItem('payments',${x.id})"></i></td></tr>`);
    
    const tClr = document.querySelector('#table-clearance tbody'); tClr.innerHTML = '';
    comp.clearance.forEach(x => tClr.innerHTML += `<tr><td>${x.details}</td><td>${x.fees}</td><td>${x.status}</td><td><i class="fa-solid fa-trash delete-btn" onclick="delItem('clearance',${x.id})"></i></td></tr>`);
    
    const tBill = document.querySelector('#table-bills tbody'); tBill.innerHTML = '';
    comp.bills.forEach(x => tBill.innerHTML += `<tr><td>${x.num}</td><td>${x.details}</td><td>${x.date}</td><td><i class="fa-solid fa-trash delete-btn" onclick="delItem('bills',${x.id})"></i></td></tr>`);
}

// Inner Forms Submits
document.getElementById('form-container').addEventListener('submit', e => {
    e.preventDefault();
    const count = parseFloat(document.getElementById('cont-count').value);
    const profitPer = parseFloat(document.getElementById('cont-profit').value);
    appData.companies.find(c=>c.id===currentCompanyId).containers.push({
        id: Date.now(), count, profitPer, totalProfit: count * profitPer,
        date: document.getElementById('cont-date').value, notes: document.getElementById('cont-notes').value
    });
    saveData(); renderCompanyData(); e.target.reset();
    document.getElementById('cont-profit').value = appData.settings.defaultProfit;
    document.getElementById('cont-date').valueAsDate = new Date();
});

document.getElementById('form-payment').addEventListener('submit', e => {
    e.preventDefault();
    appData.companies.find(c=>c.id===currentCompanyId).payments.push({
        id: Date.now(), amount: parseFloat(document.getElementById('pay-amount').value),
        date: document.getElementById('pay-date').value, notes: document.getElementById('pay-notes').value
    });
    saveData(); renderCompanyData(); e.target.reset(); document.getElementById('pay-date').valueAsDate = new Date();
});

document.getElementById('form-clearance').addEventListener('submit', e => {
    e.preventDefault();
    appData.companies.find(c=>c.id===currentCompanyId).clearance.push({
        id: Date.now(), details: document.getElementById('clr-details').value,
        fees: parseFloat(document.getElementById('clr-fees').value), status: document.getElementById('clr-status').value
    });
    saveData(); renderCompanyData(); e.target.reset();
});

document.getElementById('form-bill').addEventListener('submit', e => {
    e.preventDefault();
    appData.companies.find(c=>c.id===currentCompanyId).bills.push({
        id: Date.now(), num: document.getElementById('bill-num').value,
        details: document.getElementById('bill-details').value, date: document.getElementById('bill-date').value
    });
    saveData(); renderCompanyData(); e.target.reset(); document.getElementById('bill-date').valueAsDate = new Date();
});

window.delItem = function(type, id) {
    const comp = appData.companies.find(c=>c.id===currentCompanyId);
    comp[type] = comp[type].filter(x => x.id !== id);
    saveData(); renderCompanyData();
}

// --- Reports ---
document.getElementById('filter-company').addEventListener('change', renderReports);
document.getElementById('filter-type').addEventListener('change', renderReports);

function renderReports() {
    const compId = document.getElementById('filter-company').value;
    const type = document.getElementById('filter-type').value;
    const head = document.getElementById('reports-head');
    const body = document.getElementById('reports-body');
    const totals = document.getElementById('report-totals');
    
    document.getElementById('print-date').innerText = 'تاريخ الإصدار: ' + new Date().toLocaleDateString('ar-IQ');

    let targetCompanies = compId === 'all' ? appData.companies : appData.companies.filter(c => c.id == compId);
    
    if(type === 'internal') {
        head.innerHTML = '<th>الشركة</th><th>الحاويات</th><th>الأرباح</th><th>التسديدات</th><th>الرسوم</th>';
        body.innerHTML = '';
        let tProf=0, tTax=0, tNet=0;
        targetCompanies.forEach(c => {
            let s = calculateCompanyStats(c);
            tProf += s.profits;
            body.innerHTML += `<tr><td>${c.name}</td><td>${s.containers}</td><td>${s.profits}</td><td>${s.payments}</td><td>${s.fees}</td></tr>`;
        });
        tTax = (tProf * appData.settings.taxPercent) / 100;
        tNet = tProf - tTax;
        totals.innerHTML = `<p>إجمالي الأرباح: <b>${tProf}</b> | الضرائب (${appData.settings.taxPercent}%): <b>${tTax}</b> | الصافي: <b class="text-primary">${tNet}</b></p>`;
    } else {
        head.innerHTML = '<th>الشركة</th><th>عدد الحاويات</th><th>الدفعات النقدية المسددة</th><th>رسوم التخليص</th>';
        body.innerHTML = '';
        targetCompanies.forEach(c => {
            let s = calculateCompanyStats(c);
            body.innerHTML += `<tr><td>${c.name}</td><td>${s.containers}</td><td>${s.payments}</td><td>${s.fees}</td></tr>`;
        });
        totals.innerHTML = '<p>شكراً لتعاملكم مع شركة ضفاف البحر.</p>';
    }
}

// --- Settings ---
document.getElementById('set-tax').value = appData.settings.taxPercent;
document.getElementById('set-profit').value = appData.settings.defaultProfit;

document.getElementById('form-settings').addEventListener('submit', e => {
    e.preventDefault();
    appData.settings.taxPercent = parseFloat(document.getElementById('set-tax').value);
    appData.settings.defaultProfit = parseFloat(document.getElementById('set-profit').value);
    saveData();
    Swal.fire('نجاح', 'تم حفظ الإعدادات', 'success');
});

document.getElementById('btn-clear').addEventListener('click', () => {
    Swal.fire({title: 'مسح النظام بالكامل؟', icon: 'error', showCancelButton:true}).then(r => {
        if(r.isConfirmed) {
            appData = { settings: appData.settings, companies: [], history: [] };
            saveData(); renderCompaniesList();
            Swal.fire('تم', 'تم تصفير النظام', 'success');
        }
    });
});

// Init
updateDashboard();
renderCompaniesList();
