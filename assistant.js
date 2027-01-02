/* MIVQO Smart Shopping Assistant — rules-based, no AI API/model */
(() => {
  "use strict";
  const URL = "https://ysufdooypagdusicjrfv.supabase.co";
  const KEY = "sb_publishable_gIRNdakUJshJhb3UGzu4sg_e0GLMcsO";
  const SITE = "https://mivqo.github.io/";
  const WA = "919496714212";
  let client, catalog = [], busy = false;
  let language = localStorage.getItem("mivqo_assistant_language") || "en";
  const copy = {
    en: {subtitle:"Your shopping helper · No login needed",placeholder:"Ask about products, price, COD...",send:"Send",note:"Shopping helper · Answers use MIVQO product and policy information.",welcome:"Hi! 👋 I’m the MIVQO Shopping Assistant. I can help you find products and suggest options within your budget.",prompts:["Show under ₹500","Men's watches","Is COD available?","Return policy"],noMatch:"I couldn’t find a matching product. Try another product name or category.",greeting:"Hi! 😊 What are you looking for? Tell me a product name, category or budget.",returns:"MIVQO return eligibility, return days and conditions are shown on each product page. Please record a continuous unboxing video. For further help, contact WhatsApp support: +91 94967 14212.",payment:"Payment options may vary by product. Check the product page for COD / prepaid availability.",shipping:"Delivery time depends on your location and courier. Use the tracking link after your order is confirmed.",tracking:"Open the Track Order page to check your order status.",trackLink:tr("trackLink"),loading:"The product list is still loading. Please try again shortly.",budget:"Matching products under ₹{budget}:",matches:"Here are products matching your search:",soldOut:tr("soldOut"),whatsapp:tr("whatsapp")},
    ml: {subtitle:"നിങ്ങളുടെ shopping helper · Login വേണ്ട",placeholder:"Product, price, COD എന്നിവ ചോദിക്കൂ...",send:"അയക്കുക",note:"MIVQO products, policy വിവരങ്ങൾ ഉപയോഗിച്ചുള്ള shopping helper.",welcome:"ഹായ്! 👋 ഞാൻ MIVQO Shopping Assistant ആണ്. Products കണ്ടെത്താനും budget അനുസരിച്ച് നിർദേശിക്കാനും സഹായിക്കാം.",prompts:["₹500-ന് താഴെ കാണിക്കൂ","Men's watches","COD ഉണ്ടോ?","Return policy"],noMatch:"ഈ തിരച്ചിലിന് അനുയോജ്യമായ product കണ്ടെത്താനായില്ല. വേറെ പേര് അല്ലെങ്കിൽ category ഉപയോഗിച്ച് നോക്കൂ.",greeting:"ഹായ്! 😊 എന്താണ് അന്വേഷിക്കുന്നത്? Product name, category അല്ലെങ്കിൽ budget പറയൂ.",returns:"ഓരോ product-ന്റെയും return eligibility, return days, നിബന്ധനകൾ എന്നിവ product page-ൽ കാണാം. Unboxing സമയത്ത് തുടർച്ചയായ video എടുക്കുക. സഹായത്തിന് WhatsApp: +91 94967 14212.",payment:"Payment options ഓരോ product-നും വ്യത്യാസപ്പെടാം. COD / Prepaid availability product page-ൽ പരിശോധിക്കാം.",shipping:"Delivery സമയം location-നും courier-നും അനുസരിച്ച് മാറും. Order confirm ചെയ്ത ശേഷം tracking link ഉപയോഗിച്ച് status പരിശോധിക്കാം.",tracking:"Order status പരിശോധിക്കാൻ Track Order പേജ് തുറക്കൂ.",trackLink:"Track Order തുറക്കൂ →",loading:"Product list load ചെയ്യുകയാണ്. കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.",budget:"₹{budget}-ന് താഴെയുള്ള matching products:",matches:"നിങ്ങളുടെ തിരച്ചിലിനോട് match ചെയ്യുന്ന products:",soldOut:" · Sold out",whatsapp:"WhatsApp-ൽ ബന്ധപ്പെടൂ ↗"}
  };
  const tr = key => copy[language][key] || copy.en[key] || key;
  const clean = value => String(value || "").toLowerCase().replace(/[^\p{L}\p{N}\s₹]/gu," ").replace(/\s+/g," ").trim();
  const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");
  const el = (tag, cls, txt) => { const n=document.createElement(tag); if(cls)n.className=cls; if(txt!==undefined)n.textContent=txt; return n; };
  function setup(){
    if(document.getElementById("mivqo-assistant")) return;
    const launcher=el("button","", ""); launcher.id="mivqo-assistant-launcher"; launcher.type="button"; launcher.setAttribute("aria-label","Open MIVQO Shopping Assistant");
    const dot=el("span","mivqo-ai-dot"); launcher.append(dot,document.createTextNode("Ask MIVQO"));
    const panel=el("section",""); panel.id="mivqo-assistant"; panel.setAttribute("aria-label","MIVQO Shopping Assistant");
    const head=el("div","mivqo-ai-head"), avatar=el("div","mivqo-ai-avatar","✳"), copy=el("div","mivqo-ai-headcopy"), close=el("button","mivqo-ai-close","×");
    copy.append(el("strong","","MIVQO Assistant"),el("small","",tr("subtitle")));
    const langButton=el("button","mivqo-ai-language",language==="en"?"മലയാളം":"English");
    langButton.type="button";langButton.addEventListener("click",()=>{language=language==="en"?"ml":"en";localStorage.setItem("mivqo_assistant_language",language);refreshLanguage();});
    head.append(langButton);
    close.type="button";close.setAttribute("aria-label","Close assistant");head.append(avatar,copy,close);
    const messages=el("div","mivqo-ai-messages");messages.id="mivqo-ai-messages";
    const compose=el("form","mivqo-ai-compose"), input=el("input","");input.id="mivqo-ai-input";input.type="text";input.placeholder=tr("placeholder");input.autocomplete="off";input.setAttribute("aria-label","Ask MIVQO Assistant");
    const send=el("button","",tr("send"));send.id="mivqo-ai-send";send.type="submit";compose.append(input,send);
    const note=el("div","mivqo-ai-note",tr("note"));
    panel.append(head,messages,compose,note);document.body.append(launcher,panel);
    const open=()=>{panel.classList.add("is-open");launcher.setAttribute("aria-expanded","true");input.focus();};
    const shut=()=>{panel.classList.remove("is-open");launcher.setAttribute("aria-expanded","false");launcher.focus();};
    launcher.setAttribute("aria-expanded","false");launcher.addEventListener("click",()=>panel.classList.contains("is-open")?shut():open());close.addEventListener("click",shut);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("is-open"))shut();});
    compose.addEventListener("submit",e=>{e.preventDefault();const q=input.value.trim();if(!q||busy)return;input.value="";answer(q);});
    welcome(messages);
    loadCatalog();
  }
  function welcome(box){
    addMessage(tr("welcome"),"bot",box);
    const chips=el("div","mivqo-ai-chips");
    tr("prompts").forEach(q=>{const b=el("button","mivqo-ai-chip",q);b.type="button";b.onclick=()=>answer(q);chips.appendChild(b);});
    box.appendChild(chips);
  }
  function refreshLanguage(){
    const box=document.getElementById("mivqo-ai-messages");if(box){box.innerHTML="";welcome(box);}
    const input=document.getElementById("mivqo-ai-input"),send=document.getElementById("mivqo-ai-send");
    const note=document.querySelector(".mivqo-ai-note"),subtitle=document.querySelector(".mivqo-ai-headcopy small"),toggle=document.querySelector(".mivqo-ai-language");
    if(input)input.placeholder=tr("placeholder");if(send)send.textContent=tr("send");
    if(note)note.textContent=tr("note");if(subtitle)subtitle.textContent=tr("subtitle");
    if(toggle)toggle.textContent=language==="en"?"മലയാളം":"English";
  }
  function addMessage(text,who,box=document.getElementById("mivqo-ai-messages")){const m=el("div","mivqo-ai-message "+who,text);box.appendChild(m);box.scrollTop=box.scrollHeight;return m;}
  async function loadCatalog(){
    try{client=window.supabase?.createClient(URL,KEY);if(!client)return;
      const {data,error}=await client.from("products").select("id,name,price,image_url,description,category,subcategory,payment_mode,return_available,return_days,is_sold_out").eq("is_active",true).eq("product_type","own").order("created_at",{ascending:false}).limit(250);
      if(error)throw error;catalog=(data||[]).map(p=>({...p,hay:clean([p.name,p.category,p.subcategory,p.description].join(" "))}));
    }catch(e){console.warn("[MIVQO Assistant] Product catalog unavailable",e);}
  }
  function showProducts(list,box){
    if(!list.length){addMessage(tr("noMatch"), "bot",box);return;}
    const wrap=el("div","mivqo-ai-products");
    list.slice(0,5).forEach(p=>{
      const a=el("a","mivqo-ai-product");a.href=SITE+"product.html?id="+encodeURIComponent(p.id);
      const img=el("img");img.src=p.image_url||"https://placehold.co/120x120/f1f8f2/16834a?text=MIVQO";img.alt=p.name||"MIVQO product";img.loading="lazy";
      const info=el("div");info.append(el("strong","",p.name||"Product"),el("small","",money(p.price)+(p.is_sold_out?" · Sold out":"")));
      a.append(img,info);wrap.appendChild(a);
    });box.appendChild(wrap);box.scrollTop=box.scrollHeight;
  }
  function answer(question){
    const box=document.getElementById("mivqo-ai-messages");if(!box)return;
    addMessage(question,"user",box);const q=clean(question);const nums=(question.match(/\d[\d,]*/g)||[]).map(s=>Number(s.replace(/,/g,""))).filter(n=>n>0);
    const budget=nums.length?Math.max(...nums):null;
    const policy=/(cod|cash on delivery|cash delivery|prepaid|payment|pay|പണം|ക്യാഷ്)/.test(q);
    const returns=/(return|refund|exchange|തിരിച്ചു|റിട്ടേൺ)/.test(q);
    const shipping=/(delivery|shipping|എത്തും|ഡെലിവറി)/.test(q);
    const tracking=/(track|tracking|order status|ഓർഡർ)/.test(q);
    const greetings=/^(hi|hello|hey|hai|ഹായ്|നമസ്കാരം|hello mivqo)$/.test(q);
    if(greetings){addMessage(tr("greeting"), "bot",box);return;}
    if(returns){addMessage(tr("returns"), "bot",box);addWhatsApp(box);return;}
    if(policy){addMessage(tr("payment"), "bot",box);return;}
    if(shipping){addMessage(tr("shipping"), "bot",box);return;}
    if(tracking){addMessage(tr("tracking"), "bot",box);const a=el("a","mivqo-ai-chip",tr("trackLink"));a.href=SITE+"account.html";a.style.textDecoration="none";box.appendChild(a);return;}
    if(!catalog.length){addMessage(tr("loading"), "bot",box);return;}
    let matches=catalog.filter(p=>p.hay.includes(q)||q.split(" ").filter(w=>w.length>2).some(w=>p.hay.includes(w)));
    if(budget)matches=matches.filter(p=>Number(p.price)<=budget);
    if(/watch|വാച്ച/.test(q))matches=matches.filter(p=>/watch|വാച്ച/.test(p.hay));
    if(/shirt|t shirt|tee|ഷർട്ട്/.test(q))matches=matches.filter(p=>/shirt|tee|ഷർട്ട്/.test(p.hay));
    if(/shoe|shoes|footwear|ഷൂ/.test(q))matches=matches.filter(p=>/shoe|footwear|ഷൂ/.test(p.hay));
    if(/sunglass|glasses|eyewear/.test(q))matches=matches.filter(p=>/sunglass|glass|eyewear/.test(p.hay));
    matches=matches.filter(p=>!p.is_sold_out).sort((a,b)=>Number(a.price)-Number(b.price));
    if(budget)addMessage(tr("budget").replace("{budget}",budget.toLocaleString("en-IN")),"bot",box);
    else addMessage(tr("matches"),"bot",box);
    showProducts(matches,box);
  }
  function addWhatsApp(box){const a=el("a","mivqo-ai-chip",tr("whatsapp"));a.href="https://wa.me/"+WA;a.target="_blank";a.rel="noopener";box.appendChild(a);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();