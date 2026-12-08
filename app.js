const $ = (id) => document.getElementById(id);
const createView = $("createView");
const paymentView = $("paymentView");
let latestLink = "";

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
  createView.classList.add("hidden");
  paymentView.classList.remove("hidden");
  $("paymentPayee").textContent = data.name || "CITEX";
  $("paymentAmount").textContent = Number(data.amount).toFixed(2);
  $("paymentUpi").textContent = data.upi;
  $("paymentNote").textContent = data.note || "";
  $("payNow").href = makeUpiUrl(data);
  window.scrollTo({top:0,behavior:"smooth"});
}
function currentPageLink(data) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("upi", data.upi);
  url.searchParams.set("amount", Number(data.amount).toFixed(2));
  url.searchParams.set("name", data.name || "CITEX");
  if (data.note) url.searchParams.set("note", data.note);
  return url.toString();
}
function readPaymentData() {
  const q = new URLSearchParams(window.location.search);
  if (!q.has("upi") || !q.has("amount")) return null;
  const data = {upi:q.get("upi") || "", amount:Number(q.get("amount")), name:q.get("name") || "CITEX", note:q.get("note") || ""};
  if (!validVpa(data.upi) || !Number.isFinite(data.amount) || data.amount < 1 || data.amount > 1000000) return null;
  return data;
}

$("createForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    upi:$("upiId").value.trim(),
    amount:Number($("amount").value),
    name:$("payee").value.trim() || "CITEX",
    note:$("note").value.trim()
  };
  if (!validVpa(data.upi)) return alert("कृपया सही UPI ID डालें, जैसे name@bank");
  if (!Number.isFinite(data.amount) || data.amount < 1 || data.amount > 1000000) return alert("कृपया ₹1 से ₹10,00,000 तक सही रकम डालें।");
  latestLink = currentPageLink(data);
  $("generatedUrl").textContent = latestLink;
  $("createdResult").classList.remove("hidden");
  $("createdResult").scrollIntoView({behavior:"smooth",block:"nearest"});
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
  const d = readFromForm();
  history.pushState({}, "", latestLink);
  showPayment(d);
});
function readFromForm() {
  return {upi:$("upiId").value.trim(),amount:Number($("amount").value),name:$("payee").value.trim() || "CITEX",note:$("note").value.trim()};
}
$("backToCreate").addEventListener("click", () => {
  history.pushState({}, "", window.location.pathname);
  paymentView.classList.add("hidden");
  createView.classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
});
const incoming = readPaymentData();
if (incoming) showPayment(incoming);
