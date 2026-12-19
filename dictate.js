/* Hunt — turns dictated text into exercises. Understands English, Italian, Spanish and German,
   digits or number words, "3 sets of 12 to 15", "4x10", "rest 2 minutes", and splits on
   "next / poi / luego / dann…", new lines and full stops. */
var Dictation=(function(){
  "use strict";
  var NUM={
    one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,ninety:90,
    uno:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,nove:9,dieci:10,undici:11,dodici:12,tredici:13,quattordici:14,quindici:15,sedici:16,diciassette:17,diciotto:18,diciannove:19,venti:20,trenta:30,quaranta:40,cinquanta:50,sessanta:60,novanta:90,
    dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,"dieciséis":16,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,noventa:90,
    eins:1,zwei:2,drei:3,vier:4,"fünf":5,fuenf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,"zwölf":12,zwoelf:12,dreizehn:13,vierzehn:14,"fünfzehn":15,sechzehn:16,siebzehn:17,achtzehn:18,neunzehn:19,zwanzig:20,"dreißig":30,dreissig:30,vierzig:40,"fünfzig":50,sechzig:60,neunzig:90
  };
  var SEP=/\n+|[.;!?]+(?=\s|$)|\b(?:next|then|after that|and then|poi|dopo|quindi|successivo|prossimo esercizio|luego|despu[eé]s|siguiente|dann|danach|als n[aä]chstes|n[aä]chste[rs]?)\b/gi;
  var E="(?![a-zà-ÿß])", S0="(?:^|\\s)";   // word edges that also respect à, ä, ß…
  var SETW="(?:sets?|serie|series|s[aä]tze|satz|giri|rounds?)";
  var REPW="(?:reps?|repetitions?|ripetizioni|ripetute|rip|repeticiones|repes|wiederholungen|wdh)";
  var JOIN="(?:of|da|di|de|à|a|mit|zu|per|x|×|by|mal|por)";
  var TO="(?:to|-|–|—|a|al|bis|e|y|o|or|oder|/)";
  var RESTW="(?:rest|resting|recupero|riposo|pausa|descanso|pause)";
  var MIN="(?:min|mins|minute|minutes|minuto|minuti|minutos|minuten|m)";
  var SEC="(?:s|sec|secs|second|seconds|secondo|secondi|segundo|segundos|sekunde|sekunden)";
  var HALF="(?:and a half|e mezzo|e mezza|y medio|y media|einhalb|und ein halb|und eine halbe)";

  function words2num(s){
    s=s.replace(/\b(?:a|an|un|una|uno|ein|eine|einen|einer)\s+(?=(?:min|minute|minuto|minuti|minutos|minuten|mezzo|medio)\b)/gi,"1 ");
    s=s.replace(/\b(?:mezzo minuto|half a minute|medio minuto|eine halbe minute)\b/gi,"30 sec");
    s=s.replace(new RegExp("(^|[^a-zà-ÿß])("+Object.keys(NUM).sort(function(a,b){return b.length-a.length}).join("|")+")(?![a-zà-ÿß])","gi"),function(_,p,m){ return p+String(NUM[m.toLowerCase()]); });
    // "twenty five" / "venti cinque" style pairs
    s=s.replace(/\b([2-9]0) ([1-9])\b/g,function(_,a,b){ return String(+a+ +b); });
    return s;
  }
  function restSeconds(seg){
    var m, re;
    re=new RegExp("(\\d{1,2}):(\\d{2})"+E); if((m=seg.match(re))&&new RegExp(S0+RESTW+E,"i").test(seg)) return {s:+m[1]*60+ +m[2],raw:m[0]};
    re=new RegExp("(?:"+S0+RESTW+"\\s*(?:of|di|de|von)?\\s*)?(\\d+(?:[.,]\\d+)?)\\s*"+MIN+E+"(?:\\s*"+HALF+E+")?(?:\\s*(?:and|e|y|und)?\\s*(\\d+)\\s*"+SEC+E+")?(?:\\s*"+RESTW+E+")?","i");
    if((m=seg.match(re))){
      var s=parseFloat(m[1].replace(",","."))*60+(new RegExp(HALF,"i").test(m[0])?30:0)+(m[2]?+m[2]:0);
      return {s:s,raw:m[0]};
    }
    re=new RegExp("(?:"+S0+RESTW+"\\s*(?:of|di|de|von)?\\s*)?(\\d+)\\s*"+SEC+E+"(?:\\s*"+RESTW+E+")?","i");
    if((m=seg.match(re))) return {s:+m[1],raw:m[0]};
    re=new RegExp(S0+RESTW+"\\s*(\\d+)"+E,"i");
    if((m=seg.match(re))){ var n=+m[1]; return {s:n<=10?n*60:n,raw:m[0]}; }
    return null;
  }
  function setsReps(seg){
    var m, res=[
      // 3 sets of 12 to 15 reps / 3 serie da 12 a 15 / 3 Sätze à 12 bis 15
      new RegExp("(\\d+)\\s*"+SETW+E+"\\s*(?:"+JOIN+E+"\\s*)?(\\d+)(?:\\s*"+TO+"\\s*(\\d+))?(?:\\s*"+REPW+E+")?","i"),
      // 4x10, 4 x 10-12, 4 by 10, 4 per 10, 4 mal 10, 4 por 10
      new RegExp("(\\d+)\\s*(?:x|×|by|per|mal|por|da)\\s*(\\d+)(?:\\s*"+TO+"\\s*(\\d+))?(?:\\s*"+REPW+E+")?","i"),
      // 12 to 15 reps for 3 sets / 10 reps 4 sets
      new RegExp("(\\d+)(?:\\s*"+TO+"\\s*(\\d+))?\\s*"+REPW+E+"\\s*(?:for|per|x|×|in|en|f[uü]r)?\\s*(\\d+)\\s*"+SETW+E,"i")
    ];
    for(var i=0;i<res.length;i++){
      if(!(m=seg.match(res[i]))) continue;
      if(i<2) return {sets:+m[1],min:+m[2],max:m[3]?+m[3]:+m[2],raw:m[0]};
      return {sets:+m[3],min:+m[1],max:m[2]?+m[2]:+m[1],raw:m[0]};
    }
    if((m=seg.match(new RegExp("(\\d+)\\s*"+SETW+E,"i")))) return {sets:+m[1],raw:m[0],noReps:true};
    if((m=seg.match(new RegExp("(\\d+)(?:\\s*"+TO+"\\s*(\\d+))?\\s*"+REPW+E,"i")))) return {min:+m[1],max:m[2]?+m[2]:+m[1],raw:m[0],noSets:true};
    return null;
  }
  function cleanName(s){
    s=(" "+s+" ").replace(new RegExp("(\\s)(?:"+SETW+"|"+REPW+"|"+RESTW+"|"+MIN+"|"+SEC+"|à|x|×)(?=\\s)","gi"),"$1");
    s=s.replace(/[,:\-–—]+/g," ").replace(/\s+/g," ").trim();
    var CON=/^(?:and|e|y|und|with|con|mit|for|per|para|f[uü]r|of|di|da|de|a|al|to|bis|in|en|then|poi|luego|dann)$/i, ws=s.split(" ");
    while(ws.length&&CON.test(ws[0])) ws.shift(); while(ws.length&&CON.test(ws[ws.length-1])) ws.pop(); s=ws.join(" ");
    s=s.replace(/^(?:the|il|lo|la|le|gli|i|el|los|las|der|die|das)\s+/i,"");
    var SMALL=/^(?:in|im|en|per|sul|sulla|alle|de|del|della|delle|di|da|dal|al|ai|alla|a|con|with|on|of|the|mit|am|an|zum|zur|la|el|los|las|y|e|und|and)$/i;
    return s.split(" ").map(function(w,i){ return !w?w:(i>0&&SMALL.test(w))?w.toLowerCase():w.charAt(0).toUpperCase()+w.slice(1); }).join(" ").slice(0,40);
  }
  function parse(text){
    var out=[];
    String(text||"").split(SEP).forEach(function(part){
      if(!part||!part.trim()) return;
      var seg=" "+words2num(part.replace(/[,()]/g," , ").replace(/\s+/g," ").trim())+" ";
      seg=seg.replace(new RegExp("(\\d+)\\s+"+HALF+"\\s+"+MIN+E,"gi"),function(m,n){ return (+n+0.5)+" min"; });
      var r=restSeconds(seg); if(r) seg=seg.replace(r.raw," ");
      var sr=setsReps(seg); if(sr) seg=seg.replace(sr.raw," ");
      var name=cleanName(seg.replace(/\b\d+\b/g," "));
      if(!name&&!sr) return;
      var ex={name:name,sets:3,min:8,max:12,rest:null,guess:{}};
      if(sr){ if(sr.sets) ex.sets=Math.min(10,Math.max(1,sr.sets)); else ex.guess.sets=1;
              if(sr.min){ ex.min=Math.min(60,Math.max(1,Math.min(sr.min,sr.max))); ex.max=Math.min(60,Math.max(sr.min,sr.max)); } else ex.guess.reps=1; }
      else { ex.guess.sets=1; ex.guess.reps=1; }
      if(r){ ex.rest=Math.min(600,Math.max(15,Math.round(r.s/15)*15)); } else ex.guess.rest=1;
      if(!name) ex.guess.name=1;
      out.push(ex);
    });
    return out;
  }
  return {parse:parse};
})();
