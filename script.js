const workers = [
  { id: "MS-101", name: "Arjun Rao", zone: "A", status: "safe", issue: "Normal vitals", x: 28, y: 40 },
  { id: "MS-102", name: "Meera Patel", zone: "A", status: "warning", issue: "Rising CO level", x: 64, y: 58 },
  { id: "MS-103", name: "Vikram Sen", zone: "B", status: "safe", issue: "Normal vitals", x: 36, y: 34 },
  { id: "MS-104", name: "Nisha Iyer", zone: "B", status: "safe", issue: "Normal vitals", x: 70, y: 65 },
  { id: "MS-105", name: "Rahul Verma", zone: "C", status: "danger", issue: "Gas spike detected", x: 34, y: 42 },
  { id: "MS-106", name: "Kabir Khan", zone: "C", status: "warning", issue: "Low oxygen warning", x: 67, y: 62 },
  { id: "MS-107", name: "Tara Das", zone: "D", status: "safe", issue: "Normal vitals", x: 32, y: 52 },
  { id: "MS-108", name: "Dev Malik", zone: "D", status: "safe", issue: "Normal vitals", x: 68, y: 37 }
];

const riskSeries = [
  { time: "06:00", value: 28 },
  { time: "07:00", value: 32 },
  { time: "08:00", value: 36 },
  { time: "09:00", value: 44 },
  { time: "10:00", value: 41 },
  { time: "11:00", value: 57 },
  { time: "12:00", value: 72, spike: true },
  { time: "13:00", value: 54 },
  { time: "14:00", value: 60 },
  { time: "15:00", value: 82, spike: true },
  { time: "16:00", value: 66 },
  { time: "17:00", value: 48 }
];

const zones = ["A", "B", "C", "D"];
const rescueStatus = new Map();
let selectedWorkerId = "MS-105";

const statusLabels = {
  safe: "Safe",
  warning: "Warning",
  danger: "Danger"
};

const statusOrder = {
  danger: 0,
  warning: 1,
  safe: 2
};

function countByStatus(status) {
  return workers.filter((worker) => worker.status === status).length;
}

function setOverview() {
  const danger = countByStatus("danger");
  const warning = countByStatus("warning");

  document.getElementById("totalWorkers").textContent = workers.length;
  document.getElementById("safeWorkers").textContent = countByStatus("safe");
  document.getElementById("warningWorkers").textContent = warning;
  document.getElementById("dangerWorkers").textContent = danger;

  const statusLabel = document.getElementById("statusLabel");
  const systemStatus = document.getElementById("systemStatus");

  if (danger > 0) {
    statusLabel.textContent = "Critical";
    statusLabel.className = "danger-text";
    systemStatus.innerHTML = '<span class="pulse danger-bg"></span><span>Rescue Active</span>';
    return;
  }

  if (warning > 0) {
    statusLabel.textContent = "Attention";
    statusLabel.className = "warning-text";
    systemStatus.innerHTML = '<span class="pulse warning-bg"></span><span>Monitoring</span>';
    return;
  }

  statusLabel.textContent = "Operational";
  statusLabel.className = "safe-text";
}

function statusDot(status) {
  return `<span class="status-dot ${status}-bg"></span>`;
}

function statusBadge(status) {
  return `<span class="status-badge">${statusDot(status)}${statusLabels[status]}</span>`;
}

function drawRiskChart() {
  const svg = document.getElementById("riskChart");
  const width = 760;
  const height = 320;
  const margin = { top: 20, right: 46, bottom: 44, left: 48 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const maxValue = 100;

  const x = (index) => margin.left + (index / (riskSeries.length - 1)) * innerWidth;
  const y = (value) => margin.top + innerHeight - (value / maxValue) * innerHeight;
  const points = riskSeries.map((point, index) => `${x(index)},${y(point.value)}`);
  const linePath = `M ${points.join(" L ")}`;
  const fillPath = `${linePath} L ${x(riskSeries.length - 1)},${y(0)} L ${x(0)},${y(0)} Z`;
  const thresholdData = [
    { value: 35, label: "Safe", status: "safe" },
    { value: 60, label: "Warning", status: "warning" },
    { value: 78, label: "Danger", status: "danger" }
  ];

  const grid = [0, 25, 50, 75, 100]
    .map((value) => {
      const yy = y(value);
      return `<line class="chart-grid" x1="${margin.left}" y1="${yy}" x2="${width - margin.right}" y2="${yy}"></line>
        <text class="axis-label" x="14" y="${yy + 4}">${value}</text>`;
    })
    .join("");

  const thresholds = thresholdData
    .map((item) => {
      const yy = y(item.value);
      return `<line class="threshold ${item.status}" x1="${margin.left}" y1="${yy}" x2="${width - margin.right}" y2="${yy}"></line>
        <text class="threshold-label" x="${width - margin.right + 10}" y="${yy + 4}">${item.label}</text>`;
    })
    .join("");

  const timeLabels = riskSeries
    .filter((_, index) => index % 2 === 0)
    .map((point, index) => {
      const originalIndex = index * 2;
      return `<text class="time-label" x="${x(originalIndex) - 14}" y="${height - 14}">${point.time}</text>`;
    })
    .join("");

  const spikes = riskSeries
    .map((point, index) => {
      if (!point.spike) return "";
      const cx = x(index);
      const cy = y(point.value);
      return `<circle class="spike-ring" cx="${cx}" cy="${cy}" r="11"></circle>
        <circle class="spike-dot" cx="${cx}" cy="${cy}" r="5"></circle>`;
    })
    .join("");

  svg.innerHTML = `
    ${grid}
    ${thresholds}
    <path class="risk-fill" d="${fillPath}"></path>
    <path class="risk-line" d="${linePath}"></path>
    ${spikes}
    ${timeLabels}
    <text class="axis-label" x="${margin.left}" y="14">Risk score</text>
  `;
}

function zoneState(zone) {
  const zoneWorkers = workers.filter((worker) => worker.zone === zone);
  if (zoneWorkers.some((worker) => worker.status === "danger")) return "danger-zone";
  if (zoneWorkers.some((worker) => worker.status === "warning")) return "warning-zone";
  return "";
}

function renderMineMap() {
  const map = document.getElementById("mineMap");

  map.innerHTML = zones
    .map((zone) => {
      const dots = workers
        .filter((worker) => worker.zone === zone)
        .map(
          (worker) => `
            <button
              class="worker-dot ${worker.status} ${worker.id === selectedWorkerId ? "selected" : ""}"
              style="--x: ${worker.x}%; --y: ${worker.y}%"
              type="button"
              data-worker-id="${worker.id}"
              aria-label="${worker.name}, ${statusLabels[worker.status]}, Zone ${worker.zone}">
            </button>
          `
        )
        .join("");

      return `<div class="zone ${zoneState(zone)}">
        <span class="zone-label">Zone ${zone}</span>
        ${dots}
      </div>`;
    })
    .join("");

  map.querySelectorAll(".worker-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      selectedWorkerId = dot.dataset.workerId;
      renderMineMap();
      renderWorkerDetail();
    });
  });
}

function renderWorkerDetail() {
  const worker = workers.find((item) => item.id === selectedWorkerId) || workers[0];
  const detail = document.getElementById("workerDetail");
  detail.innerHTML = `
    <div class="detail-top">
      <strong>${worker.name}</strong>
      ${statusBadge(worker.status)}
    </div>
    <div class="detail-grid">
      <span>ID <b>${worker.id}</b></span>
      <span>Zone <b>${worker.zone}</b></span>
      <span>Issue <b>${worker.issue}</b></span>
    </div>
  `;
}

function distanceBetween(a, b) {
  const zoneIndexA = zones.indexOf(a.zone);
  const zoneIndexB = zones.indexOf(b.zone);
  const colA = zoneIndexA % 2;
  const rowA = Math.floor(zoneIndexA / 2);
  const colB = zoneIndexB % 2;
  const rowB = Math.floor(zoneIndexB / 2);
  const ax = colA * 100 + a.x;
  const ay = rowA * 100 + a.y;
  const bx = colB * 100 + b.x;
  const by = rowB * 100 + b.y;

  return Math.hypot(ax - bx, ay - by);
}

function nearestSafeWorkers(target) {
  return workers
    .filter((worker) => worker.status === "safe" && worker.id !== target.id)
    .map((worker) => ({ worker, distance: distanceBetween(target, worker) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 2)
    .map((item) => item.worker);
}

function actionFor(worker) {
  return worker.status === "danger" ? "Rescue" : "Evacuate";
}

function nextStatus(current) {
  if (current === "Waiting") return "In Progress";
  if (current === "In Progress") return "Completed";
  return "Waiting";
}

function renderAlerts() {
  const list = document.getElementById("alertList");
  const active = workers
    .filter((worker) => worker.status !== "safe")
    .sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  list.innerHTML = active
    .map((worker) => {
      const rescuers = nearestSafeWorkers(worker);
      const currentStatus = rescueStatus.get(worker.id) || "Waiting";
      const primary = rescuers[0]?.name || "Unassigned";
      const backup = rescuers[1]?.name || "Unassigned";

      return `<article class="alert-row ${worker.status}">
        <div class="alert-person">
          <strong>${worker.name}</strong>
          <span>${worker.id}</span>
        </div>
        <div class="alert-meta">
          <div>Zone ${worker.zone}</div>
          <div>${worker.issue}</div>
        </div>
        <div>
          <div class="rescue-action">${actionFor(worker)}</div>
          <div class="rescue-team">Primary: ${primary}<br />Backup: ${backup}</div>
        </div>
        <button class="status-button" type="button" data-alert-id="${worker.id}">${currentStatus}</button>
      </article>`;
    })
    .join("");

  list.querySelectorAll(".status-button").forEach((button) => {
    button.addEventListener("click", () => {
      const current = rescueStatus.get(button.dataset.alertId) || "Waiting";
      rescueStatus.set(button.dataset.alertId, nextStatus(current));
      renderAlerts();
    });
  });
}

function renderWorkerList() {
  const list = document.getElementById("workerList");
  const orderedWorkers = [...workers].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  list.innerHTML = orderedWorkers
    .map(
      (worker) => `<article class="worker-row">
        <div>
          <strong class="worker-name">${worker.name}</strong>
          <span class="worker-zone">${worker.id}</span>
        </div>
        <span class="worker-zone">Zone ${worker.zone}</span>
        <span class="worker-status">${statusBadge(worker.status)}</span>
      </article>`
    )
    .join("");
}

function init() {
  setOverview();
  drawRiskChart();
  renderMineMap();
  renderWorkerDetail();
  renderAlerts();
  renderWorkerList();
}

init();
