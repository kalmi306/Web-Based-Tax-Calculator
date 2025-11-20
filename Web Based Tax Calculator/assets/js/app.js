// Helper utilities
function isPositiveNumber(v) { return typeof v === 'number' && !isNaN(v) && v > 0 }
function formatRs(x) { return 'Rs. ' + Number(x).toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 }) }

// --- Tabs UI ---
document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        if (target) showSection(target);
        if (btn.id === 'clearAllBtn') resetAll();
    });
});
function showSection(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.target === id));
}

// --- Reset All ---
function resetAll() {
    document.querySelectorAll('form').forEach(f => f.reset());
    document.querySelectorAll('.error').forEach(e => e.textContent = '');
    document.querySelectorAll('.result').forEach(r => { r.style.display = 'none'; r.innerHTML = ''; });
}

// --- WITHHOLDING ---
function calculateWithholding() {
    const type = document.getElementById('withholdType').value;
    const amount = parseFloat(document.getElementById('withholdAmount').value);
    const errorEl = document.getElementById('withholdError');
    const resEl = document.getElementById('withholdResult');
    errorEl.textContent = ''; resEl.style.display = 'none'; resEl.innerHTML = '';

    if (!isPositiveNumber(amount)) { errorEl.textContent = 'Enter a valid amount greater than 0'; return; }

    let tax = 0, rate = 0, note = '';
    if (type === 'rent') {
        if (amount > 100000) { rate = 10; tax = amount * 0.10; } else { rate = 0; tax = 0; note = 'Rent tax applies only for amounts above Rs. 100,000'; }
    } else if (type === 'bank') {
        rate = 5; tax = amount * 0.05;
    } else if (type === 'dividend') {
        if (amount > 100000) { rate = 14; tax = amount * 0.14; } else { rate = 0; tax = 0; note = 'Dividend tax applies only for amounts above Rs. 100,000'; }
    }

    resEl.style.display = 'block';
    resEl.innerHTML = `<strong>Type:</strong> ${type.charAt(0).toUpperCase() + type.slice(1)}<br>
    <strong>Amount:</strong> ${formatRs(amount)}<br>
    <strong>Applied Rate:</strong> ${rate}% ${note ? `<div class="small muted">${note}</div>` : ''}<br>
    <strong>Tax Amount:</strong> ${formatRs(tax)}`;
}
function clearWithholding() { document.getElementById('withholdingForm').reset(); document.getElementById('withholdError').textContent = ''; document.getElementById('withholdResult').style.display = 'none' }

// --- PAYABLE (MONTHLY) ---
const monthlyBrackets = [
    { limit: 100000, rate: 0 },
    { limit: 141667, rate: 6 },
    { limit: 183333, rate: 12 },
    { limit: 225000, rate: 18 },
    { limit: 266667, rate: 24 },
    { limit: 308333, rate: 30 },
    { limit: Infinity, rate: 36 }
];

function calculatePayable() {
    const salary = parseFloat(document.getElementById('monthlySalary').value);
    const err = document.getElementById('payableError');
    const res = document.getElementById('payableResult');
    err.textContent = ''; res.style.display = 'none'; res.innerHTML = '';

    if (!isPositiveNumber(salary)) { err.textContent = 'Enter a valid monthly salary (> 0)'; return; }

    let tax = 0; let prev = 0; const applied = [];
    for (const b of monthlyBrackets) {
        const upper = b.limit; const r = b.rate / 100;
        if (salary > upper) {
            const taxable = upper - prev;
            const partTax = taxable * r;
            if (r > 0) applied.push({ from: prev + 1, to: upper, rate: b.rate, taxable, partTax });
            tax += partTax; prev = upper;
        } else {
            const taxable = Math.max(0, salary - prev);
            const partTax = taxable * r;
            if (r > 0 && taxable > 0) applied.push({ from: prev + 1, to: salary, rate: b.rate, taxable, partTax });
            tax += partTax; break;
        }
    }
    const net = salary - tax;

    let html = `<strong>Monthly Salary:</strong> ${formatRs(salary)}<br>
    <strong>Total Tax:</strong> ${formatRs(tax)}<br>
    <strong>Net Salary:</strong> ${formatRs(net)}<br><br>
    <strong>Applied brackets</strong>
    <table><thead><tr><th>Range (Rs.)</th><th>Rate</th><th>Taxable</th><th style="text-align:right">Tax</th></tr></thead><tbody>`;

    if (applied.length === 0) html += `<tr><td colspan="4" style="color:var(--muted)">No taxable bracket applied (0% for this salary)</td></tr>`;
    else applied.forEach(a => {
        html += `<tr><td>${formatRs(a.from)} - ${formatRs(a.to)}</td><td>${a.rate}%</td><td>${formatRs(a.taxable)}</td><td style="text-align:right">${formatRs(a.partTax)}</td></tr>`;
    });

    html += `</tbody></table>`;
    res.innerHTML = html; res.style.display = 'block';
}
function clearPayable() { document.getElementById('payableForm').reset(); document.getElementById('payableError').textContent = ''; document.getElementById('payableResult').style.display = 'none' }

// --- INCOME (ANNUAL) ---
const annualBrackets = [
    { limit: 1200000, rate: 0 },
    { limit: 1700000, rate: 6 },
    { limit: 2200000, rate: 12 },
    { limit: 2700000, rate: 18 },
    { limit: 3200000, rate: 24 },
    { limit: 3700000, rate: 30 },
    { limit: Infinity, rate: 36 }
];

function calculateIncome() {
    const income = parseFloat(document.getElementById('annualIncome').value);
    const err = document.getElementById('incomeError'); const res = document.getElementById('incomeResult');
    err.textContent = ''; res.style.display = 'none'; res.innerHTML = '';

    if (!isPositiveNumber(income)) { err.textContent = 'Enter a valid annual income (> 0)'; return; }

    let tax = 0; let prev = 0; const parts = [];
    for (const b of annualBrackets) {
        const upper = b.limit; const r = b.rate / 100;
        if (income > upper) {
            const taxable = upper - prev; const partTax = taxable * r;
            if (r > 0) parts.push({ from: prev + 1, to: upper, rate: b.rate, taxable, partTax });
            tax += partTax; prev = upper;
        } else {
            const taxable = Math.max(0, income - prev); const partTax = taxable * r;
            if (r > 0 && taxable > 0) parts.push({ from: prev + 1, to: income, rate: b.rate, taxable, partTax });
            tax += partTax; break;
        }
    }
    const net = income - tax;

    let html = `<strong>Annual Income:</strong> ${formatRs(income)}<br>
    <strong>Total Tax:</strong> ${formatRs(tax)}<br>
    <strong>Net Income:</strong> ${formatRs(net)}<br><br>
    <strong>Breakdown</strong>
    <table><thead><tr><th>Range (Rs.)</th><th>Rate</th><th>Taxable</th><th style="text-align:right">Tax</th></tr></thead><tbody>`;

    if (parts.length === 0) html += `<tr><td colspan="4" style="color:var(--muted)">No taxable bracket applied</td></tr>`;
    else parts.forEach(p => {
        html += `<tr><td>${formatRs(p.from)} - ${formatRs(p.to)}</td><td>${p.rate}%</td><td>${formatRs(p.taxable)}</td><td style="text-align:right">${formatRs(p.partTax)}</td></tr>`;
    });

    html += `</tbody></table>`;
    res.innerHTML = html; res.style.display = 'block';
}
function clearIncome() { document.getElementById('incomeForm').reset(); document.getElementById('incomeError').textContent = ''; document.getElementById('incomeResult').style.display = 'none' }

// --- SSCL ---
function calculateSSCL() {
    const value = parseFloat(document.getElementById('ssclValue').value);
    const err = document.getElementById('ssclError'); const res = document.getElementById('ssclResult');
    err.textContent = ''; res.style.display = 'none'; res.innerHTML = '';

    if (!isPositiveNumber(value)) { err.textContent = 'Enter a valid value (> 0)'; return; }

    const saleTax = value * 0.025;
    const afterSaleTax = value + saleTax;
    const vat = afterSaleTax * 0.15;
    const sscl = saleTax + vat;

    res.innerHTML = `<strong>Sale Tax (2.5%):</strong> ${formatRs(saleTax)}<br>
    <strong>After-sale amount:</strong> ${formatRs(afterSaleTax)}<br>
    <strong>VAT (15% on after-sale):</strong> ${formatRs(vat)}<br>
    <strong>Final SSCL:</strong> ${formatRs(sscl)}`;
    res.style.display = 'block';
}
function clearSSCL() { document.getElementById('ssclForm').reset(); document.getElementById('ssclError').textContent = ''; document.getElementById('ssclResult').style.display = 'none' }

// --- LEASING (EMI & reverse) ---
function calculateEMI(amount, annualRate, years) {
    const i = annualRate / 100 / 12;
    const n = years * 12;
    if (i === 0) return amount / n;
    return (amount * i) / (1 - Math.pow(1 + i, -n));
}

function calculateLeasing() {
    const amount = parseFloat(document.getElementById('loanAmount').value);
    const annualRate = parseFloat(document.getElementById('annualInterest').value);
    const years = parseInt(document.getElementById('years').value, 10);
    const err = document.getElementById('leasingError'); const res = document.getElementById('leasingResult');
    err.textContent = ''; res.style.display = 'none'; res.innerHTML = '';

    if (!isPositiveNumber(amount) || !isPositiveNumber(annualRate) || !Number.isInteger(years) || years < 1 || years > 5) {
        err.textContent = 'Enter valid numeric inputs. Interest > 0, years must be an integer ≤ 5';
        return;
    }

    let html = `<strong>Loan Amount:</strong> ${formatRs(amount)}<br><strong>Annual Interest:</strong> ${annualRate}%<br><br>
    <strong>Plan Comparison</strong>
    <table><thead><tr><th>Years</th><th>EMI (Monthly)</th><th>Total Paid</th></tr></thead><tbody>`;
    [3, 4, 5].forEach(y => {
        const emi = calculateEMI(amount, annualRate, y);
        html += `<tr><td>${y}</td><td>${formatRs(emi)}</td><td>${formatRs(emi * y * 12)}</td></tr>`;
    });
    html += `</tbody></table>`;
    res.innerHTML = html; res.style.display = 'block';
}

function calculateReverse() {
    const monthly = parseFloat(document.getElementById('monthlyPayment').value);
    const annualRate = parseFloat(document.getElementById('revAnnualInterest').value);
    const years = parseInt(document.getElementById('revYears').value, 10);
    const err = document.getElementById('reverseError'); const res = document.getElementById('reverseResult');
    err.textContent = ''; res.style.display = 'none'; res.innerHTML = '';

    if (!isPositiveNumber(monthly) || !isPositiveNumber(annualRate) || !Number.isInteger(years) || years < 1 || years > 5) {
        err.textContent = 'Enter valid numeric inputs. Interest > 0, years must be an integer ≤ 5';
        return;
    }

    const i = annualRate / 100 / 12; const n = years * 12;
    let principal;
    if (i === 0) principal = monthly * n;
    else principal = monthly * (1 - Math.pow(1 + i, -n)) / i;

    res.innerHTML = `<strong>Monthly Payment:</strong> ${formatRs(monthly)}<br>
    <strong>Years:</strong> ${years}<br>
    <strong>Estimated Max Loan (principal):</strong> ${formatRs(principal)}`;
    res.style.display = 'block';
}
function clearLeasing() {
    document.getElementById('leasingForm').reset();
    document.getElementById('leasingError').textContent = '';
    document.getElementById('leasingResult').style.display = 'none';
    document.getElementById('reverseResult').style.display = 'none';
    document.getElementById('reverseError').textContent = '';
}

// Attach initial default view
showSection('withholding');
