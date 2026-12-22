(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))c(t);new MutationObserver(t=>{for(const r of t)if(r.type==="childList")for(const e of r.addedNodes)e.tagName==="LINK"&&e.rel==="modulepreload"&&c(e)}).observe(document,{childList:!0,subtree:!0});function o(t){const r={};return t.integrity&&(r.integrity=t.integrity),t.referrerPolicy&&(r.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?r.credentials="include":t.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function c(t){if(t.ep)return;t.ep=!0;const r=o(t);fetch(t.href,r)}})();function S(f,a=""){const o=c=>`${f}-${c}`;return`<svg class="${a}" viewBox="190 190 670 650" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${o("bar")}" gradientUnits="userSpaceOnUse" x1="230" y1="0" x2="640" y2="0">
      <stop class="tl-deep" offset="0" stop-color="#0d2142"/><stop offset="1" stop-color="#1450c8"/>
    </linearGradient>
    <linearGradient id="${o("a")}" gradientUnits="userSpaceOnUse" x1="432" y1="800" x2="830" y2="250">
      <stop class="tl-deep" offset="0" stop-color="#0b1d3a"/><stop offset=".42" stop-color="#0d5ef0"/>
      <stop offset=".78" stop-color="#0bc4d8"/><stop offset="1" stop-color="#14f0cb"/>
    </linearGradient>
    <linearGradient id="${o("c")}" gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="800">
      <stop offset="0" stop-color="#16d6c9"/><stop offset=".5" stop-color="#0db4cc"/><stop offset="1" stop-color="#1287b8"/>
    </linearGradient>
    <linearGradient id="${o("b")}" gradientUnits="userSpaceOnUse" x1="516" y1="800" x2="700" y2="315">
      <stop offset="0" stop-color="#103a8c"/><stop offset=".6" stop-color="#0a66ff"/><stop offset="1" stop-color="#0aa6e6"/>
    </linearGradient>
    <radialGradient id="${o("glow")}"><stop offset="0" stop-color="#14f0cb" stop-opacity=".55"/><stop offset="1" stop-color="#14f0cb" stop-opacity="0"/></radialGradient>
  </defs>
  <g fill="none" stroke-linecap="round" stroke-width="52">
    <path class="tl-bar" d="M232 232H630" stroke="url(#${o("bar")})" pathLength="1"/>
    <path class="tl-bar" d="M232 315H468" stroke="url(#${o("bar")})" pathLength="1"/>
    <path class="tl-bar" d="M232 397H428" stroke="url(#${o("bar")})" pathLength="1"/>
    <path class="tl-ribbon" d="M432 792V430A198 198 0 0 1 630 232H737A82.5 82.5 0 0 1 737 397" stroke="url(#${o("a")})" pathLength="1"/>
    <path class="tl-tail" d="M737 397H650A50 50 0 0 0 600 447V792" stroke="url(#${o("c")})" pathLength="1"/>
    <path class="tl-mid" d="M516 792V402A87 87 0 0 1 603 315H676" stroke="url(#${o("b")})" pathLength="1"/>
  </g>
  <circle class="tl-glow" cx="740" cy="315" r="60" fill="url(#${o("glow")})"/>
  <circle class="tl-dot" cx="740" cy="315" r="25" fill="#14f0cb"/>
</svg>`}const _=1800,y=720,w="cubic-bezier(.65, 0, .25, 1)";function x({markTarget:f,wordTarget:a}){const o=/[?&]intro\b/.test(location.search),c=matchMedia("(prefers-reduced-motion: reduce)").matches;if(!o&&(navigator.webdriver||c))return;const t=document.documentElement,r=t.dataset.theme==="dark",e=document.createElement("div");e.className="intro",e.setAttribute("aria-hidden","true"),e.style.setProperty("--intro-bg",r?"#1d2125":"#ffffff"),e.style.setProperty("--intro-ink",r?"#dee4ea":"#172b4d"),e.innerHTML=`<div class="intro__bg"></div>
    <div class="intro__stage">${S("intro","intro__mark")}
      <div class="intro__word">${[..."Tracklane"].map((s,i)=>`<span style="--i:${i}">${s}</span>`).join("")}</div>
    </div>`;const p=(s,i,n,l)=>e.querySelectorAll(s).forEach((d,h)=>{d.style.setProperty("--d",`${i+h*80}ms`),d.style.setProperty("--dur",`${n}ms`),l&&d.style.setProperty("--ease",l)});p(".tl-bar",0,460),p(".tl-ribbon",220,720,"cubic-bezier(.5, 0, .7, .9)"),p(".tl-tail",935,330,"cubic-bezier(.2, .6, .3, 1)"),p(".tl-mid",380,640),t.classList.add("is-intro"),document.body.appendChild(e);let u=!1;const m=()=>{u||(u=!0,clearTimeout(v),window.removeEventListener("keydown",g,!0),t.classList.remove("is-intro","is-intro-flying"),e.remove(),setTimeout(()=>t.classList.remove("is-intro-reveal"),900))},b=(s,i)=>{const n=i==null?void 0:i.getBoundingClientRect();if(!n||!n.width||!n.height)return s.animate([{opacity:1},{opacity:0,transform:"scale(.9)"}],{duration:y/2,easing:"ease",fill:"forwards"});const l=s.getBoundingClientRect(),d=n.width/l.width,h=n.left-l.left,$=n.top+n.height/2-(l.top+l.height*d/2);return s.style.transformOrigin="0 0",s.animate([{transform:"none"},{transform:`translate(${h}px, ${$}px) scale(${d})`}],{duration:y,easing:w,fill:"forwards"})},L=()=>{if(u)return;t.classList.add("is-intro-flying","is-intro-reveal"),e.classList.add("is-leaving"),b(e.querySelector(".intro__mark"),document.querySelector(f));const s=e.querySelector(".intro__word"),i=document.querySelector(a);i&&s.animate([{color:getComputedStyle(s).color},{color:getComputedStyle(i).color}],{duration:y,easing:w,fill:"forwards"}),b(s,i),e.querySelector(".intro__bg").animate([{opacity:1},{opacity:0}],{duration:560,delay:100,easing:"ease",fill:"forwards"}),setTimeout(m,y+40)};function g(){u||e.classList.contains("is-leaving")||(clearTimeout(v),e.classList.add("is-leaving"),t.classList.add("is-intro-reveal"),e.animate([{opacity:1},{opacity:0}],{duration:220,easing:"ease",fill:"forwards"}).finished.then(m,m))}const v=setTimeout(L,_);e.addEventListener("pointerdown",g),window.addEventListener("keydown",g,!0)}export{S as l,x as p};
