// 1. 根據檔案定義藥品資料 
const erCarMeds = [
  { id: 1, name: "7% NAHCO3 inj 20ml", qty: "15+15" },
  { id: 2, name: "Calglon inj 10% 10mL", qty: "5+5" },
  { id: 3, name: "50% G/W inj 20mL", qty: "5+5" },
  { id: 4, name: "Midazolam inj 1mg/mL, 5mL", qty: "2+2" },
  { id: 5, name: "Epinephrine inj 1mg/1mL", qty: "10+10" },
  { id: 6, name: "Atropine Inj.1mg", qty: "3+3" },
  { id: 7, name: "Norepinephrine inj 4mg/4mL", qty: "4+4" },
  { id: 8, name: "Hydrocortisone inj 100mg", qty: "2+2" },
  { id: 9, name: "Amiodarone inj 150mg", qty: "3+3" },
  { id: 10, name: "Lidocaine inj 20mg/mL, 5mL", qty: "2+2" },
  { id: 11, name: "Adenosine inj 3mg/mL, 2mL", qty: "5+5" },
  { id: 12, name: "Dopamine inj 40mg/mL, 5mL", qty: "4+4" },
  { id: 13, name: "Inj Furosemide-20", qty: "5+5" },
  { id: 14, name: "Verapamil Inj 2.5mg/mL, 2mL", qty: "2+2" },
  { id: 15, name: "Magnesium sulfate inj 10% 20mL", qty: "1+1" },
  { id: 16, name: "Digoxin inj 0.5mg/2mL", qty: "2+2" }
];

const highAlertMeds = [
  { id: 1, name: "Heparin 1000u/ml", qty: "3" },
  { id: 2, name: "Actrapid HM 100u/ml", qty: "2" },
  { id: 3, name: "20mL FresofoL inj 1%", qty: "2" },
];

const emergencyBoxMeds = [
  { id: 1, name: "Epinephrine inj 1mg/1mL", qty: "5+5" },
  { id: 2, name: "Atropine inj 1mg", qty: "1+1" },
  { id: 3, name: "50% G/W inj 20mL", qty: "1+1" },
  { id: 4, name: "Dormicum inj 5mg/5ml", qty: "1+1" }
];

// 簽名板變數
let sig1, sig2;

// 2. 統一初始化 (window.onload 只寫一次)
// 確保在視窗完全載入後才執行
window.onload = () => {
  // 1. 設定日期 (來源: )
  if(document.getElementById('currentDate')) {
    document.getElementById('currentDate').innerText = new Date().toLocaleDateString();
  }

  // 2. 渲染藥品清單 (來源: )
  renderList('erCarList', erCarMeds, 'ec')
  renderList('highAlertList', highAlertMeds, 'ha');
  renderList('emergencyBoxList', emergencyBoxMeds, 'eb');

  // 3. 初始化簽名板 (修正報錯點)
  const canvas1 = document.getElementById('pharmacist-sig');
  const canvas2 = document.getElementById('manager-sig');

  if (canvas1 && canvas2) {
    sig1 = new SignaturePad(canvas1);
    sig2 = new SignaturePad(canvas2);
  } else {
    console.error("找不到簽名板畫布元件");
  }
};

// 3. 渲染清單函數 (支援自動帶入上次效期)
function renderList(targetId, data, prefix) {
  const tbody = document.getElementById(targetId);
  if(!tbody) return;
  
  // 取得該單位 (ICU1) 上次儲存的資料 
  const lastData = JSON.parse(localStorage.getItem('icu1_last_check') || "{}");

  data.forEach(med => {
    const v1 = lastData[`${prefix}_${med.id}_1`] || ""; // 1車/1箱 效期 
    const v2 = lastData[`${prefix}_${med.id}_2`] || ""; // 2車/2箱 效期 
    
    tbody.innerHTML += `<tr>
      <td>${med.id}</td>
      <td>${med.name}</td>
      <td>${med.qty}</td>
      <td><input type="date" class="data-input" data-key="${prefix}_${med.id}_1" value="${v1}"></td>
      <td><input type="date" class="data-input" data-key="${prefix}_${med.id}_2" value="${v2}"></td>
    </tr>`;
  });
}
// 監聽所有日期輸入框，當數值改變時，自動更新預警表格
document.addEventListener('change', (e) => {
  if (e.target.classList.contains('data-input')) {
    updateExpiryAlert();
  }
});

function updateExpiryAlert() {
  const container = document.getElementById('expiryTablesContainer');
  const allInputs = document.querySelectorAll('.data-input');
  const today = new Date();
  const twoMonthsLater = new Date(new Date().setMonth(today.getMonth() + 2));
  const fourMonthsLater = new Date(new Date().setMonth(today.getMonth() + 4));

  let urgentList = []; // 2個月內
  let warningList = []; // 4個月內

  allInputs.forEach(input => {
    if (!input.value) return;
    
    const expDate = new Date(input.value);
    const drugName = input.closest('tr').cells[1].innerText;
    const location = input.dataset.key.includes('_1') ? "1車/箱" : "2車/箱";
    const type = input.dataset.key.startsWith('ha') ? "急救車" : "小急救箱";
    
    const item = { 
      name: drugName, 
      date: input.value, 
      pos: `${type}${location}` 
    };

    if (expDate <= twoMonthsLater) {
      urgentList.push(item);
    } else if (expDate <= fourMonthsLater) {
      warningList.push(item);
    }
  });

  // 渲染表格內容
  let html = "";
  
  if (urgentList.length > 0) {
    html += `<p class="alert-red">🔴 2個月內過期 (需立即處理)</p>` + generateAlertTable(urgentList);
  }
  
  if (warningList.length > 0) {
    html += `<p class="alert-orange">🟠 4個月內過期 (預警項目)</p>` + generateAlertTable(warningList);
  }

  container.innerHTML = html || '<p style="color: green;">✅ 目前無即期藥品。</p>';
}

function generateAlertTable(items) {
  let tableRows = items.map(item => `
    <tr>
      <td>${item.name}</td>
      <td>${item.date}</td>
      <td>${item.pos}</td>
      <td><input type="number" class="input-qty" placeholder="支數"></td>
    </tr>
  `).join('');

  return `
    <table class="expiry-table">
      <thead>
        <tr><th>藥名</th><th>效期</th><th>所在位置</th><th>近效支數</th></tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  `;
}

// 修改 window.onload，在渲染完清單後先執行一次更新
const originalOnload = window.onload;
window.onload = () => {
  if (originalOnload) originalOnload();
  updateExpiryAlert(); 
};

// 4. 儲存並觸發列印 (PDF)
function saveAndPrint() {
  const inputs = document.querySelectorAll('.data-input');
  const data = {};
  
  inputs.forEach(input => {
    data[input.dataset.key] = input.value;
  });
  
  // 儲存至本地，達成自動帶入需求
  localStorage.setItem('icu1_last_check', JSON.stringify(data));
  
  alert("資料已暫存，準備產生報表...");
  window.print(); // 列印為 PDF
}

// 清除簽名功能
function clearSig(id) {
  if(id === 'pharmacist-sig') sig1.clear();
  else sig2.clear();
}