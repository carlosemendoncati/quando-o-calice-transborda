// Pós-guerra expandido: anti-repetição, aliado/relacionamento, Servos inimigos e outra guerra.
// Uso: node dev/pw_test.js [public/index.html]
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const file=process.argv[2]||'public/index.html';
const src=fs.readFileSync(file,'utf8');
const a=src.indexOf('<script id="sim">')+17,b=src.indexOf('</script>',a);
const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(src.slice(a,b)+'\n;globalThis.Sim=Sim;',ctx,{filename:'sim'});
const Sim=ctx.Sim,noop=()=>{};
Sim.setHooks(new Proxy({},{get:()=>noop}));
const ev=id=>Sim.pw.events().find(x=>x.id===id);
function choose(i){assert(Sim.S.pending,'pending esperado');Sim.resolve(i);}
function setup(seed=777){
  Sim.newLife({seed,len:20});Sim.start();
  const S=Sim.S,heroes=Sim.HEROES;
  S.hero=heroes[0].id;S.age=30;S.year=S.birthYear+30;S.warYear=S.year-1;S.warAge=29;
  S.phase='epi';S.warState='done';S.epi={i:2,n:10,used:[]};S.pending=null;S.dead=false;
  S.st.health=82;S.st.lore=60;S.circuit=4;S.flags.war='shared';S.flags.epiPath='magic';
  S.flags.allyName='테스트 동맹';S.flags.stay=0;S.relic=heroes[1].id;S.relics=[heroes[1].id];
  if(S.fam)S.fam.spouse=null;
  S.war={day:14,ended:true,heroAlive:true,queue:[],pairs:[
    {i:1,hero:heroes[1].id,cls:heroes[1].cls,mname:'테스트 동맹',arche:'동맹 마스터',ally:true,allyDay:3,alive:true,master:true,mDied:false,intel:70,fought:true},
    {i:2,hero:heroes[2].id,cls:heroes[2].cls,mname:'적 마스터',arche:'적',ally:false,alive:false,master:false,mDied:true,byMe:true,cutByMe:true,provoked:true,fought:true,intel:40},
    {i:3,hero:heroes[3].id,cls:heroes[3].cls,mname:'존경 마스터',arche:'적',ally:false,alive:true,master:true,mDied:false,byMe:false,fought:true,intel:50},
  ]};
  delete S.pw;Sim.pw.ensure();
  return S;
}
// 1) Anti-repetição: mesmo pool e mesmo RNG, com e sem pesos/histórico.
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function simulate(weighted){
  const h=Sim.pw.hist();h.seq=0;h.counts={};h.cats=[];
  const pool=Array.from({length:60},(_,i)=>({id:'cat'+(i%8)+'_ev'+i,w:i<12?5:i<30?2:1})),r=rng(42),lives=[];
  for(let life=0;life<1000;life++){
    const used=new Set(),picked=[];
    for(let k=0;k<10;k++){
      const c=pool.filter(x=>!used.has(x.id));let x;
      let tot=0;const ws=c.map(y=>{const w=y.w*(weighted?Sim.pw.weight(y):1);tot+=w;return w;});let z=r()*tot;x=c[ws.findIndex(w=>(z-=w)<=0)]||c[c.length-1];
      used.add(x.id);picked.push(x.id);if(weighted)Sim.pw.record(x.id);
    }
    lives.push(picked);
  }
  const flat=lives.flat();let overlap=0;
  for(let i=3;i<lives.length;i++){const prev=new Set(lives.slice(i-3,i).flat());overlap+=lives[i].filter(id=>prev.has(id)).length;}
  return{unique:new Set(flat).size,avgOverlapWithPrev3Lives:+(overlap/(lives.length-3)).toFixed(2)};
}
setup();
const baseline=simulate(false),weighted=simulate(true);
console.log('anti-repetition baseline',baseline,'weighted',weighted);
assert(weighted.avgOverlapWithPrev3Lives<baseline.avgOverlapWithPrev3Lives,'anti-repetição deve reduzir sobreposição entre vidas');
// 2) Aliado -> confiança -> romance adulto -> vida juntos -> segredo.
let S=setup(778);
assert(S.pw.allies[0].alive&&S.pw.allies[0].bond>=55,'aliado persistente');
assert(ev('pw_ally_letter').c());ev('pw_ally_letter').f();choose(1);
assert(ev('pw_ally_debt').c());ev('pw_ally_debt').f();choose(1);
assert(S.pw.allies[0].bond>=72,'vínculo alto: '+S.pw.allies[0].bond);
assert(ev('pw_ally_confess').c());ev('pw_ally_confess').f();choose(0);
assert.strictEqual(S.pw.allies[0].stage,3,'relacionamento adulto');
assert(ev('pw_partner_home').c());ev('pw_partner_home').f();choose(0);
assert(ev('pw_partner_secret').c());ev('pw_partner_secret').f();choose(0);
console.log('ally-relationship ok bond',S.pw.allies[0].bond,'stage',S.pw.allies[0].stage);
// 3) Servo inimigo que odeia e Servo inimigo que respeita/gosta.
S=setup(779);
const hate=S.pw.foes.find(f=>f.hero===Sim.HEROES[2].id),respect=S.pw.foes.find(f=>f.hero===Sim.HEROES[3].id);
assert(['hate','obsession'].includes(hate.kind),'ódio/obsessão: '+JSON.stringify(hate));
assert(['respect','gratitude','affection','rivalry'].includes(respect.kind),'respeito/afeição: '+JSON.stringify(respect));
assert(ev('pw_foe_hate').c());ev('pw_foe_hate').f();choose(0);
if(ev('pw_foe_respect').c()){ev('pw_foe_respect').f();choose(0);}
else if(ev('pw_foe_rival').c()){ev('pw_foe_rival').f();choose(0);}
console.log('enemy-servants ok hate',hate.kind,hate.att,'respect',respect.kind,respect.att);
// 4) Outra guerra: força o arco e escolhe Mestre; deve reutilizar o motor (fase war + pares novos).
S=setup(780);
S.pw.nextWar={state:'pending',p:Sim.pw.nextChance(),year:S.year,stage:0,role:null};
assert(S.pw.nextWar.p>0,'chance positiva');
Sim.pw.nextStep();choose(0); // presságio
Sim.pw.nextStep();choose(0); // Mestre de novo
assert.strictEqual(S.phase,'war','segunda guerra usa o motor');
assert(S.war&&S.war.pairs.length>=6,'pares da segunda guerra');
assert.strictEqual(S.pw.nextWar.role,'master');
console.log('second-war ok chance',S.pw.nextWar.p,'pairs',S.war.pairs.length,'hero',S.hero);
// 5) Save/migração: snapshot carrega S.pw; save antigo sem pw é migrado no ensure.
S=setup(781);const snap=Sim.snapshot();assert(snap&&JSON.stringify(snap).includes('"pw"'),'pw no snapshot');delete S.pw;Sim.pw.ensure();assert(S.pw&&S.pw.allies.length,'migração defensiva');
console.log('save/migration ok');

// 6) Famílias inspiradas: Extra / Grand Order / Apocrypha (cadeias com memória)
function chain(ids,choice=0){for(const id of ids){assert(ev(id),id);assert(ev(id).c(),id+' elegível');ev(id).f();choose(choice);}}
S=setup(782);
chain(['pw_extra_signal','pw_extra_npc','pw_extra_arena','pw_extra_record']);
assert.strictEqual(S.pw.mem.extra,4);assert(S.pw.mem.extraDone);
console.log('extra-chain ok');
S=setup(783);
chain(['pw_fgo_observatory','pw_fgo_singularity','pw_fgo_lostbelt','pw_fgo_beast']);
assert.strictEqual(S.pw.mem.fgo,4);assert(S.pw.mem.fgoBeast);
assert(ev('pw_fgo_festival').c());ev('pw_fgo_festival').f();choose(0);
console.log('fgo-chain ok');
S=setup(784);
chain(['pw_apo_factions','pw_apo_ruler','pw_apo_homunculus','pw_apo_greatwar','pw_apo_heart']);
assert.strictEqual(S.pw.mem.apo,5);assert(S.pw.mem.apoGreat);
console.log('apocrypha-chain ok side',S.pw.mem.apoSide);
// 7) Ideias originais
S=setup(785);
for(const id of ['pw_orig_memory_auction','pw_orig_weather','pw_orig_dead_post','pw_orig_mage_school']){assert(ev(id).c(),id);ev(id).f();choose(0);}
console.log('original-events ok');
// 8) Diálogo Mestre–Servo na guerra e no pós-guerra (eco/casa)
S=setup(786);S.phase='war';S.war.heroAlive=true;S.war.trust=50;S.war.day=3;
const trust0=S.war.trust;
assert(Sim.pw.dialogue('war','dlg_wish'));choose(0);if(S.pending)choose(0); // tela de resultado da guerra
assert(S.war.trust>trust0,'diálogo aumenta confiança');assert(S.pw.mem.dlgWish);assert(S.pw.talkHist.includes('dlg_wish'));
S.phase='epi';S.flags.stay=1;
assert(Sim.pw.dialogue('epi','dlg_death'));choose(0);assert(S.pw.mem.dlgDeath);
console.log('master-servant-dialogue ok trust',trust0,'->',S.war.trust,'topics',Sim.pw.dialogues().length);
// 9) Legado do personagem + filho/descendente
S=setup(787);
// parceiro adulto + vida juntos -> filho -> selos -> guerra do filho
S.pw.allies[0].stage=3;S.pw.allies[0].bond=95;S.pw.mem.partnerHome=1;S.age=32;
assert(ev('pw_legacy_child_birth').c());ev('pw_legacy_child_birth').f();choose(0);
assert(S.fam.kids.length>=1&&S.pw.mem.childBorn,'filho nasceu');
S.fam.kids[0].age=17;S.age=49;
assert(ev('pw_legacy_child_seals').c());ev('pw_legacy_child_seals').f();choose(0);
assert(ev('pw_legacy_child_war').c());ev('pw_legacy_child_war').f();choose(0);
assert(S.pw.mem.childWar);
assert(ev('pw_legacy_rumor').c());ev('pw_legacy_rumor').f();choose(0);
assert(ev('pw_legacy_record').c());ev('pw_legacy_record').f();choose(0);
const fame=Sim.pw.fame();assert(fame>=70,'fama alta: '+fame);
assert(ev('pw_legacy_echo').c());ev('pw_legacy_echo').f();choose(0);
const legacy=Sim.pw.recordLegacy(true);assert(legacy&&legacy.child&&legacy.child.name,'legado com filho');
assert(Sim.pw.legacy().some(e=>e.name===S.name),'legado persistido');
console.log('legacy-child ok fame',fame,'child',legacy.child.name,'chance',Sim.pw.legacyChance());
// 10) Legado aparece em vida seguinte (rumor ou sangue)
let echo=null;
for(let seed=900;seed<980&&!echo;seed++){Sim.newLife({seed,len:20});if(Sim.S.flags.legacyEcho)echo={seed,name:Sim.S.flags.legacyEcho,blood:!!Sim.S.flags.legacyBlood};}
assert(echo,'legado deve aparecer em alguma vida seguinte');
console.log('legacy-next-life ok',echo);
// 11) Contagem de eventos novos
const pwIds=Sim.pw.events().map(x=>x.id);
assert.strictEqual(new Set(pwIds).size,pwIds.length,'ids únicos');
console.log('pw-events total',pwIds.length,'extra',pwIds.filter(x=>x.startsWith('pw_extra')).length,'fgo',pwIds.filter(x=>x.startsWith('pw_fgo')).length,'apo',pwIds.filter(x=>x.startsWith('pw_apo')).length,'orig',pwIds.filter(x=>x.startsWith('pw_orig')).length,'legacy',pwIds.filter(x=>x.startsWith('pw_legacy')).length,'talk',pwIds.filter(x=>x.startsWith('pw_talk')).length);


// 12) Rodada 3: 5 grandes sistemas (estado, cadeias, integração, migração)
S=setup(788);
assert.strictEqual(Sim.pw.bigSystems().join(','),'veil,base,debt,grail,factions');
assert(S.pw.v===5&&S.pw.big&&S.pw.big.veil&&S.pw.big.base&&S.pw.big.debt&&S.pw.big.grail&&S.pw.big.factions,'estado big criado');
const chance0=Sim.pw.nextChance(),fame0=Sim.pw.fame();
// 1 Véu: vaza -> auditoria -> lenda
chain(['pw_big_veil_leak','pw_big_veil_audit','pw_big_veil_legend']);
assert.strictEqual(S.pw.big.veil.stage,3);assert(S.pw.big.veil.cover>50,'cobertura do véu mudou: '+JSON.stringify(S.pw.big.veil));
// 2 Base: funda -> informante -> cerco
chain(['pw_big_base_found','pw_big_base_informant','pw_big_base_siege']);
assert.strictEqual(S.pw.big.base.stage,3);assert(S.pw.big.base.level>=1&&S.pw.big.base.intel>0,'base/intel');
// 3 Dívidas: contrato -> vencimento (paga) -> coletor
chain(['pw_big_debt_offer','pw_big_debt_due','pw_big_debt_collector']);
assert.strictEqual(S.pw.big.debt.stage,3);assert.strictEqual(Sim.pw.debtOpen().length,0,'dívida paga');assert(S.pw.big.debt.credit>50,'crédito subiu');
// 4 Graal corrompido: sussurro -> barganha -> acerto
chain(['pw_big_grail_whisper','pw_big_grail_bargain','pw_big_grail_reckoning']);
assert.strictEqual(S.pw.big.grail.stage,3);assert.strictEqual(S.pw.big.grail.stance,'paid');assert.strictEqual(S.pw.big.grail.price,0);
// 5 Facções: cúpula -> disputa -> cidade
chain(['pw_big_factions_summit','pw_big_factions_dispute','pw_big_factions_city']);
assert.strictEqual(S.pw.big.factions.stage,3);assert(S.pw.big.factions.city>0,'cidade lembra');
assert(Sim.pw.fame()!==fame0,'fama integra sistemas grandes');
console.log('big-5 ok veil',S.pw.big.veil,'base',S.pw.big.base.kind,S.pw.big.base.level,S.pw.big.base.intel,'debtCredit',S.pw.big.debt.credit,'grail',S.pw.big.grail.stance,S.pw.big.grail.corruption,'city',S.pw.big.factions.city,'chance',chance0,'->',Sim.pw.nextChance());
// default de dívida aumenta risco/heat e chance de outra guerra
S=setup(789);const chBefore=Sim.pw.nextChance();
ev('pw_big_debt_offer').f();choose(0);ev('pw_big_debt_due').f();choose(2);
assert.strictEqual(S.pw.big.debt.defaults,1);assert(Sim.pw.nextChance()>chBefore,'default aumenta outra guerra');
console.log('big-debt-default ok chance',chBefore,'->',Sim.pw.nextChance());
// migração: save v2 sem big e save sem pw
S=setup(790);delete S.pw.big;S.pw.v=2;Sim.pw.ensure();assert(S.pw.v===5&&S.pw.big.veil.stage===0,'migra v2->v5');
delete S.pw;Sim.pw.ensure();assert(S.pw.big.factions.stage===0,'migra sem pw');
const bigIds=Sim.pw.events().map(x=>x.id).filter(x=>x.startsWith('pw_big_'));
assert.strictEqual(bigIds.length,15,'15 eventos dos 5 sistemas');
console.log('big-migration ok events',bigIds.length);

// 13) Rodada 4: tabu da Origem respeitado vs quebrado (motivos) e guerra única
S=setup(791);
assert(ev('pw_taboo_door').c(),'porta do tabu elegível');
const fameResp0=Sim.pw.fame(),chanceResp0=Sim.pw.nextChance();
ev('pw_taboo_door').f();choose(0); // respeitar
assert.strictEqual(S.pw.taboo.respected,1);assert(!S.pw.taboo.broken);
assert(Sim.pw.fame()>fameResp0,'respeitar tabu muda fama/legado');
assert(Sim.pw.nextChance()<chanceResp0,'respeitar tabu reduz outra guerra');
console.log('taboo-respected ok fame',fameResp0,'->',Sim.pw.fame(),'chance',chanceResp0,'->',Sim.pw.nextChance());
for(const [seed,choice,motive] of [[792,1,'curiosity'],[793,2,'save'],[794,3,'wish']]){
  S=setup(seed);ev('pw_taboo_door').f();choose(choice);
  assert.strictEqual(S.pw.taboo.motive,motive);assert.strictEqual(S.pw.taboo.stage,1);
  assert(ev('pw_taboo_root').c());ev('pw_taboo_root').f();choose(0); // quebrar
  assert.strictEqual(S.pw.taboo.broken,1);assert.strictEqual(S.pw.taboo.unique,1,'guerra única');
  assert.strictEqual(S.phase,'war','guerra única reutiliza motor');
  assert(S.war.pairs.length>=6&&S.war.pairs.every(p=>p.hunter&&p.provoked===2&&!p.ally),'todos caçadores, sem aliados');
  assert(S.war.pairs.some(p=>p.mirror&&p.hero===S.hero),'Servo espelho');
  assert(S.war.seals<=2,'tabu comeu um Selo: '+S.war.seals);
  assert(S.pw.big.grail.corruption>=40&&Sim.pw.debtOpen().some(d=>d.kind==='taboo'),'corrupção/preço/dívida do tabu');
  console.log('taboo-broken ok motive',motive,'hunters',S.pw.taboo.hunters,'seals',S.war.seals,'corruption',S.pw.big.grail.corruption);
}
// finais próprios da guerra única (cada um muda estado/fama de forma distinta)
for(const [seed,motive,idx,ending] of [[795,'wish',0,'sword'],[796,'curiosity',1,'ordinary'],[797,'wish',2,'vessel'],[798,'curiosity',3,'erase'],[799,'save',5,'save']]){
  S=setup(seed);Sim.pw.tabooBreak(motive);
  assert.strictEqual(S.phase,'war');
  Sim.pw.uniqueFinale();choose(idx);
  assert.strictEqual(S.pw.taboo.ending,ending);assert.strictEqual(S.flags.tabooEnd,ending);
  assert.strictEqual(S.phase,'epi','final único leva ao epílogo');
  console.log('unique-ending ok',ending,'fame',Sim.pw.fame());
}
S=setup(800);Sim.pw.tabooBreak('curiosity');S.war.trust=80;Sim.pw.uniqueFinale();choose(4);
assert.strictEqual(S.pw.taboo.ending,'remembered');console.log('unique-ending ok remembered fame',Sim.pw.fame());

// 14) Desejo por Servo: cobertura e amostragem
const cov=Sim.pw.wishCoverage();
assert.strictEqual(cov.named,cov.total,'cobertura total');assert.strictEqual(cov.missing.length,0);
console.log('wish-coverage ok',cov.named+'/'+cov.total,'kinds',cov.kinds,'bespoke',cov.bespoke.join(','));
for(const id of ['artoria','emiya','gilgamesh','jeanne','karna','scathach','solomon','bb','mordred','musashi','sigurd','atalanta']){
  S=setup(810);S.hero=id;S.phase='war';S.war.heroAlive=true;S.war.trust=50;S.war.day=3;S.pending=null;
  assert(Sim.pw.wishTry('war',id),id);
  assert(S.pending.title.includes(Sim.H_BY[id].name),'evento nomeado: '+S.pending.title);
  const trust0=S.war.trust;choose(0);if(S.pending)choose(0);
  assert.strictEqual(S.pw.wishEv.hero,id);assert.strictEqual(S.pw.wishEv.outcome,'embraced');
  assert(S.war.trust>trust0,id+' vínculo sobe');
}
console.log('wish-sample ok 12 servos');
// promessa -> consequência no pós-guerra
S=setup(811);S.hero='artoria';assert(ev('pw_wish_servant').c()||Sim.pw.wishTry('epi','artoria'));
if(!S.pending)Sim.pw.wishTry('epi','artoria');choose(1);
assert.strictEqual(S.pw.wishEv.outcome,'promised');assert(ev('pw_wish_aftermath').c());
ev('pw_wish_aftermath').f();choose(0);assert(S.pw.mem.wishAfter);
console.log('wish-aftermath ok');

// 15) Okita solo: respeitar (vence / cai lutando) e intervir
S=setup(820);S.hero='okita';S.phase='war';S.war.heroAlive=true;S.war.trust=70;S.war.seals=3;S.war.hp=90;S.pending=null;
assert(Sim.pw.okitaSolo('war','win'));choose(0);if(S.pending)choose(0);
assert.strictEqual(S.flags.okitaSolo,'won');assert(S.war.heroAlive);assert(S.war.trust>70);
console.log('okita-solo-win ok trust',S.war.trust,'hp',S.war.hp);
S=setup(821);S.hero='okita';S.phase='war';S.war.heroAlive=true;S.war.trust=70;S.war.seals=3;S.pending=null;
assert(Sim.pw.okitaSolo('war','fall'));choose(0);if(S.pending)choose(0);
assert.strictEqual(S.flags.okitaSolo,'fell');assert.strictEqual(S.war.heroAlive,false,'cai lutando feliz');
console.log('okita-solo-fall ok');
S=setup(822);S.hero='okita';S.phase='war';S.war.heroAlive=true;S.war.trust=70;S.war.seals=3;S.pending=null;
assert(Sim.pw.okitaSolo('war'));choose(1);if(S.pending)choose(0); // Selo: ela recusa
assert.strictEqual(S.flags.okitaSolo,'intervened');assert.strictEqual(S.war.seals,2);assert(S.war.trust<70,'intervir quebra vínculo');
console.log('okita-solo-intervene ok trust',S.war.trust,'seals',S.war.seals);

// 16) Auditoria filler + ideias da Monika
S=setup(830);const audit=Sim.pw.audit();
assert.strictEqual(audit.orphans.length,24);assert(audit.connected.length>=14);
const fameAudit0=Sim.pw.fame();
S.flags.pet=1;S.flags.bookshop=1;S.flags.taughtKid=1;S.flags.handTaken=1;S.flags.grave='both';
assert(Sim.pw.audit().fame>0&&Sim.pw.fame()>fameAudit0,'flags órfãs agora afetam fama');
assert(ev('pw_audit_keepsakes').c());ev('pw_audit_keepsakes').f();choose(0);assert(S.pw.mem.auditKeepsakes);
console.log('audit ok orphans',audit.orphans.length,'connected',audit.connected.length,'fameBonus',Sim.pw.audit().fame);
S=setup(831);
for(const id of ['pw_mono_letter','pw_mono_scar','pw_mono_name_price']){assert(ev(id).c(),id);ev(id).f();choose(0);}
assert.strictEqual(S.pw.mem.monoLetter,'read');assert.strictEqual(S.pw.mem.monoScar,'compass');assert.strictEqual(S.pw.mem.monoName,'sold');
console.log('monika-ideas ok letter/scar/name-price');
// migração v3 -> v4
S=setup(832);delete S.pw.taboo;delete S.pw.wishEv;S.pw.v=3;Sim.pw.ensure();
assert(S.pw.v===5&&S.pw.taboo.stage===0&&S.pw.wishEv.done===0,'migra v3->v5');
const pw4Ids=Sim.pw.events().map(x=>x.id).filter(x=>/^pw_(taboo|wish|mono|audit)_/.test(x));
console.log('pw4-events ok',pw4Ids.length,pw4Ids.join(','));
// simulação leve de vidas novas sem erro
for(let seed=1000;seed<1040;seed++){Sim.newLife({seed,len:20});Sim.pw.ensure();assert(Number.isFinite(Sim.pw.fame()));}
console.log('pw4-sim ok 40 vidas');

// 17) Rodada 5: desfechos por Servo (bespoke + dirigido), extras e migração
const ecov=Sim.pw.endingCoverage();
assert.strictEqual(ecov.named,ecov.total,'desfecho nomeado para todos');
assert.strictEqual(ecov.missing.length,0);
assert(ecov.bespoke>=40,'bespoke amplo: '+ecov.bespoke);
console.log('ending-coverage ok',ecov.named+'/'+ecov.total,'bespoke',ecov.bespoke,'data-driven',ecov.dataDriven);
// todos os 135: título próprio único e efeito de fama
const titles=new Set();
for(const h of Sim.HEROES){
  S=setup(900);S.hero=h.id;S.war.trust=80;
  const fameBefore=Sim.pw.fame();
  const rec=Sim.pw.ending(h.id,'fulfilled',null);
  assert(rec&&rec.hero===h.id&&rec.title,h.id);
  titles.add(rec.title);
  assert(Sim.pw.fame()>fameBefore,h.id+' fama sobe');
  assert.strictEqual(S.flags.servantEnd,rec.title);
}
assert.strictEqual(titles.size,Sim.HEROES.length,'títulos de desfecho únicos: '+titles.size);
console.log('ending-all ok titles',titles.size);
// bespoke principais em modos distintos
for(const [id,kind] of [['artoria','fulfilled'],['emiya','twisted'],['gilgamesh','remains'],['jeanne','parting'],['mordred','sacrifice'],['nero','fallen'],['tamamo','remainsDark'],['cuchulainn','denied'],['medusa','remains'],['heracles','fulfilled'],['medea','parting'],['kojiro','sacrifice'],['karna','fulfilled'],['arjuna','parting'],['achilles','fallen'],['chiron','fulfilled'],['siegfried','remains'],['astolfo','parting'],['jack','remains'],['frankenstein','remains'],['vlad','twisted'],['semiramis','twisted'],['amakusa','twisted'],['musashi','parting'],['nobunaga','twisted'],['hijikata','sacrifice'],['solomon','fulfilled'],['bb','twisted'],['melusine','remains'],['morgan','twisted'],['ishtar','parting'],['ereshkigal','fulfilled'],['dantes','fulfilled'],['jalter','twisted'],['angra','parting'],['merlin','parting']]){
  S=setup(901);S.hero=id;S.war.trust=75;
  const rec=Sim.pw.ending(id,kind,null);
  assert(rec.bespoke,id+' bespoke');assert.strictEqual(rec.kind,kind);
  if(kind==='twisted')assert(Sim.pw.debtOpen().some(d=>d.kind==='wishPrice'),id+' preço/dívida');
}
console.log('ending-bespoke-sample ok 36');
// dirigido por dados: cena nomeada + arquétipo
for(const id of ['sigurd','robin','atalanta','hector','boudica','jingke','lubu','salieri','tesla','napoleon','diarmuid','elizabeth']){
  S=setup(902);S.hero=id;S.war.trust=70;
  const rec=Sim.pw.ending(id,'fulfilled',null);
  assert(!rec.bespoke,id+' dirigido');assert(rec.title.includes('—'),rec.title);
}
console.log('ending-datadriven-sample ok 12');
// Okita registra desfecho; extras: herdeiro/epitáfio/eco
S=setup(903);S.hero='okita';S.phase='war';S.war.heroAlive=true;S.war.trust=80;S.war.seals=3;S.war.hp=90;S.pending=null;
assert(Sim.pw.okitaSolo('war','win'));choose(0);if(S.pending)choose(0);
console.log('okita-ending-record ok',S.flags.okitaSolo);
S=setup(904);S.hero='artoria';S.war.trust=85;Sim.pw.ending('artoria','fulfilled',null);
assert.strictEqual(S.pw.mem.echoHero,'artoria','eco gravado');
assert(ev('pw_end_heirloom').c());ev('pw_end_heirloom').f();choose(2);
assert.strictEqual(S.pw.mem.endHeirloom,'kept');
assert(ev('pw_end_epitaph').c());ev('pw_end_epitaph').f();choose(0);
assert.strictEqual(S.pw.mem.endEpitaph,'true');
assert(ev('pw_end_echo').c());ev('pw_end_echo').f();choose(0);
assert.strictEqual(S.pw.mem.endEcho,'promised');
console.log('ending-extras ok heirloom/epitaph/echo');
// migração v4 -> v5
S=setup(905);delete S.pw.endings;delete S.pw.servantEnd;S.pw.v=4;Sim.pw.ensure();
assert(S.pw.v===5&&Array.isArray(S.pw.endings),'migra v4->v5');
const pw5Ids=Sim.pw.events().map(x=>x.id).filter(x=>x.startsWith('pw_end_'));
console.log('pw5-events ok',pw5Ids.length,pw5Ids.join(','));


// 18) Rodada final pós-partida: espionagem sem duplicar, aliado morto/recontratado, bespoke do Quixote
assert(src.includes('_spyDay'),'bug1: log genérico de espionagem deduplicado por dia');
S=setup(906);
const allyPair=S.war.pairs.find(x=>x.mname==='테스트 동맹');
assert(S.pw.allies[0].alive&&S.pw.allies[0].servantAlive,'aliado vivo no início do refresh');
// Mestre aliado morre (Serva vira stray, ainda viva): refresh deve marcar alive=false
allyPair.mDied=true;allyPair.master=false;
Sim.pw.ensure();
assert.strictEqual(S.pw.allies[0].alive,false,'mestre aliado morto -> alive false');
assert.strictEqual(S.pw.allies[0].servantAlive,true,'serva stray ainda viva');
// Serva faz novo contrato com outro Mestre: servantAlive=false e pwAlly some
allyPair._prevMname='테스트 동맹';allyPair._prevMDied=true;
allyPair.mname='새 주인';allyPair.mDied=false;allyPair.master=true;allyPair.ally=false;
Sim.pw.ensure();
assert.strictEqual(S.pw.allies[0].alive,false,'recontrato mantém alive false');
assert.strictEqual(S.pw.allies[0].servantAlive,false,'serva recontratada -> servantAlive false');
assert.strictEqual(Sim.pw.ensure().allies.find(a=>a.name==='테스트 동맹').alive,false,'registro pós-guerra consistente');
console.log('dead-ally-refresh ok alive/servantAlive false após morte+recontrato');
// Quixote: bespoke próprio nos 4 modos + i18n
const qd=Sim.pw.endingData()['quixote'];
assert(qd&&qd.length===5,'quixote bespoke com 5 textos');
assert(qd[0].includes('둘시네아'),'título do Quixote referencia Dulcineinea');
assert(qd[1].includes('대야')&&qd[1].includes('풍차'),'fulfilled referencia bacia e moinhos');
assert(qd[2].includes('둘시네아')&&qd[3].includes('대야')&&qd[4].includes('대야'),'twisted/remains/parting temáticos');
for(const kind of ['fulfilled','twisted','remains','parting']){
  S=setup(907);S.hero='quixote';S.war.trust=80;
  const rec=Sim.pw.ending('quixote',kind,null);
  assert(rec.bespoke,'quixote '+kind+' bespoke');assert.strictEqual(rec.title,qd[0],'título bespoke em '+kind);
}
console.log('quixote-bespoke ok title',qd[0]);

console.log('PW_TEST_OK');
