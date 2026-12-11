const agents = [
  { id:"mayor", name:"Starosta", role:"Kontroluje cíle a schvaluje výstupy", color:"#7c9cff", enabled:true, mayor:true },
  { id:"treasury", name:"Pokladník", role:"Řídí rozpočet a účtuje náklady", color:"#facc15", enabled:true },
  { id:"strategist", name:"Strateg", role:"Volí legální příležitosti k příjmu", color:"#a78bfa", enabled:true },
  { id:"sales", name:"Obchodník", role:"Připravuje nabídky a prodává služby", color:"#fb7185", enabled:true },
  { id:"researcher", name:"Výzkumník", role:"Prověřuje trh a konkurenci", color:"#38bdf8", enabled:true },
  { id:"analyst", name:"Analytik", role:"Počítá marži, náklady a rizika", color:"#22d3ee", enabled:true },
  { id:"content", name:"Tvůrce obsahu", role:"Tvorba textů a marketingu", color:"#f472b6", enabled:true },
  { id:"developer", name:"Vývojář", role:"Buduje digitální služby a software", color:"#34d399", enabled:true },
  { id:"quality", name:"Kontrolor kvality", role:"Ověří hotové výstupy", color:"#fb923c", enabled:true },
  { id:"security", name:"Bezpečnostní agent", role:"Hlídá rizika a souhlasy", color:"#818cf8", enabled:true },
  { id:"automation", name:"Automatizátor", role:"Navrhuje opakovatelné úlohy PC", color:"#2dd4bf", enabled:true },
];

let selectedFolder = null;
let cycleTimer = null;
let latestApproval = null;
const ollamaUrl = "http://127.0.0.1:11434/api/chat";
const model = "llama3.2";

function renderAgents() {
  document.getElementById("agents").innerHTML = agents.map((agent, index) =>
    `<div class="agent ${agent.enabled ? "active" : "off"}" data-index="${index}">
      <div class="dot" style="background:${agent.color}">${agent.name[0]}</div>
      <div><div class="agent-name">${agent.name}</div><div class="agent-role">${agent.role}</div></div>
    </div>`
  ).join("");
  document.getElementById("activeCount").textContent = `${agents.filter(a=>a.enabled).length} aktivních agentů`;
}

function addActivity(name, color) {
  const activity = document.getElementById("activity");
  if (activity.textContent.includes("Zatím")) activity.innerHTML = "";
  const row = document.createElement("div");
  row.className = "activity-row";
  row.innerHTML = `<span class="activity-dot" style="background:${color}"></span><span>${name} dokončil úkol</span>`;
  activity.prepend(row);
}

async function checkOllama() {
  try {
    const response = await fetch("http://127.0.0.1:11434/api/tags");
    if (!response.ok) throw new Error();
    document.getElementById("status").textContent = "Ollama připojena";
  } catch {
    document.getElementById("status").textContent = "Ollama není spuštěna";
  }
}

async function askAgent(agent, task) {
  const response = await fetch(ollamaUrl, {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body:JSON.stringify({
      model,
      stream:false,
      messages:[
        { role:"system", content:`Jsi agent ${agent.name}. Tvá role: ${agent.role}. Odpovídej česky konkrétně a stručně. Pracuješ jako součást města agentů, jehož hlavní cíl je legální a měřitelný příjem z digitálních služeb. Nikdy nepodepisuj smlouvy, neprováděj platby, nenakupuj, nezveřejňuj informace ani nepouštěj trvalé akce bez lidského schválení. Uveď konkrétní úkoly pro další agenty.` },
        { role:"user", content:task }
      ],
    }),
  });
  if (!response.ok) throw new Error(`Ollama chyba: ${response.status}`);
  const data = await response.json();
  return data.message?.content?.trim() || "Agent nevrátil odpověď.";
}

async function sendTask(event) {
  event.preventDefault?.();
  const goal = document.getElementById("goal").value.trim();
  const taskInput = document.getElementById("task").value.trim();
  const task = taskInput || goal;
  if (!task) return;
  const active = agents.filter(agent => agent.enabled);
  if (!active.length) {
    alert("Musí být aktivní alespoň jeden agent.");
    return;
  }

  const messages = document.getElementById("messages");
  messages.innerHTML = `<div class="message-list" id="results"></div>`;
  document.getElementById("send").disabled = true;

  const ordered = [
    ...active.filter(agent => agent.mayor),
    ...active.filter(agent => !agent.mayor && agent.id !== "security" && agent.id !== "quality"),
    ...active.filter(agent => agent.id === "security"),
    ...active.filter(agent => agent.id === "quality"),
  ];

  for (const agent of ordered) {
    const article = document.createElement("article");
    article.innerHTML = `<div class="head"><div class="avatar" style="background:${agent.color}">${agent.name[0]}</div><div><strong>${agent.name}</strong><div class="muted">${agent.role}</div></div></div><div class="content">Přemýšlí…</div>`;
    document.getElementById("results").appendChild(article);

    try {
      const answer = await askAgent(agent, task);
      article.querySelector(".content").textContent = answer;
      addActivity(agent.name, agent.color);
    } catch (error) {
      article.querySelector(".content").textContent = `${error.message}\n\nNainstaluj Ollama a model: ollama run llama3.2`;
    }
  }
  document.getElementById("send").disabled = false;
  await window.agentDesktop.saveState({
    goal,
    lastTask: task,
    lastRun: new Date().toISOString(),
  });
  latestApproval = `Hlavní cíl: ${goal}\n\nPoslední úkol: ${task}\n\nČas: ${new Date().toLocaleString("cs-CZ")}`;
  showApproval(latestApproval);
}

function showApproval(summary) {
  const panel = document.getElementById("approval");
  panel.hidden = false;
  panel.innerHTML = `
    <strong>Starosta čeká na schválení člověkem</strong>
    <div class="muted" style="margin-top:6px">Nedohodne platbu ani obchod. Schválením uloží plán do zvolené složky.</div>
    <button type="button" id="approvePlan">Schválit a uložit plán</button>
    <button type="button" id="rejectPlan">Odmítnout</button>
  `;
  document.getElementById("approvePlan").onclick = async () => {
    try {
      if (!selectedFolder) selectedFolder = await window.agentDesktop.selectFolder();
      if (!selectedFolder) return;
      const file = selectedFolder.replace(/[\/\\]+$/, "") + "/agent-city-plan.md";
      await window.agentDesktop.runAction({ type:"write_file", path:file, content:`# Agent City plán\n\n${summary}\n\n## Výstupy\n\nKaždý výstup agentů je uveden v pracovním prostoru programu.\n\n## Bezpečnostní hranice\n\nŽádné platby, nákupy, smlouvy ani bankovní operace neproběhnou bez člověka.\n` });
      panel.hidden = true;
      alert(`Plán uložen: ${file}`);
    } catch (error) {
      alert(error.message);
    }
  };
  document.getElementById("rejectPlan").onclick = () => {
    panel.hidden = true;
  };
}

document.getElementById("composer").addEventListener("submit", sendTask);
document.getElementById("task").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.getElementById("composer").requestSubmit();
  }
});
document.getElementById("agents").addEventListener("click", (event) => {
  const item = event.target.closest("[data-index]");
  if (!item) return;
  const agent = agents[Number(item.dataset.index)];
  agent.enabled = !agent.enabled;
  renderAgents();
  window.agentDesktop.saveState({
    goal: document.getElementById("goal").value,
    lastTask: document.getElementById("task").value,
  });
});

document.getElementById("goal").addEventListener("change", () => {
  window.agentDesktop.saveState({
    goal: document.getElementById("goal").value,
    lastTask: document.getElementById("task").value,
  });
});

document.getElementById("pickFolder").addEventListener("click", async () => {
  selectedFolder = await window.agentDesktop.selectFolder();
  if (selectedFolder) alert(`Vybraná složka:\n${selectedFolder}`);
});
document.getElementById("openDocs").addEventListener("click", async () => {
  await window.agentDesktop.runAction({ type:"open_url", url:"https://ollama.com/library/llama3.2" });
});
document.getElementById("listFolder").addEventListener("click", async () => {
  if (!selectedFolder) {
    selectedFolder = await window.agentDesktop.selectFolder();
  }
  if (!selectedFolder) return;
  try {
    const result = await window.agentDesktop.runAction({ type:"list_folder", path:selectedFolder });
    document.getElementById("activity").innerHTML = `<div class="content" style="white-space:pre-wrap">${result}</div>`;
  } catch (error) {
    alert(error.message);
  }
});

document.getElementById("startCycle").addEventListener("click", () => {
  if (cycleTimer) clearInterval(cycleTimer);
  document.getElementById("status").textContent = "Město pracuje";
  document.getElementById("composer").requestSubmit();
  cycleTimer = setInterval(() => {
    document.getElementById("composer").requestSubmit();
  }, 90_000);
});

document.getElementById("stopCycle").addEventListener("click", () => {
  if (cycleTimer) clearInterval(cycleTimer);
  cycleTimer = null;
  document.getElementById("status").textContent = "Cyklus zastaven";
});

window.agentDesktop.loadState().then((state) => {
  if (!state) return;
  if (state.goal) document.getElementById("goal").value = state.goal;
  if (state.lastTask) document.getElementById("task").value = state.lastTask;
});

renderAgents();
checkOllama();
