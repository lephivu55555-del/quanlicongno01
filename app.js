// State Variables
let customers = JSON.parse(localStorage.getItem('customers')) || [];
let products = JSON.parse(localStorage.getItem('products')) || [];
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Choices.js instances
let productChoicesNL;
let customerChoicesCN;
let customerChoicesNL;

// Utility: Format currency in VND
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// Utility: Generate Uniq ID
const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Security / Authentication ---
window.checkLogin = () => {
    const pwd = document.getElementById('login-pwd').value;
    if (pwd === '1111') {
        sessionStorage.setItem('isLogged', 'true');
        const overlay = document.getElementById('login-screen');
        overlay.style.opacity = '0';
        setTimeout(() => overlay.style.display = 'none', 300);
    } else {
        document.getElementById('login-error').style.display = 'block';
        document.getElementById('login-pwd').value = '';
    }
};

// Setup on DOM Load
document.addEventListener('DOMContentLoaded', () => {
    // 1. Check Authentication Lock
    if (sessionStorage.getItem('isLogged') === 'true') {
        const loginScreen = document.getElementById('login-screen');
        if(loginScreen) loginScreen.style.display = 'none';
    } else {
        const pwdInput = document.getElementById('login-pwd');
        if(pwdInput) {
            pwdInput.addEventListener('keypress', (e) => {
                if(e.key === 'Enter') checkLogin();
            });
        }
    }

    // 2. Initialize App
    initTabs();
    initForms();
    initChoices();
    renderAll();
    
    // Default Date for Nhap Lieu
    document.getElementById('nl-date').valueAsDate = new Date();
    
    // Setup formatters
    const formatMoneyInput = (e) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val !== '') {
            e.target.value = new Intl.NumberFormat('vi-VN').format(parseInt(val, 10));
        } else {
            e.target.value = '';
        }
    };
    const monFields = ['kh-opening', 'hh-price', 'nl-paid', 'edit-kh-opening', 'edit-hh-price'];
    monFields.forEach(id => {
        const el = document.getElementById(id);
        if(el) el.addEventListener('input', formatMoneyInput);
    });
});

// --- Tab Navigation ---
function initTabs() {
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class
            navBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(t => t.classList.remove('active'));

            // Add active class
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// --- Initialize Searchable Selects (Choices.js) ---
function initChoices() {
    const defaultOpt = { 
        searchEnabled: true,
        searchPlaceholderValue: 'Tìm kiếm...',
        noResultsText: 'Không tìm thấy kết quả',
        itemSelectText: ''
    };
    
    productChoicesNL = new Choices('#nl-product', defaultOpt);
    customerChoicesCN = new Choices('#cn-customer', defaultOpt);
    customerChoicesNL = new Choices('#nl-customer', defaultOpt);
}

function updateSelects() {
    // Format options for Choices
    const cOptions = customers.map(c => ({ value: c.id, label: c.name }));
    const pOptions = products.map(p => ({ value: p.id, label: p.name }));
    
    if(customerChoicesCN) {
        customerChoicesCN.clearChoices();
        customerChoicesCN.setChoices([{value: '', label: 'Chọn khách hàng...'}].concat(cOptions), 'value', 'label', true);
    }

    if(customerChoicesNL) {
        customerChoicesNL.clearChoices();
        customerChoicesNL.setChoices([{value: '', label: 'Chọn KH...'}].concat(cOptions), 'value', 'label', true);
    }

    if(productChoicesNL) {
        productChoicesNL.clearChoices();
        productChoicesNL.setChoices([{value: '', label: 'Chưa chọn'}].concat(pOptions), 'value', 'label', true);
    }
}


// --- Form Handlers ---
function initForms() {
    // 1. Add Customer
    document.getElementById('form-khachhang').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('kh-name').value.trim();
        const phone = document.getElementById('kh-phone').value.trim();
        const openingDebt = parseFloat(String(document.getElementById('kh-opening').value).replace(/\./g, '')) || 0;
        const address = document.getElementById('kh-address').value.trim();
        const notes = document.getElementById('kh-notes').value.trim();
        
        customers.push({ id: generateId(), name, phone, openingDebt, address, notes });
        saveData();
        renderAll();
        e.target.reset(); // clear fields
        document.getElementById('card-add-customer').style.display = 'none'; // hide after save
        alert('Đã khai báo khách hàng thành công! Bạn có thể chọn ở mục Nhập liệu.');
    });

    // 2. Add Product
    document.getElementById('form-hanghoa').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('hh-name').value.trim();
        const unit = document.getElementById('hh-unit').value.trim();
        const price = parseFloat(String(document.getElementById('hh-price').value).replace(/\./g, '')) || 0;
        
        products.push({ id: generateId(), name, unit, price });
        saveData();
        renderProducts();
        updateSelects();
        e.target.reset();
    });

    // 3. Nhap Lieu - Product Change (Auto Fill)
    document.getElementById('nl-product').addEventListener('change', (e) => {
        const prodId = e.target.value;
        const prod = products.find(p => p.id === prodId);
        if (prod) {
            document.getElementById('nl-unit').value = prod.unit;
            document.getElementById('nl-price').value = new Intl.NumberFormat('vi-VN').format(prod.price);
            calculateTotal();
        } else {
            document.getElementById('nl-unit').value = '';
            document.getElementById('nl-price').value = '';
            document.getElementById('nl-total').value = '';
        }
    });

    // Nhap Lieu - Quantity Change
    document.getElementById('nl-qty').addEventListener('input', calculateTotal);

    // 4. Nhap Lieu Submit
    // 4. Nhap Lieu Submit
    document.getElementById('form-nhaplieu').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const soct = document.getElementById('nl-soct').value.trim();
        const date = document.getElementById('nl-date').value;
        const customerId = document.getElementById('nl-customer').value;
        const productId = document.getElementById('nl-product').value || null;
        const qty = parseFloat(document.getElementById('nl-qty').value) || 0;
        const total = parseFloat(String(document.getElementById('nl-total').value).replace(/\./g, '')) || 0;
        const paid = parseFloat(String(document.getElementById('nl-paid').value).replace(/\./g, '')) || 0;
        const notes = document.getElementById('nl-notes').value.trim();

        if(!customerId) {
            alert('Vui lòng chọn Nhà Cung Cấp!');
            return;
        }

        if(!productId && paid === 0) {
            alert('Vui lòng chọn Hàng hóa, hoặc nhập số Tiền trả nợ (nếu đây là phiếu thu)!');
            return;
        }

        transactions.push({
            id: generateId(),
            soct,
            date,
            customerId,
            productId,
            qty,
            total,
            paid,
            notes
        });

        saveData();
        renderTransactions();
        renderCustomers(); // Update balances
        alert('Đã lưu giao dịch thành công!');
        
        // Reset parts of form
        document.getElementById('nl-soct').value = '';
        document.getElementById('nl-qty').value = '';
        document.getElementById('nl-paid').value = 0;
        document.getElementById('nl-notes').value = '';
        productChoicesNL.setChoiceByValue('');
        document.getElementById('nl-unit').value = '';
        document.getElementById('nl-price').value = '';
        document.getElementById('nl-customer-name').value = '';
        calculateTotal();
        
        // Refresh Chi tiet cong no if it's the selected user
        if(document.getElementById('cn-customer').value === customerId) {
            renderDebtDetails();
        }
    });

    // 5. Chi Tiet Cong No - Customer/Date Change
    const processCNChange = () => {
        const customerId = document.getElementById('cn-customer').value;
        if(customerId) {
            renderDebtDetails();
            document.getElementById('cn-results').style.display = 'block';
        } else {
            document.getElementById('cn-results').style.display = 'none';
        }
    };
    document.getElementById('cn-customer').addEventListener('change', processCNChange);
    document.getElementById('cn-from-date').addEventListener('change', processCNChange);
    document.getElementById('cn-to-date').addEventListener('change', processCNChange);
}

function calculateTotal() {
    const priceStr = String(document.getElementById('nl-price').value).replace(/\./g, '');
    const price = parseFloat(priceStr) || 0;
    const qty = parseFloat(document.getElementById('nl-qty').value) || 0;
    const total = price * qty;
    if(total > 0) {
        document.getElementById('nl-total').value = new Intl.NumberFormat('vi-VN').format(total);
    } else {
        document.getElementById('nl-total').value = '';
    }
}

// --- Rendering Functions ---
function renderAll() {
    renderCustomers();
    renderProducts();
    updateSelects();
    renderTransactions();
    renderSuppliersCRUD();
}

function renderCustomers() {
    const tbody = document.querySelector('#table-khachhang tbody');
    tbody.innerHTML = '';
    
    if(customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align: center">Chưa có dữ liệu</td></tr>';
        return;
    }

    let htmlStr = '';
    
    const fromVal = document.getElementById('kh-filter-from')?.value || '';
    const toVal = document.getElementById('kh-filter-to')?.value || '';

    // Sort alphabetically by name like Excel
    const sortedCustomers = [...customers].sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    let viewIndex = 1;

    sortedCustomers.forEach((c) => {
        let tonDau = parseFloat(c.openingDebt) || 0;
        let muaHang = 0;
        let traNo = 0;
        let prePeriodDebt = 0;

        const cTxns = transactions.filter(t => t.customerId === c.id);
        cTxns.forEach(t => {
            const tDateStr = t.date; // e.g. "YYYY-MM-DD"

            let isBeforePeriod = false;
            let isInsidePeriod = true;

            if (fromVal && tDateStr < fromVal) {
                isBeforePeriod = true;
                isInsidePeriod = false;
            }
            if (toVal && tDateStr > toVal) {
                isInsidePeriod = false;
            }

            if (isBeforePeriod) {
                prePeriodDebt += (parseFloat(t.total) || 0) - (parseFloat(t.paid) || 0);
            }

            if (isInsidePeriod) {
                if(t.total) muaHang += parseFloat(t.total);
                if(t.paid) traNo += parseFloat(t.paid);
            }
        });

        const opening = tonDau + prePeriodDebt;
        const closing = opening + muaHang - traNo;

        // Determine if there is an active date boundary
        const hasDateFilter = (fromVal !== '' || toVal !== '');

        if (hasDateFilter) {
            // When filtering by a specific period, ONLY show customers who had activity (Bought or Paid) in that period.
            if (muaHang === 0 && traNo === 0) {
                return;
            }
        } else {
            // When no filter is applied (Global Overview), hide customers with absolute zero activity or debt of all time.
            if (opening === 0 && muaHang === 0 && traNo === 0 && closing === 0) {
                return;
            }
        }

        htmlStr += `
            <tr>
                <td>${viewIndex++}</td>
                <td><strong>${c.name.toUpperCase()}</strong></td>
                <td>${c.phone || ''}</td>
                <td>${c.address || ''}</td>
                <td>${c.notes === 'Tự động tạo từ Nhập liệu' ? '' : (c.notes || '')}</td>
                <td class="text-blue">${opening !== 0 ? formatCurrency(opening) : '-'}</td>
                <td>${muaHang !== 0 ? formatCurrency(muaHang) : '-'}</td>
                <td class="text-green">${traNo !== 0 ? formatCurrency(traNo) : '-'}</td>
                <td class="text-red"><strong>${closing !== 0 ? formatCurrency(closing) : '-'}</strong></td>
            </tr>
        `;
    });

    if (htmlStr === '') {
        htmlStr = '<tr><td colspan="10" style="text-align: center">Không có phát sinh công nợ trong khoảng thời gian này</td></tr>';
    }

    tbody.innerHTML = htmlStr;
}

function renderSuppliersCRUD() {
    const tbody = document.querySelector('#table-nhacungcap tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    if (customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center">Chưa có dữ liệu</td></tr>';
        return;
    }

    const sortedCustomers = [...customers].sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    let htmlStr = '';
    sortedCustomers.forEach((c, index) => {
        htmlStr += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${c.name.toUpperCase()}</strong></td>
                <td>${c.phone || '-'}</td>
                <td>${c.address || '-'}</td>
                <td>${c.notes || '-'}</td>
                <td class="text-blue">${parseFloat(c.openingDebt) !== 0 ? formatCurrency(parseFloat(c.openingDebt) || 0) : '0 đ'}</td>
                <td style="display: flex; gap: 8px;">
                    <button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.8rem; background-color: var(--blue);" onclick="editCustomer('${c.id}')"><i class='bx bx-edit-alt'></i> Sửa</button>
                    <button class="btn btn-danger-sm" onclick="deleteCustomer('${c.id}')"><i class='bx bx-trash'></i> Xóa</button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = htmlStr;
}

function renderProducts() {
    const tbody = document.querySelector('#table-hanghoa tbody');
    tbody.innerHTML = '';

    if(products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center">Chưa có dữ liệu</td></tr>';
        return;
    }

    products.forEach((p, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.unit}</td>
            <td>${formatCurrency(p.price)}</td>
            <td style="display: flex; gap: 8px;">
                <button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.8rem; background-color: var(--blue);" onclick="editProduct('${p.id}')"><i class='bx bx-edit-alt'></i> Sửa</button>
                <button class="btn btn-danger-sm" onclick="deleteProduct('${p.id}')"><i class='bx bx-trash'></i> Xóa</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderDebtDetails() {
    const customerId = document.getElementById('cn-customer').value;
    if (!customerId) return;
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    let fromDateStr = document.getElementById('cn-from-date').value || '0000-00-00';
    let toDateStr = document.getElementById('cn-to-date').value || '9999-99-99';

    // Filter transactions for this customer
    const txns = transactions.filter(t => t.customerId === customerId);
    
    // Split into past and period
    const pastTxns = [];
    const periodTxns = [];

    txns.forEach(t => {
        const tStr = t.date;
        if (tStr < fromDateStr) {
            pastTxns.push(t);
        } else if (tStr >= fromDateStr && tStr <= toDateStr) {
            periodTxns.push(t);
        }
    });

    let baseOpening = parseFloat(customer.openingDebt) || 0;
    
    // Calculate Tồn Đầu
    let pastBought = 0;
    let pastPaid = 0;
    pastTxns.forEach(t => {
        pastBought += parseFloat(t.total) || 0;
        pastPaid += parseFloat(t.paid) || 0;
    });
    
    // Accumulated debt up to fromDate
    const tonDau = baseOpening + pastBought - pastPaid;

    const tbody = document.querySelector('#table-congno tbody');
    tbody.innerHTML = '';

    let totalBoughtPeriod = 0;
    let totalPaidPeriod = 0;
    let runningRowDebt = tonDau; // Tracks each row's running debt ending balance

    if (periodTxns.length === 0) {
        const emptyTr = document.createElement('tr');
        emptyTr.innerHTML = '<td colspan="10" style="text-align: center; padding: 24px;">Không có giao dịch trong khoảng thời gian này</td>';
        tbody.appendChild(emptyTr);
    } else {
        // Sort oldest first (chronological order)
        periodTxns.sort((a,b) => new Date(a.date) - new Date(b.date));

        periodTxns.forEach(t => {
            const product = products.find(p => p.id === t.productId) || { name: 'Đã xóa', price: 0, unit: '-' };
            
            const rowMua = parseFloat(t.total) || 0;
            const rowTra = parseFloat(t.paid) || 0;
            
            totalBoughtPeriod += rowMua;
            totalPaidPeriod += rowTra;
            runningRowDebt += (rowMua - rowTra); // Tồn cuối sau giao dịch này

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="color: #666; font-size: 0.9em;">#HD-${t.id.substring(0,4).toUpperCase()}</td>
                <td>${t.date ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
                <td><strong>${customer.name}</strong></td>
                <td>${product.name}</td>
                <td>${product.unit || '-'}</td>
                <td>${t.qty || 0}</td>
                <td>${t.qty > 0 ? formatCurrency(t.total/t.qty) : formatCurrency(0)}</td>
                <td class="text-blue">${formatCurrency(rowMua)}</td>
                <td class="text-green">${formatCurrency(rowTra)}</td>
                <td>${t.notes || '-'}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Update Stats UI
    const finalDebt = tonDau + totalBoughtPeriod - totalPaidPeriod;
    document.getElementById('stat-opening-debt').innerText = formatCurrency(tonDau);
    document.getElementById('stat-total-bought').innerText = formatCurrency(totalBoughtPeriod);
    document.getElementById('stat-total-paid').innerText = formatCurrency(totalPaidPeriod);
    document.getElementById('stat-total-debt').innerText = formatCurrency(finalDebt);
}

function renderTransactions() {
    const tbody = document.querySelector('#table-nhaplieu-history tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center">Chưa có giao dịch nhập liệu nào</td></tr>';
        return;
    }
    // Reverse first so that latest added items on the same day appear on top
    const sorted = [...transactions].reverse().sort((a,b) => new Date(b.date) - new Date(a.date));
    const viewTxns = sorted;

    viewTxns.forEach((t, index) => {
        const customer = customers.find(c => c.id === t.customerId) || { name: 'Đã xóa' };
        const product = products.find(p => p.id === t.productId) || { name: '-', unit: '-' };
        
        const pricePerUnit = t.qty > 0 ? (t.total / t.qty) : 0;

        const tr = document.createElement('tr');
        const displaySoct = t.soct ? t.soct : ('#HD-' + t.id.substring(0,4).toUpperCase());

        tr.innerHTML = `
            <td style="color: #666; font-size: 0.9em; font-weight: bold;">${displaySoct}</td>
            <td>${t.date ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
            <td><strong>${customer.name}</strong></td>
            <td>${product.name}</td>
            <td>${product.unit || '-'}</td>
            <td>${t.qty || 0}</td>
            <td>${formatCurrency(pricePerUnit)}</td>
            <td class="text-blue">${formatCurrency(t.total)}</td>
            <td class="text-green">${formatCurrency(t.paid)}</td>
            <td>${t.notes || '-'}</td>
            <td><button class="btn btn-danger-sm" onclick="deleteTransaction('${t.id}')"><i class='bx bx-trash'></i> Xóa</button></td>
        `;
        tbody.appendChild(tr);
    });
}

window.deleteCustomer = (id) => {
    if(confirm('CẢNH BÁO: Xóa Nhà Cung Cấp này sẽ ĐỒNG THỜI XÓA TOÀN BỘ Giao Dịch liên quan! Chắc chắn xóa?')) {
        customers = customers.filter(c => c.id !== id);
        transactions = transactions.filter(t => t.customerId !== id);
        saveData();
        renderAll();
        updateSelects(); // Sync dropdowns
    }
}

window.deleteProduct = (id) => {
    if(confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
        products = products.filter(p => p.id !== id);
        saveData();
        renderProducts();
        updateSelects(); // Sync dropdowns
    }
}

window.deleteTransaction = (id) => {
    if(confirm('Chắc chắn muốn xóa giao dịch này? Nợ cuối kỳ của khách hàng sẽ bị thay đổi theo!')) {
        transactions = transactions.filter(t => t.id !== id);
        saveData();
        renderTransactions();
        renderCustomers();
    }
}

// --- Local Storage Save ---
function saveData() {
    localStorage.setItem('customers', JSON.stringify(customers));
    localStorage.setItem('products', JSON.stringify(products));
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// --- Inline Edit Logic ---
window.editCustomer = (id) => {
    const customer = customers.find(c => c.id === id);
    if (!customer) return;

    document.getElementById('edit-kh-id').value = customer.id;
    document.getElementById('edit-kh-name').value = customer.name;
    document.getElementById('edit-kh-phone').value = customer.phone || '';
    document.getElementById('edit-kh-address').value = customer.address || '';
    document.getElementById('edit-kh-notes').value = customer.notes === 'Tự động tạo từ Nhập liệu' ? '' : (customer.notes || '');
    document.getElementById('edit-kh-opening').value = customer.openingDebt || 0;

    const modal = document.getElementById('edit-customer-modal');
    modal.style.display = 'flex';
};

window.saveCustomerEdit = () => {
    const id = document.getElementById('edit-kh-id').value;
    const name = document.getElementById('edit-kh-name').value.trim();
    if (!name) {
        alert('Tên không được để trống!');
        return;
    }

    const customer = customers.find(c => c.id === id);
    if (customer) {
        customer.name = name;
        customer.phone = document.getElementById('edit-kh-phone').value.trim();
        customer.address = document.getElementById('edit-kh-address').value.trim();
        customer.notes = document.getElementById('edit-kh-notes').value.trim();
        customer.openingDebt = parseFloat(String(document.getElementById('edit-kh-opening').value).replace(/\./g, '')) || 0;

        saveData();
        renderAll();

        document.getElementById('edit-customer-modal').style.display = 'none';
        
        // Also re-render cong no in case we are on that tab and edited opening debt
        const cnSelect = document.getElementById('cn-customer');
        if(cnSelect && cnSelect.value === id) {
            if(typeof renderDebtDetails === 'function') renderDebtDetails();
        }
    }
};

window.editProduct = (id) => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    document.getElementById('edit-hh-id').value = product.id;
    document.getElementById('edit-hh-name').value = product.name;
    document.getElementById('edit-hh-unit').value = product.unit || '';
    document.getElementById('edit-hh-price').value = new Intl.NumberFormat('vi-VN').format(product.price) || 0;

    const modal = document.getElementById('edit-product-modal');
    modal.style.display = 'flex';
};

window.saveProductEdit = () => {
    const id = document.getElementById('edit-hh-id').value;
    const name = document.getElementById('edit-hh-name').value.trim();
    if (!name) {
        alert('Tên không được để trống!');
        return;
    }

    const product = products.find(p => p.id === id);
    if (product) {
        product.name = name;
        product.unit = document.getElementById('edit-hh-unit').value.trim();
        product.price = parseFloat(String(document.getElementById('edit-hh-price').value).replace(/\./g, '')) || 0;

        saveData();
        renderAll();

        document.getElementById('edit-product-modal').style.display = 'none';
    }
};

window.editCustomer = (id) => {
    const cust = customers.find(c => c.id === id);
    if (!cust) return;

    document.getElementById('edit-kh-id').value = cust.id;
    document.getElementById('edit-kh-name').value = cust.name;
    document.getElementById('edit-kh-phone').value = cust.phone || '';
    document.getElementById('edit-kh-opening').value = cust.openingDebt > 0 ? new Intl.NumberFormat('vi-VN').format(cust.openingDebt) : '0';
    document.getElementById('edit-kh-address').value = cust.address || '';
    document.getElementById('edit-kh-notes').value = cust.notes || '';

    document.getElementById('edit-customer-modal').style.display = 'flex';
};

window.saveCustomerEdit = (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-kh-id').value;
    const name = document.getElementById('edit-kh-name').value.trim();
    if(!name) return;

    const cust = customers.find(c => c.id === id);
    if (cust) {
        cust.name = name;
        cust.phone = document.getElementById('edit-kh-phone').value.trim();
        cust.address = document.getElementById('edit-kh-address').value.trim();
        cust.notes = document.getElementById('edit-kh-notes').value.trim();
        cust.openingDebt = parseFloat(String(document.getElementById('edit-kh-opening').value).replace(/\./g, '')) || 0;

        saveData();
        renderAll();
        updateSelects();

        document.getElementById('edit-customer-modal').style.display = 'none';
    }
};

// --- Export & Print Functions ---
window.exportToExcel = (tableId, fileName) => {
    if (!window.XLSX) {
        alert("Chưa tải được thư viện xuất Excel. Vui lòng kiểm tra kết nối mạng!");
        return;
    }
    const table = document.getElementById(tableId);
    if (!table) return;

    // Clone table to modify before export (remove Action columns)
    const cloneTable = table.cloneNode(true);
    
    // Remove the last column (Thao Tác) if it exists, using header text to verify
    const headers = cloneTable.querySelectorAll('th');
    let actionColIndex = -1;
    headers.forEach((th, index) => {
        if(th.innerText.trim().toLowerCase() === 'thao tác') {
            actionColIndex = index;
        }
    });

    if(actionColIndex > -1) {
        // Remove from thead
        const theadTrs = cloneTable.querySelectorAll('thead tr');
        theadTrs.forEach(tr => tr.deleteCell(actionColIndex));
        // Remove from tbody
        const tbodyTrs = cloneTable.querySelectorAll('tbody tr');
        tbodyTrs.forEach(tr => {
            if(tr.cells.length > actionColIndex) tr.deleteCell(actionColIndex);
        });
    }

    const wb = XLSX.utils.table_to_book(cloneTable, {sheet: "Sheet1"});
    const ws = wb.Sheets["Sheet1"];

    // Auto-fit column widths based on content length
    const colWidths = [];
    const tableRows = cloneTable.rows;
    for (let i = 0; i < tableRows.length; i++) {
        const row = tableRows[i];
        for (let j = 0; j < row.cells.length; j++) {
            const cellText = row.cells[j].innerText || "";
            // Character length + padding
            const charLen = cellText.length + 4;
            // Cap at 50 chars max, and at least 10 chars min
            const width = Math.min(Math.max(charLen, 10), 50); 
            
            if (!colWidths[j] || width > colWidths[j].wch) {
                colWidths[j] = { wch: width };
            }
        }
    }
    ws["!cols"] = colWidths;

    XLSX.writeFile(wb, `${fileName}_${new Date().getTime()}.xlsx`);
};

window.printTable = (tableId, title) => {
    // Hide everything else by adding a class to body
    document.body.classList.add('printing-mode');
    
    // Find the closest tab-pane to ensure it's visible, and hide others
    const allPanes = document.querySelectorAll('.tab-pane');
    let originalDisplayStates = [];
    
    allPanes.forEach(pane => {
        originalDisplayStates.push({ el: pane, display: pane.style.display });
        pane.style.display = 'none';
        pane.classList.remove('active');
    });

    const targetTable = document.getElementById(tableId);
    const parentPane = targetTable.closest('.tab-pane');
    if (parentPane) {
        parentPane.style.display = 'block';
        parentPane.classList.add('active');
        parentPane.classList.add('print-focus');
    }

    setTimeout(() => {
        window.print();
        
        // Restore state
        document.body.classList.remove('printing-mode');
        if (parentPane) {
            parentPane.classList.remove('print-focus');
        }
        
        allPanes.forEach((state, i) => {
            state.el.style.display = state.display || ''; // Reset inline style
            // Let the nav button state dictate the active class, or we just rely on CSS
        });
        
        // To be perfectly safe, just re-click the current active nav button
        const activeNav = document.querySelector('.nav-btn.active');
        if(activeNav) activeNav.click();

    }, 500);
};

// --- Theme Toggle ---
document.addEventListener('DOMContentLoaded', () => {
    const themeBtn = document.getElementById('btn-theme-toggle');
    if(!themeBtn) return;
    const themeIcon = themeBtn.querySelector('i');
    const themeText = document.getElementById('theme-icon-text');

    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeIcon.classList.replace('bx-moon', 'bx-sun');
        if(themeText) themeText.innerText = 'Giao diện sáng';
    }

    themeBtn.addEventListener('click', () => {
        let theme = document.documentElement.getAttribute('data-theme');
        if (theme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeIcon.classList.replace('bx-sun', 'bx-moon');
            if(themeText) themeText.innerText = 'Giao diện tối';
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeIcon.classList.replace('bx-moon', 'bx-sun');
            if(themeText) themeText.innerText = 'Giao diện sáng';
        }
    });
});
