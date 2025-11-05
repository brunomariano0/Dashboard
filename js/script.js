/// Seletores e variáveis
const menuLinks = document.querySelectorAll('.sidebar a');
const sections = document.querySelectorAll('.panel');
const form = document.getElementById('form-transacao');
const lista = document.getElementById('lista-transacoes');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroTipo = document.getElementById('filtro-tipo');
const filtroData = document.getElementById('filtro-data');
const searchInput = document.getElementById('search');

const totalReceitasEl = document.getElementById('total-receitas');
const totalDespesasEl = document.getElementById('total-despesas');
const saldoGeralEl = document.getElementById('saldo-geral');
const metaInput = document.getElementById('meta-mensal');
const metaStatus = document.getElementById('meta-status');

const exportCsvBtn = document.getElementById('export-csv');
const exportPdfBtn = document.getElementById('export-pdf');
const toggleThemeBtn = document.getElementById('toggle-theme');

let transacoes = JSON.parse(localStorage.getItem('transacoes')) || [];
let metaMensal = parseFloat(localStorage.getItem('metaMensal')) || 0;

// Campo valor formatado em tempo real
const campoValor = document.getElementById('valor');
campoValor.addEventListener('input', () => {
  let valor = campoValor.value.replace(/\D/g, ''); // remove tudo que não é número
  if (valor === '') return campoValor.value = '';
  valor = (parseInt(valor) / 100).toFixed(2) + ''; // duas casas decimais
  valor = valor.replace('.', ','); // vírgula pros centavos
  valor = valor.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // pontos de milhar
  campoValor.value = valor;
});

// Charts
let chartPie, chartBar, chartLine;

// Roteamento simples
menuLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    menuLinks.forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    sections.forEach(s => s.classList.add('hidden'));
    const id = link.id.replace('menu-', '');
    document.getElementById(id).classList.remove('hidden');
    renderizar();
  });
});

// UTIL: salvar localstorage
function salvar() {
  localStorage.setItem('transacoes', JSON.stringify(transacoes));
  localStorage.setItem('metaMensal', metaMensal || 0);
}

// UTIL: form reset
document.getElementById('btn-clear').addEventListener('click', () => {
  form.reset();
});

// ADICIONAR / EDITAR
form.addEventListener('submit', e => {
  e.preventDefault();
  const descricao = document.getElementById('descricao').value.trim();

  // pega o valor formatado e converte pra número
  let valorInput = document.getElementById('valor').value.trim();
  valorInput = valorInput.replace(/\./g, '').replace(',', '.');
  const valor = parseFloat(valorInput);

  const tipo = document.getElementById('tipo').value;
  const data = document.getElementById('data').value || new Date().toISOString().slice(0, 10);
  const categoria = document.getElementById('categoria').value;

  if (!descricao || isNaN(valor)) return alert('Preencha descrição e valor corretamente.');

  const editingIndex = parseInt(form.dataset.editing);
  const trans = { descricao, valor: Math.abs(valor), tipo, data, categoria };

  if (!isNaN(editingIndex) && editingIndex >= 0 && editingIndex < transacoes.length) {
    transacoes[editingIndex] = trans;
    delete form.dataset.editing;
  } else {
    transacoes.push(trans);
  }

  salvar();
  form.reset();
  renderizar();
});

// REMOVER
window.remover = function (i) {
  if (!confirm('Remover esta transação?')) return;
  transacoes.splice(i, 1);
  salvar();
  renderizar();
};

// EDITAR (abre modal)
window.editar = function (i) {
  const t = transacoes[i];
  if (t) {
    const modal = document.getElementById('modal-editar');
    const formEditar = document.getElementById('form-editar');
    
    // Preenche o formulário do modal
    document.getElementById('edit-descricao').value = t.descricao;
    document.getElementById('edit-valor').value = t.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    document.getElementById('edit-tipo').value = t.tipo;
    document.getElementById('edit-data').value = t.data;
    document.getElementById('edit-categoria').value = t.categoria;
    
    // Guarda o índice da transação sendo editada
    formEditar.dataset.editing = i;
    
    // Abre o modal
    modal.classList.add('active');
    
    // Configura eventos do modal
    const closeButtons = modal.querySelectorAll('.close-modal');
    closeButtons.forEach(btn => {
      btn.onclick = () => modal.classList.remove('active');
    });
    
    // Fecha o modal clicando fora
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.remove('active');
    };
  }
};

// FILTROS / PESQUISA
[filtroCategoria, filtroTipo, filtroData, searchInput].forEach(el => {
  el && el.addEventListener('input', renderizar);
});

// META
metaInput && metaInput.addEventListener('change', e => {
  const valor = parseFloat(e.target.value) || 0;
  if (valor >= 0) {
    metaMensal = valor;
    salvar();
    atualizarResumo();
  } else {
    e.target.value = metaMensal || '';
    alert('Por favor, insira um valor válido maior ou igual a zero.');
  }
});

// EXPORT CSV
exportCsvBtn.addEventListener('click', () => {
  const headers = ['Descrição', 'Valor', 'Tipo', 'Categoria', 'Data'];
  const rows = transacoes.map(t => [t.descricao, t.valor.toFixed(2), t.tipo, t.categoria, t.data]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${('' + v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transacoes_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// EXPORT PDF
exportPdfBtn.addEventListener('click', () => window.print());

// THEME TOGGLE
toggleThemeBtn.addEventListener('click', () => {
  document.body.classList.toggle('theme-light');
  document.body.classList.toggle('theme-dark');
});

// RENDERIZAÇÃO GERAL
function renderizar() {
  const cat = filtroCategoria.value;
  const tp = filtroTipo.value;
  const month = filtroData.value;
  const q = searchInput.value.trim().toLowerCase();

  lista.innerHTML = '';
  transacoes
    .map((t, i) => ({ ...t, idx: i }))
    .filter(t => {
      if (cat && t.categoria !== cat) return false;
      if (tp && t.tipo !== tp) return false;
      if (month) {
        const mm = t.data.slice(0, 7);
        if (mm !== month) return false;
      }
      if (q) {
        return (t.descricao + ' ' + t.categoria + ' ' + t.tipo).toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .forEach(t => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${t.descricao}</td>
        <td>R$ ${t.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
        <td><span class="badge ${t.tipo}">${t.tipo}</span></td>
        <td>${t.categoria}</td>
        <td>${t.data}</td>
        <td>
          <button class="btn ghost" onclick="editar(${t.idx})">Editar</button>
          <button class="btn" onclick="remover(${t.idx})">Remover</button>
        </td>
      `;
      lista.appendChild(tr);
    });

  atualizarResumo();
  atualizarGraficos();
}

// Atualiza valores dos cards
function atualizarResumo() {
  const receitas = transacoes.filter(t => t.tipo === 'receita').reduce((s, t) => s + t.valor, 0);
  const despesas = transacoes.filter(t => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0);
  totalReceitasEl.textContent = `R$ ${receitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  totalDespesasEl.textContent = `R$ ${despesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  saldoGeralEl.textContent = `R$ ${(receitas - despesas).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  if (metaMensal > 0) {
    const month = new Date().toISOString().slice(0, 7);
    const despesasMes = transacoes.filter(t => t.tipo === 'despesa' && t.data.slice(0, 7) === month).reduce((s, t) => s + t.valor, 0);
    const pct = (despesasMes / metaMensal) * 100;
    metaStatus.textContent = `${despesasMes.toFixed(2)} / ${metaMensal.toFixed(2)} (${pct.toFixed(0)}%)`;
    metaStatus.style.color = pct >= 100 ? 'var(--danger)' : pct >= 80 ? 'orange' : 'var(--success)';
  } else {
    metaStatus.textContent = 'Meta não definida';
    metaStatus.style.color = '';
  }
}

// Atualiza charts
function atualizarGraficos() {
  const despesas = transacoes.filter(t => t.tipo === 'despesa');
  const catMap = {};
  const receitasMap = {};

  despesas.forEach(d => catMap[d.categoria] = (catMap[d.categoria] || 0) + d.valor);
  transacoes.filter(t => t.tipo === 'receita').forEach(r => receitasMap[r.categoria] = (receitasMap[r.categoria] || 0) + r.valor);

  const categories = Array.from(new Set([...Object.keys(catMap), ...Object.keys(receitasMap)]));

  if (chartPie) chartPie.destroy();
  if (chartBar) chartBar.destroy();
  if (chartLine) chartLine.destroy();

  const pieCtx = document.getElementById('chart-pie').getContext('2d');
  chartPie = new Chart(pieCtx, {
    type: 'pie',
    data: { labels: Object.keys(catMap), datasets: [{ data: Object.values(catMap) }] },
    options: { plugins: { legend: { position: 'bottom' } } }
  });

  const barCtx = document.getElementById('chart-bar').getContext('2d');
  chartBar = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: categories,
      datasets: [
        { label: 'Despesas', data: categories.map(c => catMap[c] || 0) },
        { label: 'Receitas', data: categories.map(c => receitasMap[c] || 0) }
      ]
    },
    options: { scales: { y: { beginAtZero: true } }, plugins: { legend: { position: 'bottom' } } }
  });

  const monthMap = {};
  transacoes.forEach(t => {
    const key = t.data.slice(0, 7);
    monthMap[key] = monthMap[key] || 0;
    monthMap[key] += t.tipo === 'receita' ? t.valor : -t.valor;
  });

  const months = Object.keys(monthMap).sort();
  let acc = 0;
  const saldoArr = months.map(m => { acc += monthMap[m]; return acc; });

  const lineCtx = document.getElementById('chart-line').getContext('2d');
  chartLine = new Chart(lineCtx, {
    type: 'line',
    data: { labels: months, datasets: [{ label: 'Saldo acumulado', data: saldoArr, fill: false, tension: 0.3 }] },
    options: { plugins: { legend: { position: 'bottom' } } }
  });
}



// Formulário de edição no modal
const formEditar = document.getElementById('form-editar');
formEditar.addEventListener('submit', e => {
  e.preventDefault();
  const editingIndex = parseInt(formEditar.dataset.editing);
  
  if (isNaN(editingIndex) || editingIndex < 0 || editingIndex >= transacoes.length) {
    return alert('Erro ao editar transação');
  }

  // Pega os valores do formulário
  const descricao = document.getElementById('edit-descricao').value.trim();
  let valorInput = document.getElementById('edit-valor').value.trim();
  valorInput = valorInput.replace(/\./g, '').replace(',', '.');
  const valor = parseFloat(valorInput);
  const tipo = document.getElementById('edit-tipo').value;
  const data = document.getElementById('edit-data').value;
  const categoria = document.getElementById('edit-categoria').value;

  if (!descricao || isNaN(valor)) {
    return alert('Preencha descrição e valor corretamente.');
  }

  // Atualiza a transação
  transacoes[editingIndex] = {
    descricao,
    valor: Math.abs(valor),
    tipo,
    data,
    categoria
  };

  // Salva e atualiza a interface
  salvar();
  renderizar();

  // Fecha o modal e limpa o formulário
  const modal = document.getElementById('modal-editar');
  modal.classList.remove('active');
  formEditar.reset();
  delete formEditar.dataset.editing; // Limpa o índice de edição
});

// Formatação do campo valor no modal
const editValorInput = document.getElementById('edit-valor');
editValorInput.addEventListener('input', () => {
  let valor = editValorInput.value.replace(/\D/g, '');
  if (valor === '') return editValorInput.value = '';
  valor = (parseInt(valor) / 100).toFixed(2) + '';
  valor = valor.replace('.', ',');
  valor = valor.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  editValorInput.value = valor;
});

// Inicialização
renderizar();
if (metaInput) metaInput.value = metaMensal || '';
