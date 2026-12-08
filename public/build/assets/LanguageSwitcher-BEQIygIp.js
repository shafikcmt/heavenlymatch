<<<<<<<< HEAD:public/build/assets/LanguageSwitcher-Cuzql1Rn.js
<<<<<<<< HEAD:public/build/assets/LanguageSwitcher-BRE7ecvO.js
import{g as c,v as y,l as i,k as t,n as w}from"./app-p14_nyRv.js";/**
========
import{g as c,v as y,l as i,k as t,n as w}from"./app-525elvkH.js";/**
>>>>>>>> ccr-remove-wali:public/build/assets/LanguageSwitcher-Cuzql1Rn.js
========
import{g as c,v as y,l as i,k as t,n as w}from"./app-BpynOubN.js";/**
>>>>>>>> ccr-vine-banner:public/build/assets/LanguageSwitcher-BEQIygIp.js
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v=c("Check",[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]);/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k=c("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const j=c("Globe",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]]),d=[{code:"bn",label:"বাংলা"},{code:"en",label:"English"}];function L({className:h="",dark:p=!1,inverted:m=!1}){var u;const{locale:s}=y(),[n,r]=i.useState(!1),o=i.useRef(null),x=p||m,b=((u=d.find(e=>e.code===s))==null?void 0:u.label)??"English";i.useEffect(()=>{if(!n)return;function e(l){o.current&&!o.current.contains(l.target)&&r(!1)}function a(l){l.key==="Escape"&&r(!1)}return document.addEventListener("mousedown",e),document.addEventListener("keydown",a),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",a)}},[n]);function f(e){r(!1),e!==s&&w.post(route("language.switch",{locale:e}),{},{preserveScroll:!0,preserveState:!0})}const g=x?"border-white/20 text-white hover:bg-white/10":"border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300";return t.jsxs("div",{ref:o,className:`relative ${h}`,children:[t.jsxs("button",{type:"button",onClick:()=>r(e=>!e),"aria-haspopup":"listbox","aria-expanded":n,"aria-label":"Change language",className:`inline-flex items-center gap-1.5 rounded-xl border px-3 h-9 text-sm font-semibold transition-colors ${g}`,children:[t.jsx(j,{size:15,className:"shrink-0 opacity-80"}),t.jsx("span",{children:b}),t.jsx(k,{size:14,className:`shrink-0 opacity-70 transition-transform ${n?"rotate-180":""}`})]}),n&&t.jsx("ul",{role:"listbox",className:"absolute right-0 mt-2 w-40 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-900/10 py-1",children:d.map(({code:e,label:a})=>t.jsx("li",{children:t.jsxs("button",{type:"button",role:"option","aria-selected":s===e,onClick:()=>f(e),className:`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors ${s===e?"font-semibold text-primary-700 bg-primary-50":"text-slate-700 hover:bg-slate-50"}`,children:[a,s===e&&t.jsx(v,{size:15,className:"text-primary-600"})]})},e))})]})}export{v as C,j as G,L,k as a};
