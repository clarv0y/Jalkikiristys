/*
 * DEMO-MODE SHIM — delete this whole file once real API endpoints exist.
 *
 * The original site's JS was stripped out of these static captures (see
 * HANDOFF.md). Nothing here was recovered from the real site: it's a
 * best-effort stand-in so the pages are clickable/demoable before a real
 * backend is wired up. Replace every CONFIG endpoint below with real calls,
 * then delete this file and its <script> tag from each page.
 */
(function () {
  "use strict";

  var CONFIG = {
    orderEndpoint: null,   // e.g. "/api/orders"           POST {make,model,color,plate,phone,lat,lng,mode}
    lookupEndpoint: null,  // e.g. "/api/orders/lookup"    POST {plate,phone}
    loginEndpoint: null    // e.g. "/api/auth/login"       POST {email,password}
  };

  function banner() {
    var b = document.createElement("div");
    b.textContent = "DEMO-TILA — lomakkeet eivät lähetä mitään oikeaan paikkaan vielä";
    b.style.cssText = "position:sticky;top:0;z-index:999;background:#111;color:#ffcf4d;" +
      "font:700 12px/1.4 system-ui,sans-serif;text-align:center;padding:6px 10px;" +
      "letter-spacing:.04em;border-bottom:1px solid #ffcf4d55";
    document.body.insertBefore(b, document.body.firstChild);
  }

  async function postOrMock(endpoint, data, mock) {
    if (!endpoint) {
      await new Promise(function (r) { setTimeout(r, 500); });
      return mock;
    }
    var r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  // ---------- tilaus.html: status lookup ----------
  function wireStatusForm() {
    var plate = document.getElementById("status-plate");
    var phone = document.getElementById("status-phone");
    if (!plate || !phone) return;
    var form = plate.closest("form");
    var result = document.createElement("p");
    result.className = "mt-4 text-[14px]";
    result.setAttribute("role", "status");
    form.insertAdjacentElement("afterend", result);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      result.textContent = "Haetaan…";
      try {
        var data = await postOrMock(CONFIG.lookupEndpoint,
          { plate: plate.value, phone: phone.value },
          { status: "done", installer_name: "Demo Asentaja", completed_at: new Date().toISOString() });
        result.textContent = data.status === "done"
          ? "Kiristys tehty. Teki: " + (data.installer_name || "?")
          : data.status === "pending" ? "Tilaus odottaa vielä." : "Tilausta ei löytynyt.";
      } catch (err) {
        result.textContent = "Haku epäonnistui demo-tilassa.";
      }
    });
  }

  // ---------- asentaja.html: login ----------
  function wireLoginForm() {
    var email = document.getElementById("login-email");
    if (!email) return;
    var form = email.closest("form");
    var msg = document.createElement("p");
    msg.className = "mt-3 text-sm";
    msg.setAttribute("role", "status");
    form.appendChild(msg);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      msg.textContent = CONFIG.loginEndpoint
        ? "Kirjaudutaan…"
        : "Demo-tila: kirjautumista ei ole vielä yhdistetty oikeaan taustajärjestelmään.";
    });
  }

  // ---------- tilaa.html: map + reconstructed order form ----------
  function wireOrderPage() {
    var mapEl = document.querySelector(".leaflet-container");
    if (!mapEl) return; // not this page

    var spot = null;

    function initMap() {
      if (!window.L) return;
      mapEl.innerHTML = "";
      var map = L.map(mapEl).setView([60.21, 24.90], 11);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
      var marker;
      map.on("click", function (e) {
        spot = e.latlng;
        marker ? marker.setLatLng(spot) : (marker = L.marker(spot).addTo(map));
        var note = document.getElementById("demo-pos-note");
        if (note) note.textContent = "Sijainti valittu: " + spot.lat.toFixed(5) + ", " + spot.lng.toFixed(5);
      });
    }

    // Reconstruct the vehicle form (never captured — see HANDOFF.md).
    var anchor = mapEl.closest("section") || mapEl.parentElement;
    var host = document.createElement("div");
    host.className = "mx-auto mt-10 max-w-2xl px-5";
    host.innerHTML =
      '<p id="demo-pos-note" class="mb-3 text-[13px] text-white/60">Täppää kartalta sijaintisi.</p>' +
      '<label class="flex items-start gap-2.5 text-[14px] text-white/80">' +
      '<input id="demo-nolock" type="checkbox" class="mt-1 h-4 w-4">' +
      '<span>Autossani ei ole lukkopultteja — jatka tilausta</span></label>' +
      '<form id="demo-order-form" hidden class="mt-5 grid gap-3 border border-white/15 bg-white/[0.03] p-5">' +
      '  <div><label class="eyebrow !text-[10px]">Merkki</label><input name="make" required class="field mt-1.5"></div>' +
      '  <div><label class="eyebrow !text-[10px]">Malli</label><input name="model" required class="field mt-1.5"></div>' +
      '  <div><label class="eyebrow !text-[10px]">Väri</label><input name="color" required class="field mt-1.5"></div>' +
      '  <div><label class="eyebrow !text-[10px]">Rekisterinumero</label><input name="plate" required maxlength="9" class="plate mt-1.5" placeholder="ABC-123"></div>' +
      '  <div><label class="eyebrow !text-[10px]">Puhelin</label><input name="phone" type="tel" required class="field mt-1.5"></div>' +
      '  <button type="submit" class="btn-signal mt-2">Tilaa liikkuva yksikkö</button>' +
      '  <p class="order-msg text-[14px]" role="status"></p>' +
      "</form>";
    anchor.appendChild(host);

    document.getElementById("demo-nolock").addEventListener("change", function (e) {
      document.getElementById("demo-order-form").hidden = !e.target.checked;
    });

    document.getElementById("demo-order-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = e.target.querySelector(".order-msg");
      if (!spot) { msg.textContent = "Valitse ensin sijaintisi kartalta."; return; }
      var data = Object.fromEntries(new FormData(e.target));
      data.lat = spot.lat; data.lng = spot.lng; data.mode = "mobile";
      msg.textContent = "Lähetetään…";
      try {
        var res = await postOrMock(CONFIG.orderEndpoint, data, { eta: "~45 min (demo)" });
        msg.textContent = "Tilaus vastaanotettu (demo). Arvio: " + res.eta;
      } catch (err) {
        msg.textContent = "Lähetys epäonnistui demo-tilassa.";
      }
    });

    if (window.L) initMap();
    else {
      var s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
      s.onload = initMap;
      document.head.appendChild(s);
      var c = document.createElement("link");
      c.rel = "stylesheet";
      c.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(c);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    banner();
    wireStatusForm();
    wireLoginForm();
    wireOrderPage();
  });
})();
