const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "*";
  const allowOrigin = allowed === "*" || origin === allowed ? (allowed === "*" ? "*" : origin) : "null";
  return {
    "access-control-allow-origin": allowOrigin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  };
}
function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {status, headers:{...JSON_HEADERS,...corsHeaders(request,env)}});
}
function validVpa(value) {
  return typeof value === "string" && /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(value);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, {status:204,headers:corsHeaders(request,env)});
    }
    if (!env.PAYMENT_LINKS) return json({error:"Storage binding PAYMENT_LINKS is missing"},500,request,env);

    if (request.method === "POST" && url.pathname === "/api/links") {
      let body;
      try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400,request,env); }
      const upi = String(body.upi || "").trim();
      const amount = Number(body.amount);
      const name = String(body.name || "CITEX").trim().slice(0,50);
      const note = String(body.note || "").trim().slice(0,80);
      if (!validVpa(upi)) return json({error:"Invalid UPI ID"},400,request,env);
      if (!Number.isFinite(amount) || amount < 1 || amount > 1000000 || Math.round(amount*100) !== amount*100) {
        return json({error:"Invalid amount"},400,request,env);
      }
      const id = crypto.randomUUID().replaceAll("-","");
      const record = {upi,amount:Number(amount.toFixed(2)),name:name || "CITEX",note,createdAt:new Date().toISOString(),status:"pending"};
      await env.PAYMENT_LINKS.put(id,JSON.stringify(record),{expirationTtl:60*60*24*30});
      return json({id,expiresInDays:30,status:"pending"},201,request,env);
    }

    const match = url.pathname.match(/^\/api\/links\/([a-f0-9]{32})$/);
    if (request.method === "GET" && match) {
      const raw = await env.PAYMENT_LINKS.get(match[1]);
      if (!raw) return json({error:"Payment link not found or expired"},404,request,env);
      const record = JSON.parse(raw);
      return json({upi:record.upi,amount:record.amount,name:record.name,note:record.note,status:record.status},200,request,env);
    }

    return json({error:"Not found"},404,request,env);
  }
};
