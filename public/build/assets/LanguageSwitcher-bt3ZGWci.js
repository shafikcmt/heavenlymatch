import{g as d,v as w,l as c,k as t,n as v}from"./app-DcJPDQfL.js";/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k=d("Check",[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]);/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const j=d("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);/**
 * @license lucide-react v0.441.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const E=d("Globe",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]]),h=[{code:"bn",label:"বাংলা"},{code:"en",label:"English"}];function C({className:m="",dark:p=!1,inverted:x=!1,compact:o=!1}){var u;const{locale:s}=w(),[n,r]=c.useState(!1),l=c.useRef(null),b=p||x,f=((u=h.find(e=>e.code===s))==null?void 0:u.label)??"English";c.useEffect(()=>{if(!n)return;function e(i){l.current&&!l.current.contains(i.target)&&r(!1)}function a(i){i.key==="Escape"&&r(!1)}return document.addEventListener("mousedown",e),document.addEventListener("keydown",a),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",a)}},[n]);function g(e){r(!1),e!==s&&v.post(route("language.switch",{locale:e}),{},{preserveScroll:!0,preserveState:!0})}const y=b?"border-white/20 text-white hover:bg-white/10":"border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300";return t.jsxs("div",{ref:l,className:`relative ${m}`,children:[t.jsxs("button",{type:"button",onClick:()=>r(e=>!e),"aria-haspopup":"listbox","aria-expanded":n,"aria-label":"Change language",className:`inline-flex items-center gap-1.5 rounded-xl border ${o?"px-2.5 sm:px-3":"px-3"} h-9 text-sm font-semibold transition-colors ${y}`,children:[t.jsx(E,{size:15,className:"shrink-0 opacity-80"}),t.jsx("span",{className:o?"hidden sm:inline":"",children:f}),t.jsx(j,{size:14,className:`${o?"hidden sm:block ":""}shrink-0 opacity-70 transition-transform ${n?"rotate-180":""}`})]}),n&&t.jsx("ul",{role:"listbox",className:"absolute right-0 mt-2 w-40 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-900/10 py-1",children:h.map(({code:e,label:a})=>t.jsx("li",{children:t.jsxs("button",{type:"button",role:"option","aria-selected":s===e,onClick:()=>g(e),className:`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors ${s===e?"font-semibold text-primary-700 bg-primary-50":"text-slate-700 hover:bg-slate-50"}`,children:[a,s===e&&t.jsx(k,{size:15,className:"text-primary-600"})]})},e))})]})}export{k as C,E as G,C as L,j as a};
