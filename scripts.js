import { projects } from "./js/projects-data.js";

const panel = document.querySelector("#view-content");
const title = document.querySelector("#section-title");
const kicker = document.querySelector("#section-kicker");
const navButtons = [...document.querySelectorAll(".nav-link")];
const nav = document.querySelector("#site-nav");
const viewIndices={about:"01",projects:"02",contact:"03"};

const views = {
  about: {
    title: "About", kicker: "A little about me",
    html: `<div class="about-grid"><div class="about-copy"><p class="about-lead">I am Mtho, though I go by Robert. I build digital experiences that make everyday work <span class="about-emphasis">clearer and more useful.</span></p><p>I'm a frontend web app developer passionate about creating impactful products. My experience spans enterprise software and personal projects in game design and development. I enjoy turning ideas into clear, useful experiences and learning by making.</p><div class="section-next"><button type="button" data-view="projects">Next: selected work <span>→</span></button></div></div><div><h3 class="subheading">Experience &amp; education</h3><div class="timeline"><article class="timeline-item"><time>Experience</time><h4>Frontend development</h4><p>Enterprise software and independent product work.</p></article><article class="timeline-item"><time>Education</time><h4>Computer science</h4><p>Game design and development projects alongside my studies.</p></article></div></div></div>`
  },
  projects: {title:"Projects",kicker:"Selected work",html:`<div class="project-toolbar"><span>Things I've been building</span><a href="https://github.com/mthoK23" target="_blank" rel="noreferrer">View GitHub ↗</a></div><div class="project-carousel" id="project-carousel" aria-label="Project carousel"><div class="project-viewport" id="project-viewport" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Projects. Drag or use arrow keys to browse."><div class="project-track" id="project-track"></div></div><div class="carousel-controls"><button type="button" id="previous-project" aria-label="Previous project">←</button><div class="carousel-readout"><span id="carousel-count" aria-live="polite"></span><div class="carousel-progress" aria-hidden="true"><span id="carousel-progress"></span></div></div><button type="button" id="next-project" aria-label="Next project">→</button></div><div class="section-next"><button type="button" data-view="contact">Next: get in touch <span>→</span></button></div></div>`},
  contact: {title:"Contact",kicker:"Get in touch",html:`<div class="contact-grid"><div><p class="contact-intro">Have a project in mind, want to talk about something I've made, or just say hello? Send me a note.</p><a class="contact-email" href="mailto:bentleyrob2304@gmail.com">bentleyrob2304@gmail.com ↗</a></div><form class="contact-form" id="contact-form"><label for="sender-name">Your name</label><input id="sender-name" name="name" autocomplete="name" required><label for="sender-email">Your email</label><input id="sender-email" name="email" type="email" autocomplete="email" required><label for="message">Message</label><textarea id="message" name="message" rows="4" required></textarea><button type="submit">Open email draft ↗</button><p class="status-note" id="form-status">Opens a draft in your email app.</p></form></div>`}
};

let currentView="about";
let carouselPosition=0;
function renderProjects(){
  const track=document.querySelector("#project-track"); if(!track)return;
  track.innerHTML=projects.map((project,index)=>{
    const images=project.images?.length?project.images:(project.image?[project.image]:[]);
    const artwork=images.length?`<div class="project-artwork${images.length>1?" is-gallery":""}">${images.map((image,imageIndex)=>`<img class="project-image${imageIndex===0?" is-primary":""}" src="${escapeHtml(image)}" alt="${escapeHtml(project.title)} screenshot ${imageIndex+1}" loading="lazy" draggable="false">`).join("")}</div>`:`<div class="project-artwork project-artwork-empty"><span>${escapeHtml(project.status||"Coming soon")}</span></div>`;
    return `<article class="project-slide" data-index="${index}" aria-roledescription="slide" aria-label="${index+1} of ${projects.length}">${artwork}<div class="project-copy"><p class="project-meta">${escapeHtml(project.category)} <span>·</span> ${escapeHtml(project.status||"")}</p><h3>${escapeHtml(project.title)}</h3><p class="project-description">${escapeHtml(project.description)}</p><div class="project-bottom"><span>${escapeHtml((project.technologies||[]).join(" · "))}</span>${project.url?`<a href="${escapeHtml(project.url)}" target="_blank" rel="noreferrer">View project ↗</a>`:`<span>${escapeHtml(project.status||"Coming soon")}</span>`}</div></div></article>`;
  }).join("");
  track.style.width=`${projects.length*100}%`;
  track.style.setProperty("--count",projects.length);
  const viewport=document.querySelector("#project-viewport");
  const count=document.querySelector("#carousel-count");
  const progress=document.querySelector("#carousel-progress");
  const prev=document.querySelector("#previous-project"),next=document.querySelector("#next-project");
  const clamp=value=>Math.max(0,Math.min(projects.length-1,value));
  function paint(){
    carouselPosition=clamp(carouselPosition);
    track.style.setProperty("--translate",`${-carouselPosition/projects.length*100}%`);
    const active=Math.min(projects.length-1,Math.floor(carouselPosition+.5));
    track.querySelectorAll(".project-slide").forEach((slide,index)=>{
      const offset=index-carouselPosition;
      slide.classList.toggle("is-active",index===active);
      slide.style.setProperty("--offset",offset);
      slide.setAttribute("aria-hidden",String(index!==active));
      slide.inert=index!==active;
      slide.querySelectorAll(".project-image").forEach((image,imageIndex)=>image.style.setProperty("--parallax",`${offset*-5+(imageIndex-(imagesCount(slide)-1)/2)*1.5}%`));
    });
    count.textContent=`${String(active+1).padStart(2,"0")} / ${String(projects.length).padStart(2,"0")}`;
    progress.style.width=`${projects.length<2?100:(carouselPosition/(projects.length-1))*100}%`;
    prev.disabled=carouselPosition<=0;next.disabled=carouselPosition>=projects.length-1;
  }
  function imagesCount(slide){return slide.querySelectorAll(".project-image").length;}
  function go(index){carouselPosition=clamp(index);track.classList.add("is-button-motion");paint();window.setTimeout(()=>track.classList.remove("is-button-motion"),450);}
  prev.addEventListener("click",()=>go(Math.floor(carouselPosition+.5)-1));
  next.addEventListener("click",()=>go(Math.floor(carouselPosition+.5)+1));
  let pointerId=null,startX=0,startPosition=0,moved=false;
  viewport.addEventListener("pointerdown",event=>{
    if(event.button!==0||event.target.closest("a,button"))return;
    pointerId=event.pointerId;startX=event.clientX;startPosition=carouselPosition;moved=false;
    viewport.setPointerCapture(pointerId);track.classList.add("is-dragging");
  });
  viewport.addEventListener("pointermove",event=>{
    if(pointerId!==event.pointerId)return;
    const delta=startX-event.clientX;
    if(Math.abs(delta)>4)moved=true;
    carouselPosition=clamp(startPosition+delta/Math.max(1,viewport.clientWidth));paint();
  });
  const stopDrag=event=>{if(pointerId!==event.pointerId)return;pointerId=null;track.classList.remove("is-dragging");};
  viewport.addEventListener("pointerup",stopDrag);viewport.addEventListener("pointercancel",stopDrag);
  viewport.addEventListener("click",event=>{if(moved){event.preventDefault();event.stopPropagation();moved=false;}},true);
  viewport.addEventListener("keydown",event=>{
    if(event.key==="ArrowRight"){event.preventDefault();go(Math.floor(carouselPosition+.5)+1);}
    if(event.key==="ArrowLeft"){event.preventDefault();go(Math.floor(carouselPosition+.5)-1);}
  });
  paint();
}
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showView(name,{focus=false}={}){
  currentView=name;
  const view=views[name]||views.about; title.textContent=view.title;kicker.textContent=view.kicker;panel.innerHTML=view.html;document.querySelector("#section-index").textContent=viewIndices[name]||"01";
  navButtons.forEach(button=>{const active=button.dataset.view===name;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));});
  if(name==="projects")renderProjects();
  if(name==="contact")document.querySelector("#contact-form").addEventListener("submit",event=>{event.preventDefault();const data=new FormData(event.currentTarget);const subject=encodeURIComponent(`Portfolio message from ${data.get("name")}`);const body=encodeURIComponent(`${data.get("message")}\n\nFrom: ${data.get("name")} (${data.get("email")})`);document.querySelector("#form-status").textContent="Your email draft is ready.";location.href=`mailto:bentleyrob2304@gmail.com?subject=${subject}&body=${body}`;});
  if(focus)document.querySelector("#content").focus({preventScroll:true});
}
document.addEventListener("click",event=>{const trigger=event.target.closest("[data-view]");if(!trigger)return;showView(trigger.dataset.view);if(!trigger.classList.contains("nav-link"))document.querySelector("#site-nav").scrollIntoView({behavior:"smooth",block:"start"});});
document.addEventListener("keydown",event=>{if(event.altKey||event.ctrlKey||event.metaKey||currentView==="projects")return;if(event.target.matches("input,textarea,select,[contenteditable=true]"))return;const active=navButtons.findIndex(button=>button.classList.contains("is-active"));if(event.key==="ArrowRight"){event.preventDefault();showView(navButtons[(active+1)%navButtons.length].dataset.view);}else if(event.key==="ArrowLeft"){event.preventDefault();showView(navButtons[(active-1+navButtons.length)%navButtons.length].dataset.view);}});
const observer=new IntersectionObserver(([entry])=>nav.classList.toggle("is-compact",!entry.isIntersecting),{threshold:0});observer.observe(document.querySelector("#top"));
document.querySelector(".down-link").addEventListener("click",()=>showView("about"));
showView("about");
document.querySelector("#copyright-year").textContent=String(new Date().getFullYear());
