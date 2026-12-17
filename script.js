function calculateMMc(lambda, mu, c) {
  const a = lambda / mu;
  const rho = lambda / (c * mu);

  if (rho >= 1) {
    return null;
  }

  let sum = 0;
  let term = 1;

  for (let n = 0; n < c; n++) {
    if (n > 0) {
      term *= a / n;
    }
    sum += term;
  }

  const lastTerm = term * (a / c) / (1 - rho);
  const p0 = 1 / (sum + lastTerm);
  const pWait = lastTerm * p0;

  const Lq = pWait * rho / (1 - rho);
  const Wq = Lq / lambda;

  return {
    rho,
    p0,
    pWait,
    Lq,
    Wq,
    WqMinutes: Wq * 60
  };
}

function calculateQueue() {
  const lambda = Number(document.getElementById("lambda").value);
  const mu = Number(document.getElementById("mu").value);
  const maxCounter = Number(document.getElementById("maxCounter").value);
  const serviceCost = Number(document.getElementById("serviceCost").value);
  const waitCost = Number(document.getElementById("waitCost").value);

  const results = document.getElementById("results");
  const comparison = document.getElementById("comparison");
  const summary = document.getElementById("summary");

  if (
    !Number.isFinite(lambda) ||
    !Number.isFinite(mu) ||
    !Number.isInteger(maxCounter) ||
    !Number.isFinite(serviceCost) ||
    !Number.isFinite(waitCost) ||
    lambda <= 0 ||
    mu <= 0 ||
    maxCounter < 1 ||
    maxCounter > 30 ||
    serviceCost < 0 ||
    waitCost < 0
  ) {
    alert("กรุณากรอกข้อมูลให้ถูกต้องและครบถ้วน");
    return;
  }

  const candidates = [];

  for (let c = 1; c <= maxCounter; c++) {
    const model = calculateMMc(lambda, mu, c);

    if (model === null) {
      continue;
    }

    const totalCost =
      c * serviceCost +
      60 * lambda * model.Wq * waitCost;

    candidates.push({
      c,
      ...model,
      totalCost
    });
  }

  if (candidates.length === 0) {
    results.innerHTML =
      "<p class='empty'>ไม่มีจำนวนช่องบริการที่ทำให้ระบบมีเสถียรภาพ กรุณาเพิ่มจำนวนช่องบริการสูงสุด</p>";
    comparison.innerHTML = "";
    summary.innerHTML = "";
    return;
  }

  candidates.sort((a, b) => a.totalCost - b.totalCost);

  const best = candidates[0];

  const money = value =>
    value.toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  results.innerHTML = `
    <div class="result-grid">
      <div class="result-item">
        จำนวนช่องบริการที่เหมาะสม
        <strong>${best.c} ช่อง</strong>
      </div>

      <div class="result-item">
        เวลารอเฉลี่ย
        <strong>${money(best.WqMinutes)} นาที</strong>
      </div>

      <div class="result-item">
        จำนวนผู้รอเฉลี่ยในแถว
        <strong>${money(best.Lq)} คน</strong>
      </div>

      <div class="result-item">
        อัตราการใช้บริการ
        <strong>${money(best.rho * 100)}%</strong>
      </div>

      <div class="result-item">
        ความน่าจะเป็นที่ต้องรอ
        <strong>${money(best.pWait * 100)}%</strong>
      </div>

      <div class="result-item">
        ต้นทุนรวมต่อชั่วโมง
        <strong>${money(best.totalCost)} บาท</strong>
      </div>
    </div>
  `;

  const rows = candidates
    .slice()
    .sort((a, b) => a.c - b.c)
    .map(item => `
      <tr>
        <td>${item.c}</td>
        <td>${money(item.rho * 100)}%</td>
        <td>${money(item.WqMinutes)}</td>
        <td>${money(item.Lq)}</td>
        <td>${money(item.totalCost)}</td>
        <td>${item.c === best.c ? "เหมาะสมที่สุด" : "-"}</td>
      </tr>
    `)
    .join("");

  comparison.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ช่องบริการ</th>
          <th>อัตราการใช้บริการ</th>
          <th>เวลารอ (นาที)</th>
          <th>จำนวนผู้รอเฉลี่ย</th>
          <th>ต้นทุนรวม (บาท/ชม.)</th>
          <th>ผลการวิเคราะห์</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  summary.innerHTML = `
    <div class="summary-box">
      <strong>ผลสรุปการวิเคราะห์</strong><br>
      จากข้อมูลที่กำหนด อัตราการมาถึงเท่ากับ
      ${money(lambda)} คนต่อชั่วโมง และอัตราการให้บริการต่อช่องเท่ากับ
      ${money(mu)} คนต่อชั่วโมง

      <br><br>
      ระบบควรมีช่องบริการจำนวน <strong>${best.c} ช่อง</strong>
      จึงจะมีต้นทุนรวมต่ำที่สุดเท่ากับ
      <strong>${money(best.totalCost)} บาทต่อชั่วโมง</strong>

      โดยมีเวลารอเฉลี่ย ${money(best.WqMinutes)} นาทีต่อคน
      ภายใต้สมมติฐานของแบบจำลอง M/M/c
    </div>
  `;
}

function resetQueue() {
  document.getElementById("lambda").value = 30;
  document.getElementById("mu").value = 15;
  document.getElementById("maxCounter").value = 6;
  document.getElementById("serviceCost").value = 100;
  document.getElementById("waitCost").value = 1;

  document.getElementById("results").innerHTML =
    "กรุณากรอกข้อมูลและกดปุ่มคำนวณ";

  document.getElementById("comparison").innerHTML =
    "<p class='empty'>รอผลการคำนวณ</p>";

  document.getElementById("summary").innerHTML =
    "<p class='empty'>รอผลการคำนวณ</p>";
}

document.getElementById("calculateBtn")
  .addEventListener("click", calculateQueue);

document.getElementById("resetBtn")
  .addEventListener("click", resetQueue);
