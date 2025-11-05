const formObjetivo = document.getElementById("form-objetivo");
const listaObjetivos = document.getElementById("lista-objetivos");

formObjetivo.addEventListener("submit", (e) => {
  e.preventDefault();

  const nome = document.getElementById("nomeObjetivo").value;
  const meta = parseFloat(document.getElementById("valorMeta").value);
  const atual = parseFloat(document.getElementById("valorAtual").value);

  if (!nome || !meta || isNaN(meta) || isNaN(atual) || atual > meta) {
    alert("Verifique os valores informados!");
    return;
  }

  criarCardObjetivo(nome, meta, atual);
  formObjetivo.reset();
});

function criarCardObjetivo(nome, meta, atual) {
  const progresso = ((atual / meta) * 100).toFixed(1);

  const card = document.createElement("div");
  card.classList.add("objetivo-card");

  card.innerHTML = `
    <div class="objetivo-header">
      <strong>${nome}</strong>
      <button class="remover-objetivo">✖</button>
    </div>
    <p class="objetivo-info">
      Progresso: R$ <span class="valor-atual">${atual.toLocaleString('pt-BR')}</span> / R$ ${meta.toLocaleString('pt-BR')} (${progresso}%)
    </p>
    <div class="progress">
      <div class="progress-bar" style="width: ${progresso}%"></div>
    </div>
    <div class="atualizar-area">
      <input type="number" placeholder="Novo valor (R$)" class="novo-valor">
      <button class="btn-atualizar">Atualizar</button>
    </div>
  `;

  listaObjetivos.appendChild(card);

  const progressBar = card.querySelector(".progress-bar");
  const valorAtualSpan = card.querySelector(".valor-atual");

  // Remover objetivo
  card.querySelector(".remover-objetivo").addEventListener("click", () => {
    card.remove();
  });

  // Atualizar objetivo
  card.querySelector(".btn-atualizar").addEventListener("click", () => {
    const novoValor = parseFloat(card.querySelector(".novo-valor").value);
    if (isNaN(novoValor) || novoValor < 0 || novoValor > meta) {
      alert("Valor inválido!");
      return;
    }

    const novoProgresso = ((novoValor / meta) * 100).toFixed(1);
    valorAtualSpan.textContent = novoValor.toLocaleString("pt-BR");
    progressBar.style.width = `${novoProgresso}%`;

    card.querySelector(".objetivo-info").innerHTML =
      `Progresso: R$ <span class="valor-atual">${novoValor.toLocaleString('pt-BR')}</span> / R$ ${meta.toLocaleString('pt-BR')} (${novoProgresso}%)`;

    card.querySelector(".novo-valor").value = "";
  });
}
