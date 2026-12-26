// Original illustrated instructors, drawn from a small set of options.
const SKIN=['#f6d2b8','#e8b48f','#cf9166','#a86a43','#7b4a2e','#4f2e1e'];
const HAIR=['#221613','#4b2a1a','#8a5228','#d39a45','#b5402b','#dcd7d2'];
const TOP=['#ffb81c','#00a39b','#5b2a86','#e8552d','#1f5fbf','#ffffff'];
const STYLES=[['long','Long'],['bob','Bob'],['bun','Bun'],['curly','Curls'],['afro','Afro'],['short','Short'],['quiff','Swept up'],['bald','Shaved']];
const EXTRAS=[['glasses','Glasses'],['beard','Beard'],['stache','Mustache'],['hoops','Earrings'],['flower','Flower']];
const TUTORS=[
 {k:'lucia',n:'Lucía',from:'Mexico City',lang:'es-MX',g:'f',rate:.9,pitch:1.05,about:'Warm and patient',look:{skin:2,hair:0,style:'long',top:0,x:['hoops','flower']},hi:'¡Qué gusto verte!|So good to see you!',yes:['¡Muy bien!','¡Eso es!','¡Perfecto!']},
 {k:'mateo',n:'Mateo',from:'Bogotá',lang:'es-CO',g:'m',rate:1,pitch:.95,about:'Upbeat, keeps you moving',look:{skin:3,hair:0,style:'quiff',top:1,x:['stache']},hi:'¡Vamos con toda!|Let’s give it everything!',yes:['¡Buenísimo!','¡Chévere!','¡Vas muy bien!']},
 {k:'carmen',n:'Carmen',from:'Madrid',lang:'es-ES',g:'f',rate:1,pitch:1,about:'Clear and precise',look:{skin:1,hair:4,style:'bob',top:2,x:['glasses']},hi:'Venga, empezamos.|Come on, let’s begin.',yes:['¡Muy bien dicho!','¡Estupendo!','¡Exacto!']},
 {k:'diego',n:'Diego',from:'Buenos Aires',lang:'es-AR',g:'m',rate:.95,pitch:.85,about:'Relaxed and chatty',look:{skin:0,hair:1,style:'short',top:4,x:['beard']},hi:'Dale, charlemos un rato.|Come on, let’s chat a while.',yes:['¡Bárbaro!','¡Buenísimo!','¡Genial!']},
 {k:'rosa',n:'Doña Rosa',from:'Puebla',lang:'es-MX',g:'f',rate:.75,pitch:.95,about:'Gentle and extra slow',look:{skin:2,hair:5,style:'bun',top:3,x:['glasses','hoops']},hi:'Pasa, pasa. Sin prisa.|Come in, come in. No rush.',yes:['¡Qué bonito!','¡Muy bien, muy bien!','¡Eso!']},
 {k:'ines',n:'Inés',from:'Santo Domingo',lang:'es-US',g:'f',rate:1.05,pitch:1.12,about:'Playful and quick',look:{skin:4,hair:0,style:'afro',top:5,x:['hoops']},hi:'¡Llegó la hora de hablar!|It’s time to talk!',yes:['¡Wow, qué bien!','¡Así mismo!','¡Tremendo!']},
 {k:'javi',n:'Javi',from:'Seville',lang:'es-ES',g:'m',rate:1,pitch:1,about:'Cheerful, great for small talk',look:{skin:2,hair:0,style:'curly',top:3,x:[]},hi:'¡Hombre, qué alegría verte!|Hey, so great to see you!',yes:['¡Olé!','¡Qué bien!','¡Fenomenal!']},
 {k:'manuel',n:'Don Manuel',from:'Salamanca',lang:'es-ES',g:'m',rate:.78,pitch:.82,about:'Gentle and extra slow',look:{skin:1,hair:5,style:'short',top:2,x:['glasses','stache']},hi:'Con calma, vamos poco a poco.|Nice and easy, little by little.',yes:['¡Muy bien, sí señor!','¡Estupendo!','¡Así se habla!']}];
const inSpain=t=>t.lang==='es-ES';

function avatar(l,w){
 const s=SKIN[l.skin],h=HAIR[l.hair],t=TOP[l.top],x=l.x||[],has=k=>x.includes(k),st=l.style;
 const cap=`<path d="M63 94C56 52 78 40 101 40s45 13 37 54c-3-15-8-23-19-28-16 8-34 7-45 7-6 5-9 12-11 21Z" fill="${h}"/>`;
 const circles=a=>a.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
 const back={long:`<path d="M100 36c-38 0-48 26-47 60 1 30-6 48-9 72 34 15 78 15 112 0-3-24-10-42-9-72 1-34-9-60-47-60Z" fill="${h}"/>`,
  bob:`<path d="M100 36c-36 0-46 24-46 54 0 22-3 36-5 48 28 9 74 9 102 0-2-12-5-26-5-48 0-30-10-54-46-54Z" fill="${h}"/>`,
  bun:`<circle cx="100" cy="28" r="18" fill="${h}"/><path d="M100 38c-32 0-40 22-39 50l78 0c1-28-7-50-39-50Z" fill="${h}"/>`,
  curly:`<g fill="${h}">${circles([[62,66,20],[58,92,18],[60,116,16],[140,116,16],[142,92,18],[138,66,20],[80,46,20],[104,40,21],[126,50,19]])}</g>`,
  afro:`<g fill="${h}"><circle cx="100" cy="72" r="58"/>${circles([[50,88,18],[150,88,18],[62,40,18],[138,40,18],[100,24,20]])}</g>`}[st]||'';
 const front={short:`<path d="M62 90C58 54 78 42 101 42s43 12 37 48c-3-12-6-19-10-23-18 3-40 3-54-1-6 5-10 13-12 24Z" fill="${h}"/>`,
  quiff:`<path d="M62 90c-6-34 6-46 20-50 14-12 50-14 55 8 6 10 4 26 1 42-3-12-6-18-11-22-18 0-38-6-50-6-8 6-12 16-15 28Z" fill="${h}"/>`,bald:'',
  curly:`<g fill="${h}">${circles([[74,60,14],[92,54,14],[110,54,14],[126,62,13]])}</g>`,
  afro:`<path d="M63 88c0-30 16-38 37-38s37 8 37 38c-6-14-14-22-37-22s-31 8-37 22Z" fill="${h}"/>`,
  bun:`<path d="M62 92C58 54 78 42 100 42s42 12 38 50c-4-14-16-26-38-28-22 2-34 14-38 28Z" fill="${h}"/>`}[st];
 const dark='#2b0b24';
 return `<svg class="av" width="${w}" viewBox="20 4 160 196" role="img" aria-label="Your instructor">
 ${back}<path d="M84 122h32v34c0 12-32 12-32 0Z" fill="${s}"/><path d="M84 128c8 14 24 14 32 0v12c-8 9-24 9-32 0Z" fill="#2b0b24" opacity=".18"/>
 <path d="M26 206c0-36 26-50 56-54 6 13 30 13 36 0 30 4 56 18 56 54Z" fill="${t}"/><path d="M118 152c30 4 56 18 56 54h-30c0-28-10-44-26-54Z" fill="#2b0b24" opacity=".14"/>
 <path d="M80 152c4 18 36 18 40 0" fill="none" stroke="#2b0b24" stroke-opacity=".25" stroke-width="4"/>
 <ellipse cx="63" cy="96" rx="8" ry="11" fill="${s}"/><ellipse cx="137" cy="96" rx="8" ry="11" fill="${s}"/>
 <path d="M64 84c0-26 15-38 36-38s36 12 36 38c0 32-14 54-36 54S64 116 64 84Z" fill="${s}"/>
 <path d="M122 50c10 6 14 18 14 34 0 32-14 54-36 54 18-12 26-34 26-56 0-14-1-24-4-32Z" fill="#2b0b24" opacity=".09"/>
 ${has('beard')?`<path d="M64 88c2 14 6 18 14 18 10-6 34-6 44 0 8 0 12-4 14-18 2 34-12 56-36 56S62 122 64 88Z" fill="${h}"/>`:''}
 <g class="eyes" fill="${dark}"><circle cx="84" cy="92" r="4.6"/><circle cx="116" cy="92" r="4.6"/><circle cx="85.6" cy="90.4" r="1.5" fill="#fff"/><circle cx="117.6" cy="90.4" r="1.5" fill="#fff"/></g>
 <g fill="none" stroke="${l.hair==5?'#8d8681':h}" stroke-width="3.6" stroke-linecap="round"><path d="M76 81c5-4 11-4 15-1"/><path d="M109 80c4-3 10-3 15 1"/></g>
 <path d="M100 92c-2 6-5 10-3 12s5 1 6 0" fill="none" stroke="#2b0b24" stroke-opacity=".4" stroke-width="2.6" stroke-linecap="round"/>
 <circle cx="75" cy="106" r="6.5" fill="#e0405a" opacity=".22"/><circle cx="125" cy="106" r="6.5" fill="#e0405a" opacity=".22"/>
 ${has('stache')?`<path d="M82 113c5-8 13-7 18-4 5-3 13-4 18 4-7 1-12 1-18-1-6 2-11 2-18 1Z" fill="${h}"/>`:''}
 <g class="mouth"><path d="M87 115c8 3 18 3 26 0-1 10-7 14-13 14s-12-4-13-14Z" fill="#7a1230"/><path d="M89 116c7 2 15 2 22 0l-1 4c-6 2-14 2-20 0Z" fill="#fff"/></g>
 ${front===undefined?cap:front}
 ${has('glasses')?`<g fill="#fff" fill-opacity=".16" stroke="${dark}" stroke-width="3"><circle cx="84" cy="93" r="13"/><circle cx="116" cy="93" r="13"/><path d="M97 92c2-2 4-2 6 0M71 91l-8-3M129 91l8-3" fill="none"/></g>`:''}
 ${has('hoops')?`<g fill="none" stroke="#ffb81c" stroke-width="3.4"><circle cx="61" cy="113" r="6.5"/><circle cx="139" cy="113" r="6.5"/></g>`:''}
 ${has('flower')?`<g transform="translate(134 60)"><g fill="#ff5fa8">${circles([[0,-8,7],[8,-2,7],[5,7,7],[-5,7,7],[-8,-2,7]])}</g><circle r="4.5" fill="#ffb81c"/></g>`:''}</svg>`;
}
const FLAGS=(()=>{const c=['#ffb81c','#00a39b','#5b2a86','#ff7a3d','#fff'];let s='';
 for(let i=0;i<14;i++){const x=i*62+4,f=c[i%5],y=6+Math.sin(i*1.1)*2;s+=`<path fill-rule="evenodd" fill="${f}" d="M${x} ${y}h54v34l-9 8-9-8-9 8-9-8-9 8-9-8Z M${x+27} ${y+7}l7 9-7 9-7-9Z M${x+10} ${y+9}a4 4 0 1 0 .1 0Z M${x+44} ${y+9}a4 4 0 1 0 .1 0Z M${x+9} ${y+27}h8v4h-8Z M${x+37} ${y+27}h8v4h-8Z"/>`}
 return `<svg class="flags" viewBox="0 0 868 58" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 6h868" stroke="#fff" stroke-width="2"/>${s}</svg>`})();
