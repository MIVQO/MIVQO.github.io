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
    en: {subtitle:"Your shopping helper · No login needed",placeholder:"Ask about products, price, COD...",send:"Send",note:"Shopping helper · Answers use MIVQO product and policy information.",welcome:"Hi! 👋 I’m the MIVQO Shopping Assistant. I can help you find products and suggest options within your budget.",prompts:["Show under ₹500","Men's watches","Is COD available?","Return policy"],noMatch:"I couldn’t find a matching product. Try another product name or category.",greeting:"Hi! 😊 What are you looking for? Tell me a product name, category or budget.",returns:"MIVQO return eligibility, return days and conditions are shown on each product page. Please record a continuous unboxing video. For further help, contact WhatsApp support: +91 94967 14212.",payment:"Payment options may vary by product. Check the product page for COD / prepaid availability.",shipping:"Delivery time depends on your location and courier. Use the tracking link after your order is confirmed.",tracking:"Open the Track Order page to check your order status.",loading:"The product list is still loading. Please try again shortly.",budget:"Matching products under ₹{budget}:",matches:"Here are products matching your search:"},
    ml: {subtitle:"നിങ്ങളുടെ shopping helper · Login വേണ്ട",placeholder:"Product, price, COD എന്നിവ ചോദിക്കൂ...",send:"അയക്കുക",note:"MIVQO products, policy വിവരങ്ങൾ ഉപയോഗിച്ചുള്ള shopping helper.",welcome:"ഹായ്! 👋 ഞാൻ MIVQO Shopping Assistant ആണ്. Products കണ്ടെത്താനും budget അനുസരിച്ച് നിർദേശിക്കാനും സഹായിക്കാം.",prompts:["₹500-ന് താഴെ കാണിക്കൂ","Men's watches","COD ഉണ്ടോ?","Return policy"],noMatch:"ഈ തിരച്ചിലിന് അനുയോജ്യമായ product കണ്ടെത്താനായില്ല. വേറെ പേര് അല്ലെങ്കിൽ category ഉപയോഗിച്ച് നോക്കൂ.",greeting:"ഹായ്! 😊 എന്താണ് അന്വേഷിക്കുന്നത്? Product name, category അല്ലെങ്കിൽ budget പറയൂ.",returns:"ഓരോ product-ന്റെയും return eligibility, return days, നിബന്ധനകൾ എന്നിവ product page-ൽ കാണാം. Unboxing സമയത്ത് തുടർച്ചയായ video എടുക്കുക. സഹായത്തിന് WhatsApp: +91 94967 14212.",payment:"Payment options ഓരോ product-നും വ്യത്യാസപ്പെടാം. COD / Prepaid availability product page-ൽ പരിശോധിക്കാം.",shipping:"Delivery സമയം location-നും courier-നും അനുസരിച്ച് മാറും. Order confirm ചെയ്ത ശേഷം tracking link ഉപയോഗിച്ച് status പരിശോധിക്കാം.",tracking:"Order status പരിശോധിക്കാൻ Track Order പേജ് തുറക്കൂ.",trackLink:"Track Order തുറക്കൂ →",loading:"Product list load ചെയ്യുകയാണ്. കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.",budget:"₹{budget}-ന് താഴെയുള്ള matching products:",matches:"നിങ്ങളുടെ തിരച്ചിലിനോട് match ചെയ്യുന്ന products:",soldOut:" · Sold out",whatsapp:"WhatsApp-ൽ ബന്ധപ്പെടൂ ↗"}
  };
  const translations = {
    en:{language:"English",subtitle:"Your shopping helper · No login needed",note:"Choose a question below or contact our support team.",welcome:"Hi! 👋 I’m the MIVQO Shopping Assistant. Choose a question below and I’ll help you.",prompts:["Show products under ₹500","Men's watches","Is COD available?","Return policy","Delivery information","Track my order","Contact Support"],noMatch:"I couldn’t find a matching product. Try another question.",greeting:"Hi! 😊 Choose one of the questions below.",returns:"Return eligibility, return days and conditions are shown on each product page. Please record a continuous unboxing video.",payment:"Payment options may vary by product. Check the product page for COD / prepaid availability.",shipping:"Delivery time depends on your location and courier. Use the tracking link after your order is confirmed.",tracking:"Open the Track Order page to check your order status.",trackLink:"Track Order →",loading:"The product list is still loading. Please try again shortly.",budget:"Matching products under ₹{budget}:",matches:"Here are products matching your selection:",soldOut:" · Sold out",whatsapp:"Contact Support on WhatsApp ↗"},
    ml:{language:"മലയാളം",subtitle:"നിങ്ങളുടെ shopping helper",note:"താഴെയുള്ള ചോദ്യങ്ങളിൽ ഒന്ന് തിരഞ്ഞെടുക്കൂ അല്ലെങ്കിൽ support-നെ ബന്ധപ്പെടൂ.",welcome:"ഹായ്! 👋 ഞാൻ MIVQO Shopping Assistant ആണ്. താഴെയുള്ള ചോദ്യങ്ങളിൽ ഒന്ന് തിരഞ്ഞെടുക്കൂ.",prompts:["₹500-ന് താഴെയുള്ള products","Men's watches","COD ഉണ്ടോ?","Return policy","Delivery വിവരം","Order track ചെയ്യാം","Contact Support"],noMatch:"അനുയോജ്യമായ product കണ്ടെത്താനായില്ല.",greeting:"ഹായ്! 😊 താഴെയുള്ള ചോദ്യങ്ങളിൽ ഒന്ന് തിരഞ്ഞെടുക്കൂ.",returns:"Return eligibility, ദിവസങ്ങൾ, നിബന്ധനകൾ എന്നിവ ഓരോ product page-ലും കാണാം. Unboxing സമയത്ത് തുടർച്ചയായ video എടുക്കുക.",payment:"Payment options product അനുസരിച്ച് മാറാം. COD / prepaid വിവരം product page-ൽ പരിശോധിക്കൂ.",shipping:"Delivery സമയം നിങ്ങളുടെ സ്ഥലവും courier-ഉം അനുസരിച്ച് മാറും.",tracking:"Order status അറിയാൻ Track Order പേജ് തുറക്കൂ.",trackLink:"Track Order തുറക്കൂ →",loading:"Product list load ചെയ്യുകയാണ്. കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ.",budget:"₹{budget}-ന് താഴെയുള്ള products:",matches:"നിങ്ങൾ തിരഞ്ഞെടുത്തതിന് അനുയോജ്യമായ products:",soldOut:" · Sold out",whatsapp:"WhatsApp Support-നെ ബന്ധപ്പെടൂ ↗"},
    hi:{language:"हिन्दी",subtitle:"आपका शॉपिंग सहायक",note:"नीचे सवाल चुनें या WhatsApp सपोर्ट से संपर्क करें।",welcome:"नमस्ते! 👋 मैं MIVQO शॉपिंग असिस्टेंट हूँ। नीचे दिए गए सवालों में से चुनें।",prompts:["₹500 से कम के प्रोडक्ट","पुरुषों की घड़ियाँ","क्या COD उपलब्ध है?","रिटर्न पॉलिसी","डिलीवरी जानकारी","ऑर्डर ट्रैक करें","संपर्क सहायता"],noMatch:"आपकी पसंद से मिलता प्रोडक्ट नहीं मिला।",greeting:"नमस्ते! नीचे दिए गए सवालों में से चुनें।",returns:"रिटर्न की पात्रता और शर्तें हर प्रोडक्ट पेज पर दी गई हैं। अनबॉक्सिंग का लगातार वीडियो ज़रूर बनाएं।",payment:"COD और प्रीपेड विकल्प प्रोडक्ट के अनुसार बदलते हैं।",shipping:"डिलीवरी का समय आपके स्थान और कूरियर पर निर्भर करता है।",tracking:"ऑर्डर की स्थिति देखने के लिए Track Order खोलें।",trackLink:"Track Order खोलें →",loading:"प्रोडक्ट सूची लोड हो रही है।",budget:"₹{budget} से कम के प्रोडक्ट:",matches:"आपकी पसंद के प्रोडक्ट:",soldOut:" · स्टॉक खत्म",whatsapp:"WhatsApp सपोर्ट से संपर्क करें ↗"},
    ta:{language:"தமிழ்",subtitle:"உங்கள் ஷாப்பிங் உதவியாளர்",note:"கீழே உள்ள கேள்வியைத் தேர்வு செய்யவும் அல்லது WhatsApp ஆதரவைத் தொடர்புகொள்ளவும்.",welcome:"வணக்கம்! 👋 நான் MIVQO ஷாப்பிங் உதவியாளர். கீழே உள்ள கேள்விகளில் ஒன்றைத் தேர்ந்தெடுக்கவும்.",prompts:["₹500-க்குள் பொருட்கள்","ஆண்களுக்கான கடிகாரங்கள்","COD உள்ளதா?","திரும்பப்பெறும் கொள்கை","டெலிவரி விவரம்","ஆர்டரை கண்காணிக்க","தொடர்பு ஆதரவு"],noMatch:"பொருத்தமான பொருள் கிடைக்கவில்லை.",greeting:"வணக்கம்! கீழே உள்ள கேள்வியைத் தேர்ந்தெடுக்கவும்.",returns:"திரும்பப்பெறும் நாட்கள் மற்றும் நிபந்தனைகள் ஒவ்வொரு பொருள் பக்கத்திலும் உள்ளன. திறக்கும் போது தொடர்ச்சியான வீடியோ எடுக்கவும்.",payment:"COD / முன்பணம் செலுத்தும் வசதி பொருளைப் பொறுத்து மாறும்.",shipping:"டெலிவரி நேரம் உங்கள் இடம் மற்றும் கூரியரைப் பொறுத்தது.",tracking:"ஆர்டர் நிலையைப் பார்க்க Track Order திறக்கவும்.",trackLink:"Track Order திறக்கவும் →",loading:"பொருட்கள் பட்டியல் ஏற்றப்படுகிறது.",budget:"₹{budget}-க்குள் உள்ள பொருட்கள்:",matches:"உங்கள் தேர்வுக்கான பொருட்கள்:",soldOut:" · கையிருப்பில் இல்லை",whatsapp:"WhatsApp ஆதரவைத் தொடர்புகொள்ள ↗"},
    te:{language:"తెలుగు",subtitle:"మీ షాపింగ్ సహాయకుడు",note:"క్రింది ప్రశ్నను ఎంచుకోండి లేదా WhatsApp సపోర్ట్‌ను సంప్రదించండి.",welcome:"నమస్కారం! 👋 నేను MIVQO షాపింగ్ అసిస్టెంట్‌ని. క్రింది ప్రశ్నల్లో ఒకదాన్ని ఎంచుకోండి.",prompts:["₹500 లోపు ఉత్పత్తులు","పురుషుల వాచీలు","COD ఉందా?","రిటర్న్ పాలసీ","డెలివరీ వివరాలు","నా ఆర్డర్ ట్రాక్ చేయండి","సపోర్ట్‌ను సంప్రదించండి"],noMatch:"సరిపోలే ఉత్పత్తి కనబడలేదు.",greeting:"నమస్కారం! క్రింది ప్రశ్నను ఎంచుకోండి.",returns:"రిటర్న్ రోజులు, అర్హత మరియు షరతులు ప్రతి ఉత్పత్తి పేజీలో ఉంటాయి. అన్‌బాక్సింగ్ వీడియో తీయండి.",payment:"COD / ప్రీపెయిడ్ ఎంపికలు ఉత్పత్తిని బట్టి మారుతాయి.",shipping:"డెలివరీ సమయం మీ ప్రాంతం, కొరియర్‌పై ఆధారపడి ఉంటుంది.",tracking:"ఆర్డర్ స్థితి కోసం Track Order తెరవండి.",trackLink:"Track Order తెరవండి →",loading:"ఉత్పత్తుల జాబితా లోడ్ అవుతోంది.",budget:"₹{budget} లోపు ఉత్పత్తులు:",matches:"మీ ఎంపికకు సరిపోయే ఉత్పత్తులు:",soldOut:" · స్టాక్ లేదు",whatsapp:"WhatsApp సపోర్ట్‌ను సంప్రదించండి ↗"},
    kn:{language:"ಕನ್ನಡ",subtitle:"ನಿಮ್ಮ ಶಾಪಿಂಗ್ ಸಹಾಯಕ",note:"ಕೆಳಗಿನ ಪ್ರಶ್ನೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ WhatsApp ಬೆಂಬಲವನ್ನು ಸಂಪರ್ಕಿಸಿ.",welcome:"ನಮಸ್ಕಾರ! 👋 ನಾನು MIVQO ಶಾಪಿಂಗ್ ಸಹಾಯಕ. ಕೆಳಗಿನ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ಒಂದನ್ನು ಆಯ್ಕೆಮಾಡಿ.",prompts:["₹500 ಒಳಗಿನ ಉತ್ಪನ್ನಗಳು","ಪುರುಷರ ವಾಚ್‌ಗಳು","COD ಇದೆಯೇ?","ರಿಟರ್ನ್ ನೀತಿ","ಡೆಲಿವರಿ ಮಾಹಿತಿ","ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ","ಸಂಪರ್ಕ ಬೆಂಬಲ"],noMatch:"ಹೊಂದುವ ಉತ್ಪನ್ನ ಕಂಡುಬಂದಿಲ್ಲ.",greeting:"ನಮಸ್ಕಾರ! ಕೆಳಗಿನ ಪ್ರಶ್ನೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",returns:"ರಿಟರ್ನ್ ದಿನಗಳು ಮತ್ತು ಷರತ್ತುಗಳು ಉತ್ಪನ್ನದ ಪುಟದಲ್ಲಿವೆ. ಅನ್‌ಬಾಕ್ಸಿಂಗ್ ವೀಡಿಯೊ ತೆಗೆದುಕೊಳ್ಳಿ.",payment:"COD / ಪ್ರೀಪೇಯ್ಡ್ ಆಯ್ಕೆಗಳು ಉತ್ಪನ್ನದ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿವೆ.",shipping:"ಡೆಲಿವರಿ ಸಮಯ ನಿಮ್ಮ ಸ್ಥಳ ಮತ್ತು ಕೊರಿಯರ್ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ.",tracking:"ಆರ್ಡರ್ ಸ್ಥಿತಿಗಾಗಿ Track Order ತೆರೆಯಿರಿ.",trackLink:"Track Order ತೆರೆಯಿರಿ →",loading:"ಉತ್ಪನ್ನಗಳ ಪಟ್ಟಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ.",budget:"₹{budget} ಒಳಗಿನ ಉತ್ಪನ್ನಗಳು:",matches:"ನಿಮ್ಮ ಆಯ್ಕೆಗೆ ಹೊಂದುವ ಉತ್ಪನ್ನಗಳು:",soldOut:" · ಸ್ಟಾಕ್ ಇಲ್ಲ",whatsapp:"WhatsApp ಬೆಂಬಲ ಸಂಪರ್ಕಿಸಿ ↗"},
    bn:{language:"বাংলা",subtitle:"আপনার শপিং সহকারী",note:"নিচের প্রশ্ন বেছে নিন অথবা WhatsApp সহায়তায় যোগাযোগ করুন।",welcome:"নমস্কার! 👋 আমি MIVQO শপিং অ্যাসিস্ট্যান্ট। নিচের প্রশ্নগুলির মধ্যে একটি বেছে নিন।",prompts:["₹500-এর কম পণ্য","পুরুষদের ঘড়ি","COD আছে কি?","রিটার্ন নীতি","ডেলিভারির তথ্য","অর্ডার ট্র্যাক করুন","সাপোর্টে যোগাযোগ"],noMatch:"মিলছে এমন পণ্য পাওয়া যায়নি।",greeting:"নমস্কার! নিচের প্রশ্ন বেছে নিন।",returns:"রিটার্নের সময়সীমা ও শর্ত প্রতিটি পণ্যের পাতায় দেওয়া আছে। আনবক্সিংয়ের সময় একটানা ভিডিও করুন।",payment:"COD / প্রিপেইড সুবিধা পণ্যভেদে আলাদা।",shipping:"ডেলিভারির সময় আপনার অবস্থান ও কুরিয়ারের ওপর নির্ভর করে।",tracking:"অর্ডারের অবস্থা দেখতে Track Order খুলুন।",trackLink:"Track Order খুলুন →",loading:"পণ্যের তালিকা লোড হচ্ছে।",budget:"₹{budget}-এর কম পণ্য:",matches:"আপনার পছন্দের সঙ্গে মেলে এমন পণ্য:",soldOut:" · স্টক নেই",whatsapp:"WhatsApp সহায়তায় যোগাযোগ করুন ↗"}
  };
  const tr = key => (translations[language] && translations[language][key]) || translations.en[key] || key;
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
    const langButton=el("select","mivqo-ai-language");
    langButton.setAttribute("aria-label","Choose language");
    Object.entries(translations).forEach(([code,dict])=>{const option=el("option","",dict.language);option.value=code;option.selected=code===language;langButton.append(option);});
    langButton.addEventListener("change",()=>{language=langButton.value;localStorage.setItem("mivqo_assistant_language",language);refreshLanguage();});
    head.append(langButton);
    close.type="button";close.setAttribute("aria-label","Close assistant");head.append(avatar,copy,close);
    const messages=el("div","mivqo-ai-messages");messages.id="mivqo-ai-messages";
    const compose=el("form","mivqo-ai-compose"), input=el("input","");input.id="mivqo-ai-input";input.type="text";input.placeholder=tr("placeholder");input.autocomplete="off";input.setAttribute("aria-label","Ask MIVQO Assistant");
    const send=el("button","",tr("send"));send.id="mivqo-ai-send";send.type="submit";compose.append(input,send);
    const note=el("div","mivqo-ai-note",tr("note"));
    panel.append(head,messages,note);document.body.append(launcher,panel);
    const open=()=>{panel.classList.add("is-open");launcher.setAttribute("aria-expanded","true");input.focus();};
    const shut=()=>{panel.classList.remove("is-open");launcher.setAttribute("aria-expanded","false");launcher.focus();};
    launcher.setAttribute("aria-expanded","false");launcher.addEventListener("click",()=>panel.classList.contains("is-open")?shut():open());close.addEventListener("click",shut);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("is-open"))shut();});

    welcome(messages);
    loadCatalog();
  }
  function welcome(box){
    addMessage(tr("welcome"),"bot",box);
    const chips=el("div","mivqo-ai-chips");
    tr("prompts").forEach((q,i)=>{const b=el("button","mivqo-ai-chip",q);b.type="button";b.onclick=()=>answer(["Show products under ₹500","Men watches","COD available?","Return policy","Delivery information","Track my order","Contact Support"][i]);chips.appendChild(b);});
    box.appendChild(chips);
  }
  function refreshLanguage(){
    const box=document.getElementById("mivqo-ai-messages");if(box){box.innerHTML="";welcome(box);}
    const input=document.getElementById("mivqo-ai-input"),send=document.getElementById("mivqo-ai-send");
    const note=document.querySelector(".mivqo-ai-note"),subtitle=document.querySelector(".mivqo-ai-headcopy small"),toggle=document.querySelector(".mivqo-ai-language");
    if(input)input.placeholder=tr("placeholder");if(send)send.textContent=tr("send");
    if(note)note.textContent=tr("note");if(subtitle)subtitle.textContent=tr("subtitle");
    if(toggle)toggle.value=language;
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
    const wantsSupport=/(contact support|support|സപ്പോർട്ട്|സഹായം|संपर्क सहायता|தொடர்பு ஆதரவு|సపోర్ట్|ಸಂಪರ್ಕ ಬೆಂಬಲ|সাপোর্টে যোগাযোগ)/.test(q);
    if(wantsSupport){addMessage("Tap below to contact MIVQO Support on WhatsApp.","bot",box);addWhatsApp(box);return;}
    const policy=/(cod|cash on delivery|cash delivery|prepaid|payment|pay|പണം|ക്യാഷ്|cod available)/.test(q);
    const returns=/(return|refund|exchange|തിരിച്ചു|റിട്ടേൺ|रिटर्न|திரும்ப|రిటర్న్|ರಿಟರ್ನ್|রিটার্ন)/.test(q);
    const shipping=/(delivery|shipping|എത്തും|ഡെലിവറി|डिलीवरी|டெலிவரி|డెలివరీ|ಡೆಲಿವರಿ|ডেলিভারি)/.test(q);
    const tracking=/(track|tracking|order status|ഓർഡർ|ऑर्डर|ஆர்டர்|ఆర్డర్|ಆರ್ಡರ್|অর্ডার)/.test(q);
    const greetings=/^(hi|hello|hey|hai|ഹായ്|നമസ്കാരം|hello mivqo|नमस्ते|வணக்கம்|నమస్కారం|ನಮಸ್ಕಾರ|নমস্কার)$/.test(q);
    if(greetings){addMessage(tr("greeting"), "bot",box);return;}
    if(returns){addMessage(tr("returns"), "bot",box);addWhatsApp(box);return;}
    if(policy){addMessage(tr("payment"), "bot",box);return;}
    if(shipping){addMessage(tr("shipping"), "bot",box);return;}
    if(tracking){addMessage(tr("tracking"), "bot",box);const a=el("a","mivqo-ai-chip",tr("trackLink"));a.href=SITE+"account.html";a.style.textDecoration="none";box.appendChild(a);return;}
    if(!catalog.length){addMessage(tr("loading"), "bot",box);return;}
    const wantsBudgetOnly = !!budget && /(under|below|less than|show|products|product|₹|rupees|താഴെ|से कम|கீழ்|లోపు|ಒಳಗಿನ|কম)/i.test(question);
    const categoryWatch = /watch|വാച്ച|घड़ी|கடிகாரம்|వాచ్|ವಾಚ್|ঘড়ি/i.test(q);
    const categoryShirt = /shirt|t shirt|tee|ഷർട്ട്|शर्ट|சட்டை|షర్ట്|ಶರ್ಟ್|শার্ট/i.test(q);
    const categoryShoe = /shoe|shoes|footwear|ഷൂ|जूते|காலணி|షూ|ಶೂ|জুতা/i.test(q);
    const categoryGlass = /sunglass|glasses|eyewear|चश्मा|கண்ணாடி|కళ్లద్దాలు|ಕನ್ನಡಕ|চশমা/i.test(q);
    let matches = wantsBudgetOnly
      ? catalog.slice()
      : catalog.filter(p=>p.hay.includes(q)||q.split(" ").filter(w=>w.length>2 && !["show","under","below","less","than","products","product","men","mens"].includes(w)).some(w=>p.hay.includes(w)));
    if(budget)matches=matches.filter(p=>Number(p.price)<=budget);
    if(categoryWatch)matches=matches.filter(p=>/watch|വാച്ച/.test(p.hay));
    if(/shirt|t shirt|tee|ഷർട്ട്|शर्ट|சட்டை|షర్ట్|ಶರ್ಟ್|শার্ট/.test(q))matches=matches.filter(p=>/shirt|tee|ഷർട്ട്/.test(p.hay));
    if(categoryShoe)matches=matches.filter(p=>/shoe|footwear|ഷൂ/.test(p.hay));
    if(categoryGlass)matches=matches.filter(p=>/sunglass|glass|eyewear/.test(p.hay));
    matches=matches.filter(p=>!p.is_sold_out).sort((a,b)=>Number(a.price)-Number(b.price));
    if(budget)addMessage(tr("budget").replace("{budget}",budget.toLocaleString("en-IN")),"bot",box);
    else addMessage(tr("matches"),"bot",box);
    showProducts(matches,box);
  }
  function addWhatsApp(box){const a=el("a","mivqo-ai-chip","Contact Support");a.href="https://api.whatsapp.com/send?phone="+WA+"&text="+encodeURIComponent("Hi MIVQO, I need help with my order or product. Please assist me.");a.target="_blank";a.rel="noopener";box.appendChild(a);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();