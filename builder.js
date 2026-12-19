/* Hunt program builder: turns a few answers into training days drawn from the exercise library (LIB).
   Pure logic, no DOM. Builder.make(opts, LIB) -> {goal, days:[{tpl, slots:[{id, sets, min, max, rest, role}]}]} */
var Builder=(function(){
  var POOL={
    squat:["hack_squat","leg_press","pendulum_squat","back_squat","smith_squat","goblet_squat","front_squat","bulgarian_split_squat","wall_sit"],
    hinge:["romanian_deadlift","single_leg_rdl","cable_pull_through","back_extension","good_morning","kettlebell_swing"],
    lunge:["bulgarian_split_squat","walking_lunge","reverse_lunge","step_up"],
    quad_iso:["leg_extension","wall_sit","spanish_squat"],
    ham_curl:["seated_leg_curl","lying_leg_curl","nordic_curl","swiss_ball_curl"],
    glute:["hip_thrust","hip_abduction","cable_kickback","glute_bridge","step_up"],
    calf:["standing_calf_raise","seated_calf_raise","leg_press_calf_raise","calf_iso_hold"],
    h_push:["machine_chest_press","flat_db_press","barbell_bench_press","push_up","chest_dip"],
    incline_push:["incline_db_press","incline_machine_press","smith_incline_press","incline_barbell_press","landmine_press","push_up"],
    v_push:["seated_db_press","machine_shoulder_press","landmine_press","overhead_press"],
    chest_iso:["cable_fly","pec_deck","low_to_high_cable_fly"],
    v_pull:["lat_pulldown","close_grip_pulldown","pull_up","chin_up","single_arm_pulldown"],
    h_pull:["chest_supported_row","seated_cable_row","one_arm_db_row","tbar_row","barbell_row"],
    lat_iso:["straight_arm_pulldown","single_arm_pulldown"],
    side_delt:["cable_lateral_raise","machine_lateral_raise","db_lateral_raise","cable_y_raise"],
    rear_delt:["reverse_pec_deck","face_pull","rear_delt_cable_fly","band_pull_apart"],
    biceps:["incline_db_curl","bayesian_cable_curl","preacher_curl","ez_bar_curl","hammer_curl","cable_curl","spider_curl"],
    triceps:["overhead_cable_extension","rope_pushdown","db_overhead_extension","bar_pushdown","skull_crusher","cross_body_extension"],
    core:["cable_crunch","hanging_leg_raise","pallof_press","ab_wheel","reverse_crunch","dead_bug","plank","side_plank"],
    p_lower:["box_jump","broad_jump","trap_bar_jump","kettlebell_swing","pogo_jumps"],
    p_upper:["med_ball_chest_pass","med_ball_rotational_throw","med_ball_slam"],
    s_squat:["back_squat","hack_squat","smith_squat","leg_press","goblet_squat"],
    s_squat2:["tempo_squat","front_squat","paused_squat","back_squat","hack_squat","goblet_squat"],
    s_bench:["barbell_bench_press","machine_chest_press","flat_db_press","push_up"],
    s_bench2:["paused_bench_press","close_grip_bench","incline_barbell_press","flat_db_press","push_up"],
    s_dl:["deadlift","paused_deadlift","romanian_deadlift","single_leg_rdl","kettlebell_swing"],
    s_ohp:["overhead_press","machine_shoulder_press","seated_db_press","landmine_press"],
    mob_lower:["worlds_greatest_stretch","hip_90_90","ankle_rock","couch_stretch","deep_squat_hold"],
    mob_upper:["band_pull_apart","open_book","band_dislocate"],
    mob_spine:["cat_cow","open_book"],
    prev_lower:["copenhagen_plank","spanish_squat","hamstring_bridge_hold","calf_iso_hold","wall_sit"],
    prev_upper:["cable_external_rotation","dead_hang","face_pull"],
    prev_back:["bird_dog","dead_bug","side_plank"],
    f_squat:["leg_press","goblet_squat","pendulum_squat","hack_squat","wall_sit"],
    f_hinge:["cable_pull_through","back_extension","glute_bridge","hip_thrust"],
    f_lunge:["reverse_lunge","step_up"],
    f_push:["push_up","machine_chest_press","incline_machine_press","flat_db_press"],
    f_pull:["chest_supported_row","seated_cable_row","one_arm_db_row","lat_pulldown"]
  };
  /* day templates: kind decides add-ons (upper, lower, full) */
  var TPL={
    FA:{name:"Full Body",focus:"Whole body",kind:"full",s:["squat","h_push","v_pull","hinge","side_delt","biceps","triceps","calf","core"]},
    FB:{name:"Full Body",focus:"Whole body",kind:"full",s:["hinge","incline_push","h_pull","lunge","side_delt","rear_delt","triceps","biceps","core"]},
    FC:{name:"Full Body",focus:"Whole body",kind:"full",s:["squat","v_push","v_pull","ham_curl","chest_iso","side_delt","biceps","calf"]},
    UA:{name:"Upper",focus:"Chest, back, shoulders and arms",kind:"upper",s:["incline_push","v_pull","side_delt","h_pull","chest_iso","rear_delt","biceps","triceps"]},
    UB:{name:"Upper",focus:"Chest, back, shoulders and arms",kind:"upper",s:["h_push","h_pull","v_push","v_pull","side_delt","lat_iso","triceps","biceps"]},
    LA:{name:"Lower",focus:"Quads, hamstrings, glutes and calves",kind:"lower",s:["squat","ham_curl","lunge","quad_iso","glute","calf","core"]},
    LB:{name:"Lower",focus:"Quads, hamstrings, glutes and calves",kind:"lower",s:["hinge","squat","ham_curl","glute","quad_iso","calf","core"]},
    PU:{name:"Push",focus:"Chest, shoulders and triceps",kind:"upper",s:["incline_push","h_push","side_delt","v_push","chest_iso","triceps","triceps"]},
    PL:{name:"Pull",focus:"Back, rear delts and biceps",kind:"upper",s:["v_pull","h_pull","rear_delt","lat_iso","biceps","h_pull","biceps"]},
    LE:{name:"Legs",focus:"Quads, hamstrings, glutes and calves",kind:"lower",s:["squat","hinge","quad_iso","ham_curl","glute","calf","core"]},
    SFA:{name:"Strength",focus:"Strength and power, whole body",kind:"full",s:["p_lower","s_squat","s_bench","h_pull","side_delt","ham_curl","triceps"]},
    SFB:{name:"Strength",focus:"Strength and power, whole body",kind:"full",s:["p_upper","s_dl","s_ohp","v_pull","incline_push","biceps","core"]},
    SFC:{name:"Strength",focus:"Strength and power, whole body",kind:"full",s:["p_lower","s_squat2","h_push","h_pull","hinge","side_delt","core"]},
    SUA:{name:"Upper",focus:"Strength and power, upper body",kind:"upper",s:["p_upper","s_bench","h_pull","s_ohp","v_pull","side_delt","triceps","biceps"]},
    SUB:{name:"Upper",focus:"Strength and power, upper body",kind:"upper",s:["p_upper","s_bench2","v_pull","h_pull","side_delt","rear_delt","triceps","biceps"]},
    SLA:{name:"Lower",focus:"Strength and power, lower body",kind:"lower",s:["p_lower","s_squat","hinge","lunge","ham_curl","calf","core"]},
    SLB:{name:"Lower",focus:"Strength and power, lower body",kind:"lower",s:["p_lower","s_dl","squat","ham_curl","glute","calf","core"]},
    RA:{name:"Full Body",focus:"Mobility, prevention and strength",kind:"full",s:["mob_lower","mob_upper","f_squat","f_pull","f_push","prev_lower","prev_upper","core"]},
    RB:{name:"Full Body",focus:"Mobility, prevention and strength",kind:"full",s:["mob_spine","mob_lower","f_hinge","f_pull","glute","prev_lower","prev_back","rear_delt"]},
    RC:{name:"Full Body",focus:"Mobility, prevention and strength",kind:"full",s:["mob_upper","mob_lower","f_lunge","f_push","f_pull","prev_upper","prev_lower","core"]}
  };
  var SPLIT={
    hyp:{2:["FA","FB"],3:["FA","FB","FC"],4:["UA","LA","UB","LB"],5:["UA","LA","PU","PL","LE"],6:["PU","PL","LE","PU","PL","LE"]},
    str:{2:["SFA","SFB"],3:["SFA","SFB","SFC"],4:["SUA","SLA","SUB","SLB"],5:["SUA","SLA","PU","PL","LE"],6:["SUA","SLA","SUB","SLB","UA","LA"]},
    res:{2:["RA","RB"],3:["RA","RB","RC"],4:["RA","RB","RC","RA"],5:["RA","RB","RC","RA","RB"],6:["RA","RB","RC","RA","RB","RC"]}
  };
  var DOW={2:["Mon","Thu"],3:["Mon","Wed","Fri"],4:["Mon","Tue","Thu","Fri"],5:["Mon","Tue","Wed","Fri","Sat"],6:["Mon","Tue","Wed","Thu","Fri","Sat"]};
  var EQOK={gym:null,db:["dumbbell","bodyweight"],bw:["bodyweight"]};
  var BAND=["band_pull_apart","band_dislocate","spanish_squat"];
  var EXTRA={db:BAND.concat(["ab_wheel"]),bw:BAND.concat(["bulgarian_split_squat","reverse_lunge","walking_lunge","step_up","single_leg_rdl"])};
  var BEGINNER_NO=["deadlift","paused_deadlift","paused_bench_press","paused_squat","tempo_squat","front_squat","good_morning","jm_press","nordic_curl","trap_bar_jump","barbell_row","tbar_row","pogo_jumps"];
  var VARIANTS=["paused_bench_press","paused_squat","tempo_squat","paused_deadlift"];
  var PROT_NO={
    knees:["back_squat","tempo_squat","paused_squat","front_squat","smith_squat","walking_lunge","bulgarian_split_squat","box_jump","broad_jump","pogo_jumps","trap_bar_jump","deep_squat_hold"],
    back:["deadlift","paused_deadlift","good_morning","barbell_row","tbar_row","back_squat","tempo_squat","paused_squat","front_squat","overhead_press","kettlebell_swing","med_ball_slam","trap_bar_jump"],
    shoulders:["barbell_bench_press","paused_bench_press","incline_barbell_press","chest_dip","overhead_press","cable_upright_row","skull_crusher","jm_press","close_grip_bench","band_dislocate"]
  };
  var PROT_ADD={knees:{lower:["spanish_squat","wall_sit","tibialis_raise"]},back:{lower:["bird_dog","dead_bug"]},shoulders:{upper:["cable_external_rotation","face_pull","band_pull_apart"]}};
  var FOCUS={
    shoulders:{labels:["side_delts","front_delts","rear_delts"],extra:{upper:"side_delt",full:"side_delt"}},
    chest:{labels:["chest","upper_chest"],extra:{upper:"chest_iso",full:"incline_push"}},
    back:{labels:["lats","rhomboids","mid_traps"],extra:{upper:"lat_iso",full:"h_pull"}},
    arms:{labels:["biceps","triceps","brachialis","forearms"],extra:{upper:"biceps",full:"triceps"}},
    glutes:{labels:["glutes","glute_med"],extra:{lower:"glute",full:"glute"}},
    legs:{labels:["quads","hamstrings","calves","adductors"],extra:{lower:"quad_iso",full:"ham_curl"}},
    core:{labels:["abs","obliques","core"],extra:{upper:"core",lower:"core",full:"core"}}
  };

  function make(o,LIB){
    var by={}; LIB.forEach(function(e){ by[e.id]=e; });
    var seed=o.seed||0, used={}, ban={};
    BEGINNER_NO.forEach(function(id){ if(o.exp==="beg") ban[id]=1; });
    if(o.exp!=="adv") VARIANTS.forEach(function(id){ ban[id]=1; });
    (o.prot||[]).forEach(function(p){ (PROT_NO[p]||[]).forEach(function(id){ ban[id]=1; }); });
    var eqok=EQOK[o.eq||"gym"];
    function ok(id){ var e=by[id]; return e&&!ban[id]&&(!eqok||eqok.indexOf(e.eq)>=0||(EXTRA[o.eq]||[]).indexOf(id)>=0); }
    function pick(pat,dayIds,fixedFirst){
      var list=(POOL[pat]||[pat]).filter(function(id){ return ok(id)&&dayIds.indexOf(id)<0; });
      if(!list.length) return null;
      if(fixedFirst) return list[0];
      var k=Math.min(list.length,4), n=(used[pat]||0)+seed; used[pat]=(used[pat]||0)+1;
      return list[n%k];
    }
    function rx(id,role){
      var e=by[id], sets=e.sets, min=e.min, max=e.max, rest=e.rest, compound=e.kind==="compound";
      if(role==="main"){ sets=o.exp==="adv"?4:3; rest=180;
        if(e.eq!=="barbell"){ min=o.exp==="beg"?8:6; max=o.exp==="beg"?10:8; }
        else if(o.exp==="beg"){ min=6; max=8; } else if(o.exp==="adv"){ min=3; max=5; } else { min=4; max=6; } }
      else if(role==="warm"){ sets=1; }
      else if(role==="prev"||role==="power"){ sets=Math.min(sets,3); }
      else if(o.goal==="res"){ sets=Math.min(sets,compound?3:2); }
      else if(o.exp==="beg"){ sets=compound?3:2; }
      else if(o.exp==="adv"&&compound&&role==="lead"){ sets=Math.min(4,sets+1); }
      return {id:id,sets:sets,min:min,max:max,rest:rest,role:role||"",sec:!!e.sec};
    }
    function cost(s){ var work=s.sec?s.max:40; return s.sets*(work+(s.role==="warm"?20:s.rest))/60; }
    var tpls=SPLIT[o.goal][o.days], focusLabels=[];
    (o.focus||[]).forEach(function(f){ focusLabels=focusLabels.concat(FOCUS[f].labels); });
    var days=tpls.map(function(key,di){
      var T=TPL[key], slots=T.s.slice(), ids=[], out=[], budget=(o.time||60)-5, head=[], tail=[];
      /* sex: a gentle default emphasis, only when no focus was chosen */
      if(!(o.focus||[]).length){
        if(o.sex==="f"&&T.kind!=="upper"&&slots.indexOf("glute")<0) slots.splice(Math.min(2,slots.length),0,"glute");
        if(o.sex==="m"&&T.kind!=="lower"){ var i=slots.indexOf("side_delt"); if(i>2){ slots.splice(i,1); slots.splice(2,0,"side_delt"); } }
      }
      (o.focus||[]).forEach(function(f){ var x=FOCUS[f].extra[T.kind]; if(x) slots.splice(Math.min(3,slots.length),0,x); });
      /* add-ons */
      if(o.add&&o.add.warm&&o.goal!=="res"){ head.push([T.kind==="upper"?"mob_upper":"mob_lower","warm"]); head.push([T.kind==="lower"?"mob_spine":T.kind==="upper"?"mob_spine":"mob_upper","warm"]); }
      if(o.add&&o.add.power&&o.goal==="hyp") head.push([T.kind==="upper"?"p_upper":"p_lower","power"]);
      if(o.add&&o.add.core&&slots.indexOf("core")<0) tail.push(["core","core"]);
      if(o.add&&o.add.prev) tail.push([T.kind==="upper"?"prev_upper":T.kind==="lower"?"prev_lower":(di%2?"prev_upper":"prev_lower"),"prev"]);
      (o.prot||[]).forEach(function(p){ var a=PROT_ADD[p], list=a&&(a[T.kind]||(T.kind==="full"?(a.lower||a.upper):null)); if(list) tail.push([list,"prev"]); });
      function take(pat,role,first){
        var arr=Array.isArray(pat)?pat.filter(function(x){ return ok(x)&&ids.indexOf(x)<0; }):null;
        var id=arr?arr[(di+seed)%Math.max(1,arr.length)]:pick(pat,ids,first);
        if(!id) return null; ids.push(id); return rx(id,role);
      }
      var H=head.map(function(x){ return take(x[0],x[1]); }).filter(Boolean);
      var Tl=tail.map(function(x){ return take(x[0],x[1]); }).filter(Boolean);
      var used0=H.concat(Tl).reduce(function(a,s){ return a+cost(s); },0);
      var mid=[], lead=0;
      slots.forEach(function(pat){
        var strength=pat.indexOf("s_")===0, power=pat.indexOf("p_")===0;
        if(power&&o.goal!=="str") return;
        var s=take(pat,strength?"main":power?"power":(lead<2?"lead":""),strength);
        if(!s) return;
        var e=by[s.id];
        if(focusLabels.length&&e.main.some(function(l){ return focusLabels.indexOf(l)>=0; })&&(s.role===""||s.role==="lead")) s.sets=Math.min(4,s.sets+1);
        if(!power) lead++;
        if(used0+cost(s)>budget&&mid.length>=3){ ids.splice(ids.indexOf(s.id),1); return; }
        used0+=cost(s); mid.push(s);
      });
      return {tpl:key,name:T.name,focus:T.focus,kind:T.kind,slots:H.concat(mid,Tl),minutes:Math.round(used0+5)};
    });
    /* letters only where a kind of day repeats: Upper A, Upper B; a single Push stays Push */
    var seen={}, cnt={}; days.forEach(function(d){ seen[d.name]=(seen[d.name]||0)+1; });
    days.forEach(function(d){ if(seen[d.name]>1){ cnt[d.name]=(cnt[d.name]||0)+1; d.letter="ABCDEF"[cnt[d.name]-1]; } });
    return {goal:o.goal,days:days,dow:DOW[o.days]};
  }
  return {make:make};
})();
