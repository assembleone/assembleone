/* FittersIQ AI Helper — shared by Studio and Mobile.
   v1: matches questions against a FittersIQ-specific knowledge base (no external AI call yet —
   that needs a Cloud Function once the Firebase project is on the Blaze plan). Behaviour matches
   the FittersIQ AI Helper spec: short answers, screen-aware, Watch Video / Contact Support escalation.
*/
(function(){
  const KB = [
    {id:"what-is-fittersiq", tags:["*"], k:["what is fittersiq","what does fittersiq do","purpose"],
      q:"What is FittersIQ?", a:"FittersIQ shows you on the drawing exactly where each panel goes. Think of a fitting job as one giant jigsaw puzzle — FittersIQ helps identify the pieces and shows where they belong. It doesn't replace your CAD software or tell a fitter how to fit furniture."},

    {id:"screenshot-workflow", tags:["studio-mark"], k:["screenshot","drag drawing","upload drawing","import design","cad"],
      q:"How do I get my design into Studio?", a:"Design the furniture in your usual CAD software (e.g. SketchUp). Once approved, take a screenshot of the finished design and drag it straight into the Studio drawing area. There's no separate upload step needed."},

    {id:"identify-panel", tags:["studio-mark"], k:["click panel","identify panel","circle","mark panel","panel type"],
      q:"How do I mark a panel on the drawing?", a:"Click the panel you want to identify on the drawing — a circle appears there, linking the drawing to the physical panel. Choose the panel type (Side, Top, Bottom, Shelf, Back, Drawer Front...), enter measurements, material and edging, then Save and Next Panel."},

    {id:"move-marker", tags:["studio-mark"], k:["move circle","wrong position","marker wrong","move marker"],
      q:"The circle is on the wrong part of the drawing — do I start over?", a:"No. Click the circle and drag it to the correct position. No need to recreate the panel just because the marker was misplaced."},

    {id:"grain-direction", tags:["studio-mark"], k:["grain","with grain","which measurement first","direction"],
      q:"Which measurement is the grain direction?", a:"The first measurement is always with the grain. For example, on a 2400 × 600 mm wood-effect panel, the 2400 direction follows the grain. If the grain needs to run the other way, reverse the measurements."},

    {id:"edging", tags:["studio-mark"], k:["edging","edge banding","which edges"],
      q:"What is edging?", a:"Edging covers exposed chipboard edges on melamine/laminated panels — e.g. the front edge of a shelf. Select which edges need it. It's optional since not every panel needs an edged side."},

    {id:"required-fields", tags:["studio-mark","studio-parts"], k:["required","material required","cant save panel","panel information needed"],
      q:"What does a panel need before it can pass Panel Check?", a:"A panel type, measurements and a material are required. Edging can be left empty since not every panel needs it."},

    {id:"identical-panels", tags:["studio-mark"], k:["identical panels","same panel","copy panel","duplicate panel"],
      q:"Multiple panels are identical — do I re-enter everything?", a:"No. Finish the first panel normally, then before Save and Next, click the other identical panels on the drawing. FittersIQ applies the same measurements, material and details to all of them — each still keeps its own position and identity."},

    {id:"edit-saved-panel", tags:["studio-parts","studio-cutting"], k:["edit panel","change measurement","fix mistake","correct panel"],
      q:"How do I fix a panel I already saved?", a:"Go to the Cutting List, find the panel and choose Edit — it takes you back to the drawing and panel information to correct it. If the Cutting List has already gone to the supplier, this won't change what they've received; contact the supplier directly for an already-submitted order."},

    {id:"panel-check-purpose", tags:["studio-parts"], k:["panel check","what does tick mean","panel check purpose"],
      q:"What is Panel Check for?", a:"It's a guide to help reduce mistakes — it shows the panel types you'd normally expect (Side, Top, Bottom, Back, Shelf, Drawer Front...) so you can spot anything forgotten. It can't guarantee the furniture design itself is correct."},

    {id:"hardware-list", tags:["studio-parts"], k:["hardware","hardware list","screws","led lights"],
      q:"What is the Hardware list?", a:"It's a shopping list for the job — things like LED lights, screws and other fittings needed for installation, so they can be prepared or ordered ahead of time."},

    {id:"cutting-list-vs-panel-check", tags:["studio-parts","studio-cutting"], k:["cutting list vs panel check","difference panel check cutting list"],
      q:"What's the difference between Panel Check and the Cutting List?", a:"Panel Check is the guide used to help reduce mistakes. The Cutting List is the actual production information that goes to your supplier. You create the Cutting List from Panel Check using Send to Supplier."},

    {id:"send-to-supplier", tags:["studio-cutting"], k:["send to supplier","cutting list file","export cutting list"],
      q:"How do I send the job to my supplier?", a:"From Panel Check, use Send to Supplier — FittersIQ creates the Cutting List as a file. Send that file to your supplier using your normal method (e.g. email). FittersIQ doesn't control that communication."},

    {id:"supplier-info", tags:["studio-cutting"], k:["what does supplier see","supplier information","qr labels"],
      q:"What information does the supplier get?", a:"For each panel: measurements, name, panel number, job, material, and edging details where relevant. Suppliers normally print and apply the QR labels themselves."},

    {id:"mistake-after-sent", tags:["studio-cutting"], k:["mistake after sending","wrong measurement sent","already manufactured"],
      q:"I found a mistake after sending the Cutting List — can FittersIQ fix it?", a:"Not automatically — FittersIQ can't protect against measurements entered incorrectly. Contact your supplier as quickly as possible to ask if it can still be changed. If it's already manufactured, that has to go through your normal supplier process."},

    {id:"site-job-start", tags:["mobile-projects"], k:["start site job","new job mobile","site job"],
      q:"How do I start a new measuring job?", a:"Start in Site Job: enter the customer details, record the room and floor, and note access info (e.g. a lift) — useful for quotations. Then move on to Measuring."},

    {id:"measuring", tags:["mobile-measure"], k:["measuring","wall to wall","floor to ceiling","depth","main photo"],
      q:"How does Measuring work?", a:"Take the main photograph, then record wall to wall, floor to ceiling, and depth. You can add extra photos, notes, and additional measurements (sockets, obstacles, etc.). It's a guide, not a full survey course."},

    {id:"send-to-studio", tags:["mobile-measure","mobile-projects"], k:["send to studio","finish measuring","job sent"],
      q:"How do I send the job back to Studio?", a:"When you're finished measuring, send the Site Job — the app confirms it's been sent. It's worth taking a screenshot of your key measurements as your own backup before leaving site."},

    {id:"customer-library", tags:["studio-jobs"], k:["customer library","old jobs","find old job","previous customer"],
      q:"Where do old customers and jobs live?", a:"In the Customer Library on the Studio front page. If a customer has another job later, it stays under the same customer — name separate work with a Room Name or simple job name like Wardrobe 1, Wardrobe 2. You can reopen a completed job any time, even months or years later, to retrieve the original measurements and materials."},

    {id:"locked-job", tags:["studio-jobs","studio-cutting"], k:["locked job","design change after sent","update sent job"],
      q:"Can I change a job after it's been sent to Mobile?", a:"Once a design is approved, the Cutting List sent and the job sent to Mobile, treat that version as locked. A design change shouldn't silently update the old Mobile job — create the revised design and Cutting List, then send the updated job properly."},

    {id:"qr-scan", tags:["mobile-scan"], k:["scan qr","qr code","scan panel"],
      q:"What happens when I scan a QR code?", a:"Mobile highlights the panel location on the design guide and shows the panel name and measurements — useful if something's missing or damaged. You don't need to scan every panel, only when it's useful."},

    {id:"damaged-qr", tags:["mobile-scan"], k:["qr wont scan","damaged qr","qr not working","manual entry"],
      q:"The QR code won't scan — what do I do?", a:"Every QR sticker has a panel number printed underneath. Enter that number manually and FittersIQ behaves exactly as if it had scanned. If the whole sticker is missing, measure the panel and compare against the Cutting List to identify it. Don't waste time repeatedly trying to scan a damaged code."},

    {id:"wrong-room", tags:["mobile-scan"], k:["wrong room","which room","scan before choosing room"],
      q:"Do I need to choose the room before scanning?", a:"No — scanning identifies the correct customer, job, room and panel automatically. If a panel's been mixed into the wrong room, Mobile makes the correct location obvious. If it belongs to a different job or customer entirely, FittersIQ warns you."},

    {id:"delivery-check", tags:["mobile-scan","mobile-install"], k:["delivery check","panels arrived","check delivery"],
      q:"Should I check panels when they arrive on site?", a:"It's optional — an experienced fitter can just start fitting. If you do scan through them, it's a second check to catch anything missing early. A completed check just means all panels are accounted for — it does not mean the job is installed."},

    {id:"panel-statuses", tags:["mobile-install"], k:["on site","missing","damaged","installed","panel status"],
      q:"What do the panel statuses mean?", a:"On Site = accounted for on site. Missing = not found. Damaged = found but damaged. Installed = actually fitted. On Site and Installed are different things — a panel can be Damaged and later still get Installed if it's still usable. You can undo a status if you mark something by mistake."},

    {id:"missing-panel", tags:["mobile-install"], k:["missing panel","panel not found","cant find panel"],
      q:"I can't find a panel — what should I do?", a:"Mark it Missing so the problem is caught early. If you're a one-person business, contact your supplier directly. In a larger company, Studio can see the missing panel so the office can deal with the supplier — FittersIQ doesn't message suppliers automatically."},

    {id:"damaged-panel", tags:["mobile-install"], k:["damaged panel","panel broken","report damage"],
      q:"A panel arrived damaged — what do I do?", a:"Mark it Damaged, add one or more photos, and a note if useful. That shows up in Studio for a larger company. Nothing is sent to the supplier automatically — you or the office decide what to do. If it's still usable, just use it and mark it Installed."},

    {id:"fitting-order", tags:["mobile-install"], k:["fitting order","which panel first","start day"],
      q:"Do I have to fit panels in a specific order?", a:"No — FittersIQ never forces a fitting sequence. You can scan the top first even if you plan to fit a side first. There's no Start Day / Stop Day requirement — close Mobile at the end of the day and pick the same job up again tomorrow."},

    {id:"finish-job", tags:["mobile-install","mobile-bom"], k:["finish job","complete job","job finished"],
      q:"How do I finish a job?", a:"Use Finish Job. It won't force you through a long checklist — you can optionally take finished photographs, which become part of the permanent customer record when the job returns to Studio."},

    {id:"offline", tags:["mobile-measure","mobile-scan"], k:["offline","no internet","no signal"],
      q:"Does FittersIQ work without internet on site?", a:"A job already loaded on the phone should still show the design guide and panel information offline. When your connection returns, it syncs. (QR scanning offline still needs to be confirmed working on your device.)"},

    {id:"device-account", tags:["*"], k:["change phone","new device","licence","account device"],
      q:"I'm changing phones — do I lose my jobs?", a:"No — customer information and jobs belong to your FittersIQ account, not the device. Sign in on the new phone and your information returns. If your package allows one active Mobile user, only one phone uses that licence at a time, but changing phones doesn't mean buying another one."},

    {id:"login-trouble", tags:["*"], k:["cant login","login problem","sign in not working","wont send"],
      q:"I'm having login or send problems — what should I check?", a:"Check the obvious things first: internet connection, and that your licence/access is valid. If those are both fine and it still doesn't work, this is likely a FittersIQ bug — use Contact FittersIQ Support rather than trying more troubleshooting."},

    {id:"old-version", tags:["*"], k:["old version","update app","new version available"],
      q:"How do I know if I'm on an old version?", a:"If you seem to be running an older Studio or Mobile version, the simplest fix is to refresh/reload the page to pick up the latest version — try that before anything else."},

    {id:"panel-plan", tags:["studio-plan","studio-mark"], k:["panel plan","project check","plan the panels","carcass"],
      q:"What is Panel Plan?", a:"Panel Plan is where you say what furniture is going in, before or while you mark the drawing. FittersIQ then knows which panels to expect, and Panel Check shows what is found and what is still missing. Open it from the Drawing page."},

    {id:"quote-builder", tags:["studio-quote"], k:["quote builder","estimator","make a quote","price a job"],
      q:"What is the Quote Builder?", a:"The Quote Builder works out the price of a job: materials, markup, labour, tax and profit. Open it from the left side of Studio."},

    {id:"contact-support", tags:["*"], k:["contact support","talk to a person","human help","real person"],
      q:"How do I reach a real person?", a:"Use Contact FittersIQ Support below. It automatically includes useful context — your company, the screen you're on, and this conversation — so you don't have to explain everything again."}
  ];

  const SCREEN_LABELS = {
    "studio-jobs":"Studio → Jobs", "studio-mark":"Studio → Drawing Area", "studio-parts":"Studio → Panel Check",
    "studio-cutting":"Studio → Cutting List", "studio-qr":"Studio → QR and Scan", "studio-bom":"Studio → Finish Job",
    "studio-plan":"Studio → Panel Plan", "studio-quote":"Studio → Quote Builder", "studio-site":"Studio → Site", "studio-phone":"Studio → Phone", "studio-customers":"Studio → Customers", "studio-customerCard":"Studio → Customers", "studio-academy":"Studio → Academy",
    "mobile-projects":"Mobile → Site Job", "mobile-measure":"Mobile → Measuring", "mobile-drawings":"Mobile → Room Guide",
    "mobile-scan":"Mobile → QR Scan", "mobile-install":"Mobile → Panel Check", "mobile-bom":"Mobile → Finish Job"
  };

  function readGlobalScreen(){
    // Studio/Mobile declare `let state` at top level of a classic script, which
    // creates a global lexical binding, not a window property - so it must be
    // read as a bare identifier (inside try/catch, since it may not exist at all).
    try { return (0, eval)("typeof state!=='undefined' && state ? state.screen : ''"); }
    catch(e){ return ""; }
  }

  function currentContext(){
    const app = window.FIQ_HELP_APP || "studio";
    let screen = readGlobalScreen() || "";
    if(app==="studio"){   // these two open on top of the page underneath
      if(document.getElementById("fiqxEst")) screen = "quote";
      else if(document.querySelector("#fiqpc.open")) screen = "plan";
    }
    const key = `${app}-${screen}`;
    return { key, label: SCREEN_LABELS[key] || (app==="studio"?"Studio":"Mobile") };
  }

  function search(query, ctxKey){
    const q = String(query||"").toLowerCase().trim();
    if(!q) return [];
    const words = q.split(/\s+/).filter(w=>w.length>2);
    const scored = KB.map(entry=>{
      let keywordScore = 0;
      const hay = (entry.q + " " + entry.k.join(" ")).toLowerCase();
      words.forEach(w=>{ if(hay.includes(w)) keywordScore += 2; });
      entry.k.forEach(phrase=>{ if(q.includes(phrase)) keywordScore += 5; });
      // Screen context only ever breaks ties between entries that already matched
      // on real content - it must never be the sole reason something "matches".
      let score = keywordScore;
      if(keywordScore>0){
        if(entry.tags.includes(ctxKey)) score += 3;
        if(entry.tags.includes("*")) score += 0.5;
      }
      return {entry, score};
    }).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score);
    return scored.slice(0,3).map(x=>x.entry);
  }

  function el(tag, cls, html){ const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }

  // ---- The training video of the page you are on (31 Dec 2026, Mads: "a help button that takes us straight to the video") ----
  // Which video belongs to which page: the Academy's upload form asks "Help button for which page?" and puts that page's name at the start of the
  // lesson's title ("Drawing: How to mark your panels"). So a new video switches its own button on, with no new release. Two or more videos for the
  // same page are shown as 1, 2, 3 in the order of their lesson numbers. The same names stand in HELP_PAGES in academy/members/account.js.
  // Only lessons in a published course ticked "Included with FittersIQ" and shown in this app count, because every customer can watch those.
  // The Academy server is asked only after somebody presses a video button: the first signed-in call gives a company one of the free founding places.
  const PAGE_NAMES = { jobs:"Home", mark:"Drawing", next:"Next drawing", plan:"Panel Plan", parts:"Panel Check", qr:"QR and Scan", quote:"Quote Builder", cutting:"Cutting List", "m-measure":"Phone measuring", "m-scan":"Phone scanning" };
  const FIRST_KNOWN = ["jobs","mark","next","plan","parts","qr","quote","cutting","m-measure"];   // pages whose video is published already, for people who have never opened the Academy (their list is not known yet)
  const WORDS = {
    en:["Watch the video for this page","No video for this page yet.","All training videos","Close","Opening the video…","The video needs an internet connection. Your work is not affected.","The video could not be opened just now. Please try again in a moment.","Try again","Help","Video"],
    es:["Ver el vídeo de esta página","Todavía no hay vídeo para esta página.","Todos los vídeos de formación","Cerrar","Abriendo el vídeo…","El vídeo necesita conexión a internet. Tu trabajo no se ve afectado.","No se ha podido abrir el vídeo ahora. Inténtalo de nuevo en un momento.","Intentar de nuevo","Ayuda","Vídeo"],
    fr:["Voir la vidéo de cette page","Pas encore de vidéo pour cette page.","Toutes les vidéos de formation","Fermer","Ouverture de la vidéo…","La vidéo a besoin d'une connexion internet. Ton travail n'est pas affecté.","La vidéo n'a pas pu s'ouvrir. Réessaie dans un instant.","Réessayer","Aide","Vidéo"],
    de:["Video zu dieser Seite ansehen","Noch kein Video zu dieser Seite.","Alle Schulungsvideos","Schließen","Video wird geöffnet…","Das Video braucht eine Internetverbindung. Deine Arbeit ist nicht betroffen.","Das Video konnte gerade nicht geöffnet werden. Bitte versuche es gleich noch einmal.","Erneut versuchen","Hilfe","Video"],
    da:["Se videoen til denne side","Der er ingen video til denne side endnu.","Alle træningsvideoer","Luk","Åbner videoen…","Videoen kræver internetforbindelse. Dit arbejde er ikke påvirket.","Videoen kunne ikke åbnes lige nu. Prøv igen om et øjeblik.","Prøv igen","Hjælp","Video"],
    ro:["Vezi videoclipul pentru această pagină","Încă nu există un videoclip pentru această pagină.","Toate videoclipurile de instruire","Închide","Se deschide videoclipul…","Videoclipul are nevoie de internet. Munca ta nu este afectată.","Videoclipul nu a putut fi deschis acum. Încearcă din nou imediat.","Încearcă din nou","Ajutor","Video"],
    it:["Guarda il video di questa pagina","Non c'è ancora un video per questa pagina.","Tutti i video di formazione","Chiudi","Apertura del video…","Il video ha bisogno di una connessione internet. Il tuo lavoro non è interessato.","Non è stato possibile aprire il video. Riprova tra un momento.","Riprova","Aiuto","Video"],
    pt:["Ver o vídeo desta página","Ainda não há vídeo para esta página.","Todos os vídeos de formação","Fechar","A abrir o vídeo…","O vídeo precisa de ligação à internet. O teu trabalho não é afetado.","Não foi possível abrir o vídeo agora. Tenta novamente daqui a pouco.","Tentar novamente","Ajuda","Vídeo"],
    nl:["Bekijk de video van deze pagina","Nog geen video voor deze pagina.","Alle trainingsvideo's","Sluiten","Video wordt geopend…","De video heeft internet nodig. Je werk blijft gewoon staan.","De video kon nu niet worden geopend. Probeer het zo opnieuw.","Opnieuw proberen","Hulp","Video"],
    pl:["Obejrzyj film do tej strony","Nie ma jeszcze filmu do tej strony.","Wszystkie filmy szkoleniowe","Zamknij","Otwieranie filmu…","Film wymaga połączenia z internetem. Twoja praca jest bezpieczna.","Nie udało się teraz otworzyć filmu. Spróbuj ponownie za chwilę.","Spróbuj ponownie","Pomoc","Film"]
  };
  const W = i => { let l="en"; try{ l=localStorage.getItem("assembleone_mobile_lang")||"en"; }catch(e){} return (WORDS[l]||WORDS.en)[i]; };
  // First time in Studio (Mads, 2 Jan 2027): big letters and an arrow point at the Home video, which then sits under the house icon. Gone once the video
  // was pressed, the x was pressed, or a job has its first panel.
  const FIRST = {
    en:["New here?","Watch this video first"],es:["¿Es tu primera vez?","Mira primero este vídeo"],fr:["Première visite ?","Regarde d'abord cette vidéo"],de:["Neu hier?","Schau zuerst dieses Video"],da:["Ny her?","Se denne video først"],
    ro:["Ești nou aici?","Vezi mai întâi acest videoclip"],it:["È la prima volta?","Guarda prima questo video"],pt:["É a primeira vez?","Vê primeiro este vídeo"],nl:["Nieuw hier?","Bekijk eerst deze video"],pl:["Pierwszy raz tutaj?","Najpierw obejrzyj ten film"]
  };
  const firstKey = () => "fiq_home_video_seen_"+myUid();
  const firstDone = () => { try{ localStorage.setItem(firstKey(),"1"); }catch(e){} };
  function isFirstTime(){
    try{
      if(!myUid()||localStorage.getItem(firstKey())) return false;
      const st=(0,eval)("typeof state!=='undefined'?state:null"); if(!st||!Array.isArray(st.projects)) return false;
      if(st.projects.some(p=>(p.cabinets||[]).some(c=>(c.parts||[]).length))){ firstDone(); return false; }
      return true;
    }catch(e){ return false; }
  }
  function paintFirst(on, side, icon){
    let b=document.getElementById("fiqFirst"); const screen=document.getElementById("screen-jobs");
    if(!on||!screen){ if(b) b.remove(); return; }
    let l="en"; try{ l=localStorage.getItem("assembleone_mobile_lang")||"en"; }catch(e){} const w=FIRST[l]||FIRST.en;
    if(!b){ b=el("div","fiq-first"); b.id="fiqFirst"; b.innerHTML='<button type="button" class="fiq-first-go"><span class="fiq-first-arrow" aria-hidden="true"></span><span><b></b><strong></strong></span></button><button type="button" class="fiq-first-x">×</button>';
      b.querySelector(".fiq-first-go").onclick=()=>playForPage(); b.querySelector(".fiq-first-x").onclick=()=>{ firstDone(); paint(); }; }
    if(b.dataset.l!==l){ b.dataset.l=l; b.querySelector("b").textContent=w[0]; b.querySelector("strong").textContent=w[1]; b.querySelector(".fiq-first-x").setAttribute("aria-label",W(3)); }
    b.classList.toggle("fiq-first-plain",!icon); if(screen.firstElementChild!==b) screen.prepend(b);
  }
  const appName = () => window.FIQ_HELP_APP==="mobile" ? "mobile" : "studio";
  let lessons = null, lessonsFor = "", readAt = 0, player = null;

  function myUid(){ const u=window.fiqAuth&&window.fiqAuth.currentUser; return u?u.uid:""; }
  function fromServerList(d){
    const out=[]; ((d&&d.courses)||[]).forEach(c=>(c.lessons||[]).forEach(l=>{
      if(l.hasVideo||/^(youtube|vimeo|link)$/.test(l.source||"")) out.push(Object.assign({},l,{courseId:c.id}));
    })); return out;
  }
  // The list, without asking the Academy server: what this person's Academy page remembered, then (for members) the published lessons themselves.
  function knownLessons(){
    const uid=myUid(); if(!uid) return null;
    if(lessonsFor!==uid){ lessons=null; lessonsFor=uid; readAt=0; }
    if(!lessons){ try{ const d=JSON.parse(localStorage.getItem("fiq_academy_list_"+appName()+"_"+uid)||"null"); if(d&&Array.isArray(d.courses)) lessons=fromServerList(d); }catch(e){} }
    return lessons;
  }
  async function refreshLessons(){
    const uid=myUid(), f=window.fiqAuthFns, db=window.fiqFirestore;
    if(!uid||!f||!f.getDocs||!f.query||!f.where||!db||navigator.onLine===false||(lessonsFor===uid&&readAt&&Date.now()-readAt<600000)) return;
    knownLessons(); readAt=Date.now();
    try{
      const pub=ref=>f.getDocs(f.query(ref,f.where("status","==","published")));
      const cs=(await pub(f.collection(db,"academyCourses"))).docs.map(d=>Object.assign({},d.data(),{id:d.id})).filter(c=>c.included===true).sort((a,b)=>(a.order||0)-(b.order||0));
      const out=[];
      for(const c of cs) (await pub(f.collection(db,"academyCourses",c.id,"lessons"))).docs.map(d=>Object.assign({},d.data(),{id:d.id})).sort((a,b)=>(a.number||0)-(b.number||0)).forEach(l=>{
        if((l.app==="both"||l.app===appName())&&(l.videoPath||/^(youtube|vimeo|link)$/.test(l.source||""))) out.push(Object.assign(l,{courseId:c.id,hasVideo:!!l.videoPath,hasSubtitle:!!l.subtitlePath}));
      });
      if(myUid()===uid){ lessons=out; paint(); }
    }catch(e){ /* not an Academy member yet: the button then asks the server when it is pressed */ }
  }
  // The measurements card and the Start here window lie over the page: there the Home video ("Where did my job go?") is the one that helps.
  const cardOpen = () => { const m=document.getElementById("siteRoomDetailsModal"); return !!m&&m.classList.contains("open"); };
  const startOpen = () => !!document.getElementById("newProjectLanding");
  const nextSheet = () => document.querySelector(".fiq-nx-sheet");   // "What are you drawing next?" has a video of its own, so the Drawing icon keeps one (Mads, 31 Dec 2026)
  function topicKey(){
    const c=currentContext(), s=c.key.slice(c.key.indexOf("-")+1);
    if(appName()==="studio") return cardOpen()||startOpen() ? "jobs" : nextSheet() ? "next" : s;
    if(["measure","newSiteJob","siteVisitSummary","sentToStudio"].includes(s)) return "m-measure";
    if(s==="scan"||s==="install") return "m-scan";
    if(s==="projects"){ try{ if((0,eval)("typeof projectsListMode!=='undefined' && projectsListMode")==="site") return "m-measure"; }catch(e){} }
    return "m-"+s;
  }
  const isFor = (title, topic) => { const t=String(title||"").trim().toLowerCase(), n=PAGE_NAMES[topic].toLowerCase(); return t===n||t.startsWith(n+":")||(topic==="m-measure"&&/^measuring up\b/.test(t)); };   // "measuring up with FittersIQ" was there before the names
  const shortTitle = (title, topic) => { const t=String(title||"").trim(), n=PAGE_NAMES[topic]; return t.toLowerCase().startsWith(n.toLowerCase()+":") ? (t.slice(n.length+1).trim()||n) : t; };
  function videoState(){
    const topic=topicKey(), list=knownLessons();
    if(!PAGE_NAMES[topic]) return {topic, show:false, videos:[]};
    const videos=(list||[]).filter(l=>isFor(l.title,topic));
    return {topic, videos, show:list?videos.length>0:FIRST_KNOWN.includes(topic)};
  }

  function openAcademyVideos(){
    closePlayer();
    document.querySelectorAll(".fiq-help-panel.open").forEach(p=>p.classList.remove("open"));
    if(appName()==="mobile"){ if(window.fiqOpenAcademy) window.fiqOpenAcademy(); }
    else if(typeof window.show==="function") window.show("academy");
  }
  function closePlayer(){ if(!player) return; const p=player; player=null; p.remove(); document.removeEventListener("keydown",escClose,true); }
  function escClose(e){ if(e.key==="Escape"){ e.stopPropagation(); e.preventDefault(); closePlayer(); } }
  async function playForPage(){
    const v=videoState(); let now=0, turn=0; closePlayer(); if(v.topic==="jobs"&&appName()==="studio"){ firstDone(); paint(); }
    const box=el("div","fiq-hv"); box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-label",W(8));
    box.innerHTML='<div class="fiq-hv-win"><div class="fiq-hv-top"><strong></strong><button type="button" class="fiq-hv-x"></button></div><div class="fiq-hv-steps" hidden></div><div class="fiq-hv-body"></div><button type="button" class="fiq-hv-more"></button></div>';
    const title=box.querySelector("strong"), body=box.querySelector(".fiq-hv-body"), x=box.querySelector(".fiq-hv-x"), more=box.querySelector(".fiq-hv-more");
    const steps=box.querySelector(".fiq-hv-steps");
    const heading=()=>{ title.textContent=v.videos.length?shortTitle(v.videos[now].title,v.topic):W(8); steps.hidden=v.videos.length<2; steps.innerHTML=""; if(v.videos.length>1) v.videos.forEach((l,i)=>{ const b=el("button",i===now?"on":""); b.type="button"; b.textContent=(i+1)+". "+shortTitle(l.title,v.topic); b.onclick=()=>{ now=i; heading(); load(0,0); }; steps.appendChild(b); }); }; x.textContent="× "+W(3); more.textContent=W(2);
    x.onclick=closePlayer; more.onclick=openAcademyVideos; box.onclick=e=>{ if(e.target===box) closePlayer(); };
    document.body.appendChild(box); player=box; document.addEventListener("keydown",escClose,true); x.focus();
    const open=()=>player===box; heading();
    const say=(text,again)=>{ if(!open()) return; body.innerHTML=""; body.appendChild(el("p","fiq-hv-say")).textContent=text; if(again){ const b=el("button","fiq-hv-again"); b.type="button"; b.textContent=W(7); b.onclick=again; body.appendChild(b); } };
    async function load(resume,tries){
      const mine=++turn, still=()=>open()&&mine===turn;
      if(navigator.onLine===false) return say(W(5),()=>load(resume,0));
      if(!resume) say(W(4));
      try{
        const m=await import("/academy/members/included-view.js"), call=m.appCaller(window.fiqAuth);
        if(!v.videos.length){
          const d=await call("academyIncluded",{app:appName()}); lessons=fromServerList(d); lessonsFor=myUid();
          try{ localStorage.setItem("fiq_academy_list_"+appName()+"_"+myUid(),JSON.stringify(d)); }catch(e){}
          v.videos=videoState().videos; if(player!==box) return; heading(); paint();
        }
        const l=v.videos[now];
        if(!still()) return;
        if(!l) return say(W(1));
        if(!l.hasVideo){
          const o=await import("/academy/members/video.js"); if(!still()) return;
          body.innerHTML=o.outsidePlayer(l)+o.creditLine(l); o.wirePlayers(body); return;
        }
        const ask=kind=>call("academyLessonUrl",{courseId:l.courseId,lessonId:l.id,kind});
        const [link,sub]=await Promise.all([ask("video"), l.hasSubtitle?ask("subtitle").catch(()=>null):null]);
        if(!still()) return;
        const vid=document.createElement("video"); vid.controls=true; vid.playsInline=true; vid.autoplay=true; vid.src=link.url;
        if(sub){ const t=document.createElement("track"); t.kind="subtitles"; t.label="Subtitles"; t.srclang="en"; t.src=sub.url; vid.appendChild(t); }
        if(resume) vid.addEventListener("loadedmetadata",()=>{ vid.currentTime=resume; },{once:true});
        vid.addEventListener("error",()=>{ if(!still()||!vid.isConnected) return; if(tries<1) load(vid.currentTime||0,tries+1); else say(W(6),()=>load(0,0)); });   // an old link: get a new one once
        body.innerHTML=""; body.appendChild(vid); const pl=vid.play(); if(pl) pl.catch(()=>{});
      }catch(e){
        if(!still()) return;
        if(e&&e.code==="permission-denied"&&e.message) return say(e.message);
        say(e&&e.code==="offline"?W(5):W(6),()=>load(0,0));
      }
    }
    load(0,0);
  }

  // The button itself. Studio: small, under the icon of the page you are on (Mads, 31 Dec 2026). Panel Plan and Quote Builder open over the whole page,
  // so there it sits in the bottom corner. Mobile: under the top bar, when measuring a job and when scanning and sorting the panels.
  function place(id, cls, on, put, word){
    let b=document.getElementById(id);
    if(!on){ if(b) b.hidden=true; return; }
    if(!b){ b=el("button",cls); b.id=id; b.type="button"; b.title=W(0); b.setAttribute("aria-label",W(0)); b.onclick=e=>{ e.stopPropagation(); playForPage(); }; }
    const text="▶ "+W(word||8); if(b.textContent!==text){ b.textContent=text; b.title=W(0); b.setAttribute("aria-label",W(0)); }
    b.hidden=false; put(b);
  }
  function paint(){
    const v=videoState(), on=!!myUid()&&v.show, big=v.topic==="plan"||v.topic==="quote";
    if(appName()==="mobile"){
      const h=document.querySelector("header.fitters-header");
      place("fiqHelpPhone","fiq-hv-phone",on&&!!h,b=>{ if(!b.isConnected) h.insertAdjacentElement("afterend",b); });
      document.body.classList.toggle("fiq-hv-on",on);   // the small grey "? Help" tips step aside where there is a video
      return;
    }
    const side=document.querySelector(".app>.sidebar"), icon=side&&side.querySelector('.nav-btn[data-screen="'+v.topic+'"]');
    // Home: under the house icon like every other page (Mads, 2 Jan 2027), in the Start here box only where there is no icon bar; also at the top of the measurements card
    const home=v.topic==="jobs", start=document.getElementById("newJobBtn"), card=cardOpen(), x=document.getElementById("siteRoomDetailsClose");
    const atHome=on&&home&&!card&&!startOpen()&&!!start&&!!start.offsetHeight, first=atHome&&isFirstTime(), beside=atHome&&!!icon&&!!icon.offsetHeight&&side.offsetWidth<innerWidth/3&&side.offsetHeight>side.offsetWidth; paintFirst(first,side,beside);
    place("fiqHelpStart","fiq-hv-pill fiq-hv-start",on&&home&&!beside&&!card&&!startOpen()&&!!start&&!!start.offsetHeight,b=>{ const h=start.parentElement; if(b.parentElement!==h){ h.style.position="relative"; h.appendChild(b); } start.classList.add("fiq-hv-room"); const right=(h.clientWidth-start.offsetLeft-start.offsetWidth+12)+"px", top=(start.offsetTop+start.offsetHeight-46)+"px"; if(b.style.right!==right) b.style.right=right; if(b.style.top!==top) b.style.top=top; },9);
    if(start) start.classList.toggle("fiq-hv-room",on&&home&&!beside);   // its own strip at the bottom of the box, so it never covers the picture, the words or the arrow
    place("fiqHelpCard","fiq-hv-card",on&&card&&!!x,b=>{ if(b.nextElementSibling!==x) x.insertAdjacentElement("beforebegin",b); },9);
    place("fiqHelpSide","fiq-hv-side",on&&!big&&(!home||beside)&&!!icon&&!!icon.offsetHeight,b=>{ if(b.parentElement!==side) side.appendChild(b); const top=(icon.offsetTop+icon.offsetHeight+3)+"px", left=(icon.offsetLeft+icon.offsetWidth/2)+"px"; if(b.style.top!==top) b.style.top=top; if(b.style.left!==left) b.style.left=left; },beside?9:8);
    const nx=nextSheet(); place("fiqHelpNext","fiq-hv-pill fiq-hv-next",on&&v.topic==="next"&&!!nx,b=>{ if(b.parentElement!==nx) nx.appendChild(b); },9);
    place("fiqHelpBig","fiq-hv-pill",on&&big,b=>{ if(!b.isConnected) document.body.appendChild(b); });
  }

  function buildPanel(){
    const panel = el("div","fiq-help-panel");
    panel.innerHTML = `
      <div class="fiq-help-head">
        <strong>FittersIQ Help</strong>
        <button type="button" class="fiq-help-close" aria-label="Close help">×</button>
      </div>
      <div class="fiq-help-context" id="fiqHelpContext"></div>
      <div class="fiq-help-body" id="fiqHelpBody"></div>
      <form class="fiq-help-form" id="fiqHelpForm">
        <input id="fiqHelpInput" type="text" placeholder="Ask a question…" autocomplete="off">
        <button type="submit">Ask</button>
      </form>`;
    document.body.appendChild(panel);
    return panel;
  }

  function addMsg(body, role, html){
    const row = el("div", "fiq-help-msg fiq-help-"+role, html);
    body.appendChild(row);
    body.scrollTop = body.scrollHeight;
    return row;
  }

  function contactSupportRow(body, question, matched){
    const row = addMsg(body, "ai", "");
    const p = el("p", null, "I can't confidently answer that one.");
    row.appendChild(p);
    const btn = el("button","fiq-help-action","✉ Contact FittersIQ Support");
    btn.type="button";
    btn.onclick = ()=> submitSupport(question, matched, "help");
    row.appendChild(btn);
  }

  async function submitSupport(question, matched, kind){
    const ctx = currentContext();
    const payload = {
      type: kind, // "help" or "bug"
      question: String(question||"").slice(0,2000),
      screenKey: ctx.key,
      screenLabel: ctx.label,
      matchedIds: (matched||[]).map(m=>m.id),
      app: window.FIQ_HELP_APP || "studio",
      createdAt: new Date().toISOString(),
      status: "open"
    };
    try{
      const fns = window.fiqAuthFns;
      if(window.fiqFirestore && fns && fns.addDoc && fns.collection && window.fiqAuth && window.fiqAuth.currentUser){
        const uid = window.fiqAuth.currentUser.uid;
        const companyId = (window.fittersiqUser && window.fittersiqUser.companyId) || null;
        await fns.addDoc(fns.collection(window.fiqFirestore,"supportTickets"), {
          ...payload, uid, companyId, email: window.fiqAuth.currentUser.email||null,
          createdAt: fns.serverTimestamp ? fns.serverTimestamp() : new Date()
        });
        return true;
      }
    }catch(e){ console.warn("Support ticket write failed, queuing locally", e); }
    try{
      const key="fiq_pending_support_tickets";
      const list=JSON.parse(localStorage.getItem(key)||"[]"); list.push(payload);
      localStorage.setItem(key, JSON.stringify(list));
    }catch(e){}
    return false;
  }

  function ask(body, text){
    const ctx = currentContext();
    addMsg(body, "user", document.createTextNode ? "" : "");
    const userRow = addMsg(body, "user", "");
    userRow.textContent = text;
    const matches = search(text, ctx.key);
    if(!matches.length){
      contactSupportRow(body, text, matches);
      return;
    }
    const top = matches[0];
    const answerRow = addMsg(body, "ai", "");
    const p = el("p", null, top.a);
    answerRow.appendChild(p);
    if(top.video){
      const vbtn = el("button","fiq-help-action","▶ Watch Video");
      vbtn.type="button"; vbtn.onclick=()=>window.open(top.video,"_blank");
      answerRow.appendChild(vbtn);
    }
    if(matches.length>1){
      const more = el("div","fiq-help-related","Related:");
      matches.slice(1).forEach(m=>{
        const b=el("button","fiq-help-related-btn",m.q); b.type="button";
        b.onclick=()=>{ answerRow.querySelectorAll(".fiq-help-action-support").forEach(x=>x.remove()); showAnswer(body, m); };
        more.appendChild(b);
      });
      answerRow.appendChild(more);
    }
    const notHelpful = el("button","fiq-help-action fiq-help-action-support","Not what I needed? Contact FittersIQ Support");
    notHelpful.type="button";
    notHelpful.onclick=()=> submitSupport(text, matches, "help");
    answerRow.appendChild(notHelpful);
  }

  function showAnswer(body, entry){
    const row = addMsg(body,"ai","");
    row.appendChild(el("p",null,entry.a));
  }

  function bindPanel(panel){
    const body = panel.querySelector("#fiqHelpBody");
    const ctxLabel = panel.querySelector("#fiqHelpContext");
    const form = panel.querySelector("#fiqHelpForm");
    const input = panel.querySelector("#fiqHelpInput");
    panel.querySelector(".fiq-help-close").onclick = ()=> panel.classList.remove("open");
    form.addEventListener("submit", e=>{
      e.preventDefault();
      const text = input.value.trim();
      if(!text) return;
      ask(body, text);
      input.value = "";
    });
    panel._refreshContext = ()=>{ ctxLabel.textContent = currentContext().label; };
    panel._refreshContext();
    if(!body.childElementCount){
      addMsg(body,"ai","<p>Hi — ask me anything about FittersIQ. I'll keep it short and I know which screen you're on.</p>");
    }
  }

  function ensureStyles(){
    if(document.getElementById("fiq-help-style")) return;
    const style = document.createElement("style");
    style.id = "fiq-help-style";
    style.textContent = `
      .fiq-help-fab{position:fixed;right:16px;bottom:90px;z-index:9000;width:52px;height:52px;border-radius:50%;border:0;background:#0B2545;color:#fff;font-size:22px;box-shadow:0 8px 20px rgba(11,37,69,.35);cursor:pointer}
      .fiq-help-panel{position:fixed;top:0;right:-100%;width:min(380px,92vw);height:100%;background:#fff;box-shadow:-8px 0 30px rgba(0,0,0,.18);z-index:9500;display:flex;flex-direction:column;transition:right .22s ease}
      .fiq-help-panel.open{right:0}
      .fiq-help-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#0B2545;color:#fff}
      .fiq-help-close{border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;line-height:1}
      .fiq-help-context{padding:8px 16px;background:#eef3fb;color:#31435b;font-size:11px;font-weight:800}
      .fiq-help-body{flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
      .fiq-help-msg{max-width:92%;font-size:13px;line-height:1.5;padding:10px 12px;border-radius:12px}
      .fiq-help-msg p{margin:0}
      .fiq-help-user{align-self:flex-end;background:#0B2545;color:#fff;border-bottom-right-radius:3px}
      .fiq-help-ai{align-self:flex-start;background:#f2f4f8;color:#171c46;border-bottom-left-radius:3px}
      .fiq-help-action{display:block;margin-top:8px;border:1px solid #d7dfea;background:#fff;border-radius:8px;padding:8px 10px;font-size:12px;font-weight:800;cursor:pointer;color:#0B2545}
      .fiq-help-related{margin-top:8px;font-size:11px;font-weight:800;color:#5B6B7C}
      .fiq-help-related-btn{display:block;width:100%;text-align:left;margin-top:4px;border:0;background:transparent;color:#1969e8;font-size:12px;font-weight:700;cursor:pointer;padding:2px 0}
      .fiq-help-form{display:flex;gap:8px;padding:12px 16px;border-top:1px solid #eee}
      .fiq-help-form input{flex:1;border:1px solid #d7dfea;border-radius:9px;padding:10px 12px;font-size:13px;font:inherit}
      .fiq-help-form button{border:0;border-radius:9px;background:#69d22e;color:#fff;padding:0 16px;font-weight:900;cursor:pointer}
      .fiq-hv-side,.fiq-hv-pill,.fiq-hv-card,.fiq-hv-phone{border:0;border-radius:999px;background:#15803d;color:#fff;font-family:Inter,Segoe UI,Arial,sans-serif;font-weight:800;cursor:pointer;white-space:nowrap}
      .fiq-hv-side{position:absolute;transform:translateX(-50%);z-index:3;height:22px;min-width:58px;padding:0 8px;font-size:11px;line-height:1}
      .fiq-hv-side:after{content:"";position:absolute;inset:-3px -8px}
      .fiq-first{position:relative;margin:0 0 14px}
      .fiq-first-go{display:flex;align-items:center;gap:18px;width:100%;min-height:96px;border:0;border-radius:18px;background:#15803d;color:#fff;font-family:Inter,Segoe UI,Arial,sans-serif;text-align:left;padding:14px 64px 14px 18px;cursor:pointer}
      .fiq-first-go b{display:block;font-size:20px;font-weight:700}.fiq-first-go strong{display:block;font-size:36px;line-height:1.12;font-weight:800}
      .fiq-first-arrow{flex:none;width:84px;height:56px;background:#fff;clip-path:polygon(0 50%,42% 0,42% 30%,100% 30%,100% 70%,42% 70%,42% 100%);animation:fiqFirst 1.1s ease-in-out infinite alternate}
      .fiq-first-plain .fiq-first-arrow{width:40px;height:48px;clip-path:polygon(0 0,100% 50%,0 100%);animation:none}
      .fiq-first-x{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#fff;font-size:30px;line-height:1;cursor:pointer}
      @keyframes fiqFirst{from{transform:translateX(0)}to{transform:translateX(-10px)}}
      @media(max-width:700px){.fiq-first-go{gap:12px;min-height:76px}.fiq-first-go strong{font-size:23px}.fiq-first-go b{font-size:16px}}
      @media(prefers-reduced-motion:reduce){.fiq-first-arrow{animation:none}}
      .fiq-hv-pill{position:fixed;left:6px;bottom:12px;z-index:2147483100;min-height:44px;border:2px solid #fff;font-size:14px;padding:8px 20px;box-shadow:0 6px 18px rgba(11,37,69,.3)}
      .fiq-hv-start{position:absolute;left:auto;bottom:auto;z-index:3;min-height:34px;border:0;box-shadow:none;font-size:13px;padding:0 14px}
      .fiq-hv-next{position:absolute;left:auto;bottom:auto;top:16px;right:18px;z-index:3;min-height:40px;border:0;box-shadow:none;font-size:14px;padding:0 18px}.fiq-nx-sheet{position:relative}.fiq-nx-sheet h2{padding-right:110px}
      .home-action-card.fiq-hv-room{padding-bottom:54px!important}.fiq-hv-room .a205-arrow{position:relative;top:14px}
      .fiq-hv-card{flex:none;min-height:44px;padding:0 18px;margin-right:8px;font-size:14px}
      .fiq-hv-phone{display:block;margin:6px 10px 6px auto;min-height:40px;padding:0 20px;font-size:14px}
      .fiq-hv-side[hidden],.fiq-hv-pill[hidden],.fiq-hv-card[hidden],.fiq-hv-phone[hidden],body.fiq-hv-on .quick-help-pill{display:none!important}
      .fiq-hv-steps{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
      .fiq-hv-steps[hidden]{display:none}
      .fiq-hv-steps button{min-height:40px;border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;color:#0b2545;font:700 13px Inter,Segoe UI,Arial,sans-serif;padding:6px 12px;cursor:pointer}
      .fiq-hv-steps button.on{background:#0b2545;border-color:#0b2545;color:#fff}
      .fiq-hv{position:fixed;inset:0;z-index:2147483200;background:rgba(6,26,51,.72);display:grid;place-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 10px calc(env(safe-area-inset-bottom,0px) + 10px)}
      .fiq-hv-win{width:min(1000px,100%);max-height:100%;overflow:auto;background:#fff;border-radius:16px;padding:12px;box-sizing:border-box;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0b2545}
      .fiq-hv-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
      .fiq-hv-top strong{font-size:16px;overflow-wrap:anywhere}
      .fiq-hv-x,.fiq-hv-more,.fiq-hv-again{min-height:44px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#0b2545;font:700 14px Inter,Segoe UI,Arial,sans-serif;padding:8px 14px;cursor:pointer;flex:none}
      .fiq-hv-more{margin-top:10px}
      .fiq-hv-body video{display:block;width:100%;max-height:70vh;background:#000;border-radius:12px}
      .fiq-hv-say{padding:34px 10px;text-align:center;font-size:15px;color:#475569;margin:0}
      .fiq-hv-again{display:block;margin:0 auto 10px}
      .fiq-hv .trv-frame{position:relative;width:100%;aspect-ratio:16/9;background:#0b2545;border-radius:12px;overflow:hidden;display:grid;place-items:center}
      .fiq-hv .trv-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
      .fiq-hv .trv-play{min-height:48px;padding:10px 22px;border-radius:999px;border:0;background:#fff;color:#0b2545;font-weight:700;font-size:16px;cursor:pointer}
      .fiq-hv .trv-note{position:absolute;bottom:8px;left:0;right:0;text-align:center;color:#cbd5e1;font-size:12px;margin:0}
      .fiq-hv .trv-credit{font-size:13px;color:#475569}
      @media(max-width:480px){.fiq-help-fab{right:12px;bottom:82px;width:48px;height:48px}}
    `;
    document.head.appendChild(style);
  }

  function init(){
    ensureStyles();
    const fab = el("button","fiq-help-fab","💬");
    fab.type = "button";
    fab.setAttribute("aria-label","Open FittersIQ Help");
    document.body.appendChild(fab);
    const panel = buildPanel();
    bindPanel(panel);
    fab.onclick = ()=>{ panel.classList.add("open"); panel._refreshContext(); };
    // which page is showing: looked at once a second (cheap, no network); the list itself is read at most once in ten minutes
    let seen="";
    setInterval(()=>{ if(document.hidden) return; const now=currentContext().key+"|"+topicKey()+"|"+myUid()+"|"+W(0); if(now!==seen){ seen=now; panel._refreshContext(); refreshLessons(); } paint(); },700);
    window.addEventListener("resize",paint);
    window.fiqHelpReportBug = function(description){
      submitSupport(description||"Bug reported from "+currentContext().label, [], "bug");
    };

    // Lightweight usage tracking for the FittersIQ admin (Monthly Active Companies/Users,
    // new customers, six month trend). Fire-and-forget: never blocks or breaks the app
    // if it's not signed in yet, offline, or the write fails for any reason.
    window.fiqLogActivity = function(type){
      try{
        const fns = window.fiqAuthFns;
        if(!window.fiqFirestore || !fns || !fns.addDoc || !fns.collection) return;
        if(!window.fiqAuth || !window.fiqAuth.currentUser) return;
        const companyId = window.fittersiqUser && window.fittersiqUser.companyId;
        if(!companyId) return;
        fns.addDoc(fns.collection(window.fiqFirestore,"activityLog"), {
          type: String(type||"").slice(0,60),
          companyId,
          uid: window.fiqAuth.currentUser.uid,
          app: window.FIQ_HELP_APP||"studio",
          createdAt: fns.serverTimestamp ? fns.serverTimestamp() : new Date()
        }).catch(()=>{});
      }catch(e){}
    };
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
