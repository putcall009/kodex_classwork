// app.js — handles price fetching, calculator and portfolio simulator
(function(){
  const API = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd';
  let currentPrice = null;

  async function fetchPrice(){
    try{
      const res = await fetch(API);
      const data = await res.json();
      currentPrice = data && data.bitcoin && data.bitcoin.usd ? Number(data.bitcoin.usd) : null;
      document.querySelectorAll('#price').forEach(el => el.textContent = currentPrice ? `$${currentPrice.toLocaleString()}` : 'N/A');
    }catch(e){
      console.error('price fetch failed', e);
      document.querySelectorAll('#price').forEach(el => el.textContent = 'N/A');
    }
  }

  // Calculator handlers
  function setupCalculator(){
    const usdEl = document.getElementById('usd');
    const btcEl = document.getElementById('btc');
    const btnUsd = document.getElementById('convertUSD');
    const btnBtc = document.getElementById('convertBTC');

    if(btnUsd){
      btnUsd.addEventListener('click', () => {
        const usd = Number(usdEl.value || 0);
        if(!currentPrice){ alert('Price not loaded'); return; }
        const btc = usd / currentPrice;
        btcEl.value = btc.toFixed(8);
      });
    }
    if(btnBtc){
      btnBtc.addEventListener('click', () => {
        const btc = Number(btcEl.value || 0);
        if(!currentPrice){ alert('Price not loaded'); return; }
        const usd = btc * currentPrice;
        usdEl.value = usd.toFixed(2);
      });
    }
  }

  // Portfolio simulator
  const STORAGE_KEY = 'btc_portfolio_sim';

  function loadTx(){
    try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }catch(e){ return []; }
  }
  function saveTx(tx){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tx)); }

  function renderTx(){
    const listEl = document.getElementById('txList');
    const txs = loadTx();
    if(!listEl) return;
    if(txs.length === 0){ listEl.innerHTML = '<em>No transactions</em>'; return; }
    listEl.innerHTML = '<table style="width:100%;border-collapse:collapse">' +
      '<thead><tr><th>Date</th><th>USD</th><th>BTC</th></tr></thead>' +
      '<tbody>' + txs.map(t => `<tr><td>${t.date}</td><td>$${Number(t.usd).toFixed(2)}</td><td>${Number(t.btc).toFixed(8)}</td></tr>`).join('') + '</tbody></table>';
  }

  function updateSummary(){
    const txs = loadTx();
    const totalInvested = txs.reduce((s,t)=> s + (Number(t.usd) || 0), 0);
    const totalBtc = txs.reduce((s,t)=> s + (Number(t.btc) || 0), 0);
    const currentValue = currentPrice ? totalBtc * currentPrice : 0;
    const profitLoss = currentValue - totalInvested;
    const fmt = v => `$${v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
    const fmtBtc = v => v.toFixed(8);
    const elInvested = document.getElementById('totalInvested');
    const elBtc = document.getElementById('totalBtc');
    const elCurrent = document.getElementById('currentValue');
    const elPL = document.getElementById('profitLoss');
    if(elInvested) elInvested.textContent = fmt(totalInvested);
    if(elBtc) elBtc.textContent = fmtBtc(totalBtc);
    if(elCurrent) elCurrent.textContent = fmt(currentValue);
    if(elPL) elPL.textContent = fmt(profitLoss);
  }

  function setupPortfolio(){
    const addBtn = document.getElementById('addTx');
    const clearBtn = document.getElementById('clearTx');
    if(addBtn){
      addBtn.addEventListener('click', ()=>{
        const date = document.getElementById('txDate').value || new Date().toISOString().slice(0,10);
        const usd = Number(document.getElementById('txUsd').value || 0);
        let btc = Number(document.getElementById('txBtc').value || 0);
        if(!btc && usd && currentPrice){ btc = usd / currentPrice; }
        if(!usd && btc && currentPrice){ /* if user provided btc only, compute usd */ }
        if(!usd && btc) { /* compute usd */ }
        const txs = loadTx();
        txs.push({ date, usd: usd || Number((btc * currentPrice).toFixed(2)) || 0, btc: btc || 0 });
        saveTx(txs);
        renderTx();
        updateSummary();
      });
    }
    if(clearBtn){
      clearBtn.addEventListener('click', ()=>{
        if(confirm('Clear all transactions?')){
          localStorage.removeItem(STORAGE_KEY);
          renderTx();
          updateSummary();
        }
      });
    }
  }

  function showToast(message, type='info', duration=4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    const btn = document.createElement('button');
    btn.textContent = '×';
    btn.style.marginLeft = 'auto';
    btn.style.background='transparent';
    btn.style.border='none';
    btn.onclick = () => el.remove();
    el.appendChild(btn);
    container.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // Initialize on pages
  async function init(){
    await fetchPrice();
    setupCalculator();
    setupPortfolio();
    renderTx();
    updateSummary();
    // refresh price every 60s
    setInterval(async ()=>{ await fetchPrice(); updateSummary(); }, 60000);
  }

  // run
  document.addEventListener('DOMContentLoaded', init);
})();
