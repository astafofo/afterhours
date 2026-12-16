(() => {
  const products = {
    shelf: [
      {id:"rice-crackers",name:"Rain-salt rice crackers",detail:"A paper sleeve, lightly salted.",price:260,glyph:"◌",color:"#c8b68c"},
      {id:"citrus-drops",name:"Lantern citrus drops",detail:"Five small amber sweets.",price:180,glyph:"✦",color:"#e5bd75"},
      {id:"cloud-cake",name:"Soft-cloud bean cake",detail:"A little cake for the walk home.",price:320,glyph:"○",color:"#d5c6a9"},
      {id:"garden-puffs",name:"Night-garden sea puffs",detail:"Crisp, green, and very quiet.",price:230,glyph:"✿",color:"#98aa85"}
    ],
    fridge: [
      {id:"plum-soda",name:"Blue-plum soda",detail:"Bubbly, tart, no real maker.",price:280,glyph:"瓶",color:"#93abb5"},
      {id:"warm-tea",name:"Window-seat tea",detail:"Roasted barley, served cold.",price:240,glyph:"湯",color:"#b69c76"},
      {id:"pear-water",name:"Rain-pear water",detail:"Clear water with a pear note.",price:210,glyph:"滴",color:"#b9c9a0"},
      {id:"milk-bottle",name:"Quiet-hour milk",detail:"A small chilled bottle.",price:190,glyph:"○",color:"#d6d2b8"}
    ]
  };
  const encounters = [
    {name:"A person with a yellow umbrella",story:"They leave a few drops by the door and ask whether the last bus has passed. You point toward the timetable taped beside the glass. They read it twice, then buy a warm drink for the wait. Outside, the umbrella opens like a small sun.",line:"Someone checks the bus timetable twice."},
    {name:"The night baker",story:"A baker from the next street comes in with flour at one cuff and a paper parcel under one arm. The parcel is for a neighbor upstairs. They stand by the warm light for a moment, making sure the rain has softened, then leave without buying a thing.",line:"A baker leaves a parcel for someone upstairs."},
    {name:"A student carrying a moon map",story:"The student has drawn tonight's moon on the back of a notebook. It is a lopsided silver coin with a tiny ladder leading up to it. They ask for a pencil, not a snack. You lend the stub from the counter; they return it sharpened.",line:"A moon map is being finished at the window."},
    {name:"The caretaker from the corner building",story:"They tell you the hallway light is fixed. It had been flickering for three weeks, a small stubborn star on the stairs. They buy two citrus drops and leave one on the counter, just in case the next shift needs a little sweetness.",line:"The hallway light across the street is finally steady."}
  ];
  const scenes = {
    "00:17":{key:"midnight",caption:"NIGHT SHIFT · QUIET RAIN",line:"A quiet block. The sign hums, just barely.",event:"The rain keeps a soft rhythm against the glass."},
    "02:40":{key:"late",caption:"NIGHT SHIFT · THE LONG HOUR",line:"The long hour settles gently over the street.",event:"A light stays on in one upstairs window."},
    "04:53":{key:"dawn",caption:"NIGHT SHIFT · FIRST BLUE",line:"The sky is changing by one nearly invisible shade.",event:"The first bus will pass soon, carrying nobody in a hurry."}
  };
  const money = cents => `$${(cents/100).toFixed(2)}`;
  let basket = readBasket(), currentTime = "00:17", encounterIndex = -1, currentPanel = "", returnFocus = null, audioContext = null, noiseSource = null, masterGain = null;
  const drawer = document.querySelector("#drawer"), veil = document.querySelector("#veil"), content = document.querySelector("#drawer-content");
  function readBasket(){try{const value=JSON.parse(localStorage.getItem("afterhours-basket")||"{}");if(!value||typeof value!=="object")return {};return Object.fromEntries(Object.entries(value).filter(([id,count])=>itemById(id)&&Number.isInteger(count)&&count>0));}catch{return {};}}
  function saveBasket(){try{localStorage.setItem("afterhours-basket",JSON.stringify(basket));}catch{} updateBasketCount();}
  function itemById(id){return Object.values(products).flat().find(item=>item.id===id);}
  function basketSize(){return Object.values(basket).reduce((sum,count)=>sum+count,0);}
  function basketTotal(){return Object.entries(basket).reduce((sum,[id,count])=>sum+(itemById(id)?.price||0)*count,0);}
  function updateBasketCount(){document.querySelector("#basket-count").textContent=basketSize();}
  function showPanel(name,focusSource){
    if(drawer.hidden||!drawer.contains(focusSource))returnFocus=focusSource||document.activeElement;
    currentPanel=name;
    drawer.hidden=false;veil.hidden=false;drawer.setAttribute("aria-hidden","false");
    const config={shelf:["NIGHT STOCK / 01","A shelf of small comforts"],fridge:["COLD CASE / 02","The drink cooler"],basket:["COUNTER / BASKET","Your little basket"],window:["STREET VIEW / 03","A minute at the window"],encounter:["A VISITOR / AFTER DARK","The door chimes"],detail:["PINNED BESIDE THE TILL","A note for the next shift"]}[name];
    document.querySelector("#drawer-kicker").textContent=config[0];document.querySelector("#drawer-title").textContent=config[1];
    document.querySelector("#drawer-footnote").hidden=name==="window"||name==="encounter"||name==="detail";
    if(name==="shelf"||name==="fridge")renderStock(name);
    if(name==="basket")renderBasket();
    if(name==="window")renderWindow();
    if(name==="encounter")renderEncounter();
    if(name==="detail")renderDetail();
    requestAnimationFrame(()=>{const first=drawer.querySelector("button:not(.drawer-close),input");(first||document.querySelector("#drawer-close")).focus();});
  }
  function hidePanel(){
    if(drawer.hidden)return;
    drawer.hidden=true;veil.hidden=true;drawer.setAttribute("aria-hidden","true");
    if(returnFocus&&returnFocus.isConnected)returnFocus.focus();
  }
  function renderStock(category){
    const stock=products[category];
    content.innerHTML=`<p class="stock-intro">${category==="shelf"?"Things for the walk home, or for staying just a little longer.":"Cold bottles catching the fluorescent light."} Choose one to add to your on-device basket.</p><div class="stock-grid">${stock.map(item=>`<article class="stock-card"><span class="item-illustration" style="--item-bg:${item.color}" aria-hidden="true">${item.glyph}</span><div class="stock-name">${item.name}<span class="stock-description">${item.detail}</span></div><div class="stock-price">${money(item.price)}</div><button data-add="${item.id}" aria-label="Add ${item.name} to basket">ADD +</button></article>`).join("")}</div>`;
  }
  function renderBasket(){
    const valid=Object.entries(basket).filter(([id,count])=>count>0&&itemById(id));
    if(!valid.length){content.innerHTML=`<p class="basket-empty">Nothing in the basket yet. The shelves are still open; the night is in no hurry.</p><div class="basket-actions"><button class="panel-action" data-panel="shelf">BROWSE THE SNACKS</button><button class="panel-action secondary" data-panel="fridge">LOOK IN THE COOLER</button></div>`;return;}
    content.innerHTML=`<p class="stock-intro">A paper list for this shift. Adjust it here, then print it if you like.</p>${valid.map(([id,count])=>{const item=itemById(id);return `<div class="basket-line"><span class="basket-line-name">${item.name}</span><span class="basket-line-price">${money(item.price*count)}</span><div class="quantity-control"><button data-quantity="-1" data-id="${id}" aria-label="Remove one ${item.name}">−</button><span>${count}</span><button data-quantity="1" data-id="${id}" aria-label="Add one ${item.name}">+</button><button class="remove-item" data-remove="${id}">REMOVE</button></div></div>`;}).join("")}<div class="basket-total"><span>IMAGINARY TOTAL</span><strong>${money(basketTotal())}</strong></div><p class="stock-intro">A story receipt only. This does not place an order or charge anyone.</p><div class="basket-actions"><button class="panel-action" data-action="print">PRINT RECEIPT</button><button class="panel-action secondary" data-action="clear">EMPTY BASKET</button></div>`;
  }
  function renderWindow(){
    const entries={
      "00:17":"Rain threads silver lines down the glass. Across the street, a small apartment window glows the color of tea. The reflection of the shop sign floats over it, a second little room in the dark.",
      "02:40":"The rain gathers at the curb and carries a paper leaf toward the drain. The street is almost empty, but not lonely; a television flickers somewhere above the roofs.",
      "04:53":"A thin blue edge lifts behind the buildings. In the window you can see both the night outside and the warm room behind you, held together in one pane."
    };
    content.innerHTML=`<p class="weather-card">${entries[currentTime]}</p><p class="encounter-byline">RAIN SETTING: ${document.querySelector("#rain-level").value}% · ${currentTime}</p><button class="panel-action secondary" data-close>BACK TO THE SHOP</button>`;
  }
  function renderEncounter(){
    const event=encounters[Math.max(0,encounterIndex%encounters.length)];
    content.innerHTML=`<p class="encounter-byline">A FICTIONAL VISITOR · ${currentTime}</p><p class="encounter-copy">${event.story}</p><button class="encounter-next" data-action="next-encounter">ANOTHER LITTLE MOMENT ↗</button>`;
  }
  function renderDetail(){
    const messages={
      "00:17":"If the rain is loud, leave the kettle on for one more minute. Someone always comes in just after you think the street is empty.",
      "02:40":"To whoever finds this: the blue umbrella by the door belongs to no one in particular. Take it if you need to.",
      "04:53":"The first morning delivery is late only when the sky is clear. Leave a light on for the person carrying it."
    };
    content.innerHTML=`<p class="detail-note">${messages[currentTime]}</p><p class="encounter-byline">PENCIL ON THE BACK OF A SHIFT CARD</p><button class="panel-action secondary" data-close>FOLD THE NOTE BACK</button>`;
  }
  function addToBasket(id){if(!itemById(id))return;basket[id]=(basket[id]||0)+1;saveBasket();if(currentPanel==="shelf"||currentPanel==="fridge"){renderStock(currentPanel);content.querySelector(`[data-add="${id}"]`)?.focus();}else renderBasket();document.querySelector("#scene-note").textContent=`${itemById(id).name} added to the basket.`;}
  function renderReceipt(){
    const rows=Object.entries(basket).filter(([id,count])=>count>0&&itemById(id));
    document.querySelector("#print-receipt").innerHTML=`<h1>AFTERHOURS · NIGHT LIST</h1><p>${currentTime} / A STORY RECEIPT — NOT A SALE</p>${rows.map(([id,count])=>{const item=itemById(id);return `<div class="receipt-row"><span>${item.name} × ${count}</span><span>${money(item.price*count)}</span></div>`;}).join("")}<div class="receipt-row receipt-end"><strong>IMAGINARY TOTAL</strong><strong>${money(basketTotal())}</strong></div><p>Thank you for keeping the night company.<br>No purchase was made.</p>`;
  }
  function triggerPrint(){renderReceipt();window.print();}
  function selectTime(time,button){
    currentTime=time;const scene=scenes[time];
    document.querySelector("#clock").textContent=time;document.title=`Afterhours — night shift, ${time}`;
    document.querySelector("#clock-caption").textContent=scene.caption;document.querySelector("#scene-note").textContent=scene.line;document.querySelector("#event-line").textContent=scene.event;
    document.querySelector("#store-frame").dataset.scene=scene.key;
    document.querySelectorAll(".time-controls button").forEach(el=>el.setAttribute("aria-pressed",el===button));
    if(!drawer.hidden){const title=document.querySelector("#drawer-title").textContent;if(title.includes("window"))renderWindow();if(title==="A note for the next shift")renderDetail();}
  }
  function setRain(){
    const level=Number(document.querySelector("#rain-level").value);
    document.querySelector("#rain-value").textContent=`${level}%`;
    document.querySelector("#rain-layer").style.opacity=rainOn?String(.06+level/100*.72):"0";
    if(masterGain&&audioContext)masterGain.gain.setTargetAtTime(rainOn?0.018+level/100*0.025:0,audioContext.currentTime,.12);
  }
  let rainOn=true;
  async function toggleAudio(){
    const button=document.querySelector("#audio-toggle");
    if(audioContext&&audioContext.state!=="closed"){
      await audioContext.close();audioContext=null;noiseSource=null;masterGain=null;
      button.setAttribute("aria-pressed","false");button.setAttribute("aria-label","Turn ambient sound on");button.querySelector("span").textContent="SOUND OFF";return;
    }
    const AudioCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtor){document.querySelector("#scene-note").textContent="Ambient sound is not available in this browser.";return;}
    try{
      audioContext=new AudioCtor();
      const buffer=audioContext.createBuffer(1,audioContext.sampleRate*2,audioContext.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.38;
      noiseSource=audioContext.createBufferSource();noiseSource.buffer=buffer;noiseSource.loop=true;
      const filter=audioContext.createBiquadFilter();filter.type="lowpass";filter.frequency.value=720;
      masterGain=audioContext.createGain();masterGain.gain.value=0;
      noiseSource.connect(filter);filter.connect(masterGain);masterGain.connect(audioContext.destination);noiseSource.start();
      await audioContext.resume();setRain();
      button.setAttribute("aria-pressed","true");button.setAttribute("aria-label","Turn ambient sound off");button.querySelector("span").textContent="SOUND ON";
    }catch{document.querySelector("#scene-note").textContent="Ambient sound could not start; the quiet is still here.";audioContext=null;}
  }
  document.querySelectorAll(".hotspot").forEach(button=>button.addEventListener("click",()=>showPanel(button.dataset.open,button)));
  document.querySelector("#basket-open").addEventListener("click",e=>showPanel("basket",e.currentTarget));
  document.querySelector("#drawer-close").addEventListener("click",hidePanel);
  veil.addEventListener("click",hidePanel);
  document.querySelectorAll(".time-controls button").forEach(button=>button.addEventListener("click",()=>selectTime(button.dataset.time,button)));
  content.addEventListener("click",e=>{
    const add=e.target.closest("[data-add]");if(add){addToBasket(add.dataset.add);return;}
    const panel=e.target.closest("[data-panel]");if(panel){showPanel(panel.dataset.panel,panel);return;}
    const quantity=e.target.closest("[data-quantity]");if(quantity){const id=quantity.dataset.id;basket[id]=Math.max(0,(basket[id]||0)+Number(quantity.dataset.quantity));if(!basket[id])delete basket[id];saveBasket();renderBasket();return;}
    const remove=e.target.closest("[data-remove]");if(remove){delete basket[remove.dataset.remove];saveBasket();renderBasket();return;}
    if(e.target.closest("[data-close]")){hidePanel();return;}
    const action=e.target.closest("[data-action]")?.dataset.action;
    if(action==="print"){triggerPrint();return;}
    if(action==="clear"){basket={};saveBasket();renderBasket();return;}
    if(action==="next-encounter"){encounterIndex++;renderEncounter();content.querySelector(".encounter-next")?.focus();}
  });
  document.querySelector("#encounter-next").addEventListener("click",()=>{encounterIndex++;showPanel("encounter",document.querySelector("#encounter-next"));document.querySelector("#event-line").textContent=encounters[encounterIndex%encounters.length].line;});
  document.querySelector("#rain-level").addEventListener("input",setRain);
  document.querySelector("#rain-toggle").addEventListener("click",e=>{rainOn=!rainOn;e.currentTarget.setAttribute("aria-pressed",rainOn);e.currentTarget.textContent=rainOn?"ON":"OFF";setRain();});
  document.querySelector("#audio-toggle").addEventListener("click",toggleAudio);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!drawer.hidden){hidePanel();return;}
    if(e.key==="Tab"&&!drawer.hidden){
      const focusables=[...drawer.querySelectorAll('button:not([disabled]),input,[href],[tabindex]:not([tabindex="-1"])')].filter(el=>!el.hidden);
      if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  updateBasketCount();setRain();
})();
