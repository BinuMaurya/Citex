const $ = (id) => document.getElementById(id);
const createView = $("createView");
const paymentView = $("paymentView");

// Set this after deploying worker/ to Cloudflare Workers.
// Example: https://citex-pay-api.<your-account>.workers.dev
const API_BASE = "";

let latestLink = "";
let latestData = null;

function validVpa(value) {
  return /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(value);
}
function makeUpiUrl(data) {
  const p = new URLSearchParams({
    pa: data.upi,
    pn: data.name || "CITEX",
    am: Number(data.amount).toFixed(2),
    cu: "INR"
  });
  if (data.note) p.set("tn", data.note);
  return "upi://pay?" + p.toString();
}
function showPayment(data) {
  latestData = data;
  createView.classList.add("hidden");
  paymentView.classList.remove("hidden");
  $("paymentPayee").textContent = data.name || "CITEX";
  $("paymentAmount").textContent = Number(data.amount).toFixed(2);
  $("paymentUpi").textContent = data.upi;
  $("paymentNote").textContent = data.note || "";
  $("payNow").href = makeUpiUrl(data);
  window.scrollTo({top:0,behavior:"smooth"});
}
function pageUrl(params) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  for (const [key,value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  }
  return url.toString();
}
function readLegacyPaymentData() {
  const q = new URLSearchParams(window.location.search);
  if (!q.has("upi") || !q.has("amount")) return null;
  const data = {upi:q.get("upi") || "", amount:Number(q.get("amount")), name:q.get("name") || "CITEX", note:q.get("note") || ""};
  if (!validVpa(data.upi) || !Number.isFinite(data.amount) || data.amount < 1 || data.amount > 1000000) return null;
  return data;
}
async function resolveIncomingLink() {
  const q = new URLSearchParams(window.location.search);
  const id = q.get("id");
  if (id) {
    if (!API_BASE) {
      $("paymentPayee").textContent = "Secure link setup pending";
      createView.classList.add("hidden");
      paymentView.classList.remove("hidden");
      $("paymentAmount").textContent = "—";
      $("paymentUpi").textContent = "Server configuration required";
      $("payNow").hidden = true;
      $("paymentNote").textContent = "इस लिंक को खोलने के लिए CITEX PAY backend URL configure करना बाकी है।";
      return;
    }
    try {
      const response = await fetch(API_BASE.replace(/\/$/,"") + "/api/links/" + encodeURIComponent(id));
      if (!response.ok) throw new Error("Link unavailable");
      const data = await response.json();
      showPayment(data);
    } catch (error) {
      alert("यह पेमेंट लिंक उपलब्ध नहीं है या इसकी समय-सीमा समाप्त हो गई है।");
    }
    return;
  }
  const legacy = readLegacyPaymentData();
  if (legacy) showPayment(legacy);
}

$("createForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = {
    upi:$("upiId").value.trim(),
    amount:Number($("amount").value),
    name:$("payee").value.trim() || "CITEX",
    note:$("note").value.trim()
  };
  if (!validVpa(data.upi)) return alert("कृपया सही UPI ID डालें, जैसे name@bank");
  if (!Number.isFinite(data.amount) || data.amount < 1 || data.amount > 1000000) return alert("कृपया ₹1 से ₹10,00,000 तक सही रकम डालें।");

  const createButton = $("createForm").querySelector('button[type="submit"]');
  createButton.disabled = true;
  createButton.textContent = "लिंक बनाया जा रहा है…";
  try {
    if (API_BASE) {
      const response = await fetch(API_BASE.replace(/\/$/,"") + "/api/links", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Link creation failed");
      const result = await response.json();
      latestLink = pageUrl({id:result.id});
      $("createdResult").querySelector(".fine-print").textContent =
        "यह सर्वर पर सेव किया गया लिंक है। रकम और UPI ID लिंक खोलने वाले व्यक्ति द्वारा URL में बदल नहीं सकते। UPI ऐप के अपने नियम लागू रहेंगे। बैंक से भुगतान की पुष्टि के लिए पेमेंट गेटवे integration अभी बाकी है।";
    } else {
      latestLink = pageUrl({upi:data.upi,amount:Number(data.amount).toFixed(2),name:data.name,note:data.note});
      $("createdResult").querySelector(".fine-print").textContent =
        "PREVIEW MODE: backend configure नहीं है। इस लिंक के URL में रकम/UPI ID बदली जा सकती है। असली कलेक्शन के लिए पहले Cloudflare Worker deploy करके API_BASE सेट करें।";
    }
    latestData = data;
    $("generatedUrl").textContent = latestLink;
    $("createdResult").classList.remove("hidden");
    $("createdResult").scrollIntoView({behavior:"smooth",block:"nearest"});
  } catch (error) {
    alert("लिंक नहीं बन पाया। Backend URL और Cloudflare Worker deployment जाँचें।");
  } finally {
    createButton.disabled = false;
    createButton.innerHTML = 'पेमेंट लिंक बनाएँ <span>→</span>';
  }
});
$("copyLink").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(latestLink); $("copyLink").textContent = "कॉपी हो गया"; }
  catch { prompt("इस लिंक को कॉपी करें:", latestLink); }
});
$("shareLink").addEventListener("click", async () => {
  if (navigator.share) {
    try { await navigator.share({title:"CITEX PAY payment link",text:"कृपया इस लिंक से भुगतान करें:",url:latestLink}); } catch (e) {}
  } else {
    try { await navigator.clipboard.writeText(latestLink); alert("पेमेंट लिंक कॉपी हो गया।"); }
    catch { prompt("इस लिंक को शेयर करें:", latestLink); }
  }
});
$("openPayment").addEventListener("click", () => {
  if (latestLink) window.location.href = latestLink;
});
$("backToCreate").addEventListener("click", () => {
  window.location.href = window.location.pathname;
});

resolveIncomingLink();
