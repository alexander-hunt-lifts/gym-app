/* Hunt body outline: front and back, left half drawn and mirrored. Each region reads a CSS variable. */
var BodyMap=(function(){
  var B="#2b2d32", MAIN="#e6c79a", ALSO="#6e6250";
  function sh(d,v){ return '<path d="'+d+'" style="fill:'+(v?"var(--"+v+","+B+")":B)+'"/>'; }
  function el(cx,cy,rx,ry,v){ return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" style="fill:'+(v?"var(--"+v+","+B+")":B)+'"/>'; }
  function rc(x,y,w,hh,v){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="2" style="fill:var(--'+v+','+B+')"/>'; }
  var FRONT=[
    el(50,15,8.5,10.5), '<rect x="45" y="24" width="5" height="6" style="fill:'+B+'"/>',
    sh("M46 28 L35 33.5 L46 35 Z","utr"), el(35.5,41,4.6,7.2,"fd"), el(29.2,40.5,4.4,7.4,"sd"),
    sh("M49.5 36.5 L40.5 37 Q36.5 45 39.5 52 Q44 54.5 49.5 53.5 Z","pec"), el(29,57.5,4.3,9,"bi"),
    sh("M25 67 Q21.5 78 23 90 L28 90 Q31 78 32 68 Z","fa"), el(25.5,95,3.3,4.5),
    rc(43.5,56,5.6,8,"abs"), rc(43.5,65.5,5.6,8,"abs"), rc(43.5,75,5.6,10,"abs"),
    sh("M42 55 L38.5 55.5 Q36.5 70 39 87 L42 88 Z","obl"),
    sh("M38.5 89.5 Q35.5 97 35.3 106 L38.5 104 Q40 96 42.5 90.5 Z","abd"),
    sh("M38.5 104 L35.3 106 Q33.8 121 37.5 136 L41 136 Q39.2 120 42 104.5 Z","vl"),
    sh("M42.5 90.5 Q39.5 105 40 124 L43.5 127.5 Q44.5 108 46 91 Z","rf"),
    sh("M43.5 119 Q41.8 130 44 137 L47 137 Q48.2 128 46.6 118 Z","vm"),
    sh("M46 91 Q44.8 104 46 116.5 Q48.5 107 49.5 91.5 Z","add"),
    sh("M38.5 141 Q35.5 158 39.5 178 L42.5 178 Q41.5 158 42 141 Z","tib"),
    sh("M42 141 Q41.5 158 42.5 178 L45 178 Q47.5 160 45.5 141 Z","calf"), el(42,183,5,3)
  ].join("");
  var BACK=[
    el(50,15,8.5,10.5),
    sh("M50 25 L37 34 L44.5 36.5 L50 36 Z","utr"), sh("M50 36 L44.5 36.5 L46.5 41 L50 48 Z","mtr"),
    sh("M44.5 36.8 L40 39.5 Q39.3 45 42 48.5 L46.5 47 L46.5 41 Z","isp"),
    sh("M46.5 41 L46.5 47.5 L50 56 L50 48 Z","rh"), sh("M46.5 47.5 L48 54.5 L50 63 L50 56 Z","ltr"),
    el(30,40.5,4.6,7.4,"sd"), el(35.8,40.5,3.6,6.4,"rd"),
    sh("M42 48.8 Q38.5 49 38.3 53 Q37.8 64 41 71 Q44 76 47.3 80 L47.3 58.5 Q46.8 51 46.5 48 Z","lat"),
    sh("M50 63.5 L48 56 L47.3 58.5 L47.3 85 L50 87 Z","low"),
    sh("M41 71 Q39.8 78 41.5 85 L47.3 86 L47.3 80 Q44 76 41 71 Z","obl"),
    el(29,57.5,4.3,9,"tri"), sh("M25 67 Q21.5 78 23 90 L28 90 Q31 78 32 68 Z","fa"), el(25.5,95,3.3,4.5),
    sh("M47.3 86 L41.5 85.3 Q38.6 88.5 38.3 93 L44.5 92 Z","gmed"),
    sh("M50 88 Q43 88.3 38.6 94 Q37 100.5 39.5 104.5 Q45 107.5 50 104.5 Z","gmax"),
    sh("M38.5 106 Q35 120 38 137 L40.5 137 Q38.8 121 41.5 106 Z","abd"),
    sh("M41.5 106 Q39 121 40.5 137 L44 137 Q43 121 44.6 106 Z","bf"),
    sh("M44.6 106 Q43.5 122 44 137 L47 137 Q48 124 47.6 106 Z","st"),
    sh("M47.6 106 Q48.6 116 48 128 Q49.3 119 49.6 106 Z","add"),
    sh("M38.5 141 Q34.5 152 38.5 166 Q41 167.5 42.3 166 Q42.6 152 42.2 141 Z","calf"),
    sh("M42.2 141 Q42.6 152 42.3 166 Q44.5 167.5 46 164 Q47.5 152 45.5 141 Z","calf"),
    '<path d="M39 168 L45.5 167 L45 178 L40 178 Z" style="fill:'+B+'"/>', el(42,183,5,3)
  ].join("");
  var n=0;
  /* main, also: arrays of region keys. Returns an SVG string. */
  function svg(main,also,labels){
    n++; var f="bmF"+n, b="bmB"+n, vars=[];
    (also||[]).forEach(function(r){ vars.push("--"+r+":"+ALSO); });
    (main||[]).forEach(function(r){ vars.push("--"+r+":"+MAIN); });
    return '<svg viewBox="0 0 220 200" role="img" aria-label="'+(labels||"")+'" style="'+vars.join(";")+'">'+
      '<defs><g id="'+f+'" style="stroke:#0d0e10;stroke-width:.8">'+FRONT+'</g><g id="'+b+'" style="stroke:#0d0e10;stroke-width:.8">'+BACK+'</g></defs>'+
      '<g transform="translate(5,4)"><use href="#'+f+'"/><use href="#'+f+'" transform="translate(100,0) scale(-1,1)"/></g>'+
      '<g transform="translate(115,4)"><use href="#'+b+'"/><use href="#'+b+'" transform="translate(100,0) scale(-1,1)"/></g></svg>';
  }
  return {svg:svg, MAIN:MAIN, ALSO:ALSO};
})();
