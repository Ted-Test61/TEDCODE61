/* TEDKOD: original puzzles; existing Supabase RPC contracts remain unchanged. */
(() => {
  'use strict';
  function init() {
    const stage = document.getElementById('arena-stage');
    if (!stage || stage.dataset.gamesInitialized === 'true') return;
    stage.dataset.gamesInitialized = 'true';
    const $ = id => document.getElementById(id);
    const supportedGrades = [5, 6, 7, 8, 9, 10];
    const requestTimeoutMs = 15000;
    const names = {pattern:'Örüntü Avcısı', maze:'Robot Rotası', matrix:'Mantık Matrisi'};
    const descriptions = {
      pattern:'Gizli kuralı bul. Cevabını seç, düşünceni bir sonraki örüntüye taşı.',
      maze:'Bir yol çizmekle başla. Komutlarını sırala, programını çalıştır.',
      matrix:'Bir sembol seç. Olasılıkları ele. Her satır ve sütunu tamamla.'
    };
    const levelCopy = {
      pattern:{explore:'Şekiller ve sayı dizileriyle dört keşif.',challenge:'İç içe diziler, dönüşler ve çok adımlı kurallar.'},
      maze:{explore:'Komutlarla programla; istersen yön kontrolüyle önce keşfet.',challenge:'Yön kontrolü kapalı. Rotanı komutlarla planla ve test et.'},
      matrix:{explore:'Beş sabit ipucuyla dört boşluğu tamamla.',challenge:'Yalnızca üç sabit ipucu. Altı boşluk, tek çözüm.'}
    };
    const rounds = {
      explore:[
        {sequence:['●','◆','●','◆','?'],options:['◆','▲','●','■'],answer:2,tip:'Daire ve eşkenar dörtgen sırayla tekrar ediyor.'},
        {sequence:['2','4','8','16','?'],options:['32','20','24','64'],answer:0,tip:'Her sayı bir öncekinin iki katı.'},
        {sequence:['▲','▲▲','▲▲▲','?'],options:['▲▲','▲▲▲▲','▲','▲▲▲▲▲'],answer:1,tip:'Her adımda bir üçgen ekleniyor.'},
        {sequence:['1','3','6','10','?'],options:['12','13','14','15'],answer:3,tip:'Sayılar arasındaki farklar 2, 3, 4 ve 5.'}
      ],
      challenge:[
        {sequence:['1','4','9','16','?'],options:['20','24','25','32'],answer:2,tip:'Bunlar ardışık sayıların kareleri: 1×1, 2×2, 3×3, 4×4, 5×5.'},
        {sequence:['2','5','4','10','6','15','8','?'],options:['20','16','18','24'],answer:0,tip:'İki dizi iç içe: 2, 4, 6, 8 ve 5, 10, 15, 20.'},
        {visual:true,sequence:[['●','','','◆'],['','●','◆',''],['◆','','','●'],null],options:[['●','','','◆'],['','◆','●',''],['','●','◆',''],['◆','','','●']],answer:1,tip:'Her küçük tahta saat yönünde bir çeyrek tur dönüyor. Sembollerin yerlerini birlikte izle.'},
        {sequence:['1','2','3','5','8','13','?'],options:['18','19','20','21'],answer:3,tip:'Her sayı kendinden önce gelen iki sayının toplamı. 8 + 13 = 21.'}
      ]
    };
    const walls = new Set(['1,0','1,1','1,3','1,5','2,3','3,1','3,3','4,1','4,4']);
    const solution = ['A','B','C','C','A','B','B','C','A'];
    const glyphs = {A:'●',B:'◆',C:'✦','':'?'};
    const symbolNames = {A:'daire',B:'eşkenar dörtgen',C:'yıldız','':'boş'};
    const moves = {U:[-1,0],D:[1,0],L:[0,-1],R:[0,1]};
    const directionNames = {U:'Yukarı',D:'Aşağı',L:'Sola',R:'Sağa'};
    const directionGlyphs = {U:'↑',D:'↓',L:'←',R:'→'};
    const state = {
      session:0,game:null,screen:'closed',difficulty:'explore',name:'',proof:null,saving:false,saved:false,
      round:0,answers:[],roundDone:false,wrong:0,row:0,col:0,path:'',trail:new Set(),
      queue:[],pc:0,activeCommand:-1,collision:-1,running:false,manual:false,
      cells:[],fixed:new Set(),notes:[],selected:'A',pencil:false,matrixMoves:0
    };
    let originButton=null, boardRequest=0, runTimer=null, clockTimer=null, clockStarted=0, elapsed=0;
    let pendingBoard = null;

    // A stalled request must not leave every game control disabled forever.
    // Abort where the SDK supports it; a timeout is never treated as a saved win.
    function requestRpc(name, args) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      let timer;
      const request = Promise.resolve().then(() => {
        const core = window.TEDKOD;
        if (!core || typeof core.client !== 'function') throw new Error('CLIENT_UNAVAILABLE');
        const result = core.client().rpc(name, args);
        return controller && typeof result?.abortSignal === 'function' ? result.abortSignal(controller.signal) : result;
      });
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('REQUEST_TIMEOUT'));
          controller?.abort();
        }, requestTimeoutMs);
      });
      return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
    }

    function element(tag,className,text) {
      const node=document.createElement(tag);
      if(className) node.className=className;
      if(text!==undefined) node.textContent=text;
      return node;
    }
    function button(label,className,handler) {
      const node=element('button',className,label);node.type='button';node.addEventListener('click',handler);return node;
    }
    function announce(message,isError=false) {
      $('arena-feedback').textContent=message;$('arena-feedback').classList.toggle('is-error',isError);
    }
    function progress(done,total,label) {
      const percent=Math.round(Math.min(1,Math.max(0,done/total))*100);
      $('arena-progress').setAttribute('aria-valuenow',String(percent));
      $('arena-progress').setAttribute('aria-valuetext',label||`${done} / ${total} tamamlandı`);
      $('arena-progress-label').textContent=label||`${done} / ${total} tamamlandı`;
      $('arena-progress-bar').style.width=`${percent}%`;
    }
    function screen(name) {
      state.screen=name;
      $('arena-enter').hidden=name!=='enter';$('arena-play').hidden=name!=='play';$('arena-win').hidden=name!=='win';
      $('arena-restart').hidden=name!=='play';
      document.querySelectorAll('[data-difficulty]').forEach(node=>{node.disabled=name==='win'||state.saving;});
    }
    function reveal(target,focusTarget) {
      focusTarget?.focus({preventScroll:true});target.getBoundingClientRect();
      target.scrollIntoView({block:'start',inline:'nearest',behavior:'auto'});
    }
    function elapsedNow(){return elapsed+(clockStarted?performance.now()-clockStarted:0);}
    function formattedTime(ms){const seconds=Math.floor(ms/1000);return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
    function updateClock(){$('arena-time').textContent=formattedTime(elapsedNow());}
    function stopClock(){if(clockTimer)clearInterval(clockTimer);clockTimer=null;if(clockStarted){elapsed+=performance.now()-clockStarted;clockStarted=0;}updateClock();}
    function startClock(){if(state.screen!=='play'||document.hidden||clockTimer)return;clockStarted=performance.now();clockTimer=setInterval(updateClock,1000);updateClock();}
    function stopRun(){if(runTimer)clearTimeout(runTimer);runTimer=null;state.session+=1;state.running=false;}
    function resetRobot(){state.row=0;state.col=0;state.path='';state.trail=new Set(['0,0']);state.pc=0;state.activeCommand=-1;state.collision=-1;}
    function resetPuzzle(){
      state.proof=null;state.saved=false;state.round=0;state.answers=[];state.roundDone=false;state.wrong=0;
      state.queue=[];state.manual=false;resetRobot();
      // All twelve Latin 3×3 grids were enumerated. These three challenge clues
      // have the unique solution ABCCABBCA, identical to the server contract.
      state.fixed=new Set(state.difficulty==='challenge'?[0,4,6]:[0,1,4,5,6]);
      state.cells=solution.map((value,index)=>state.fixed.has(index)?value:'');
      state.notes=Array.from({length:9},()=>new Set());state.selected='A';state.pencil=false;state.matrixMoves=0;
    }
    function updateLevel(){
      document.querySelectorAll('[data-difficulty]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.difficulty===state.difficulty)));
      $('arena-level-description').textContent=levelCopy[state.game]?.[state.difficulty]||'';
    }
    function setSaving(saving){
      state.saving=saving;$('arena-win-fields').disabled=saving;$('arena-save').textContent=saving?'Kaydediliyor…':'Başarımı kaydet';
      ['arena-exit','arena-replay','arena-another','arena-restart'].forEach(id=>{$(id).disabled=saving;});
      document.querySelectorAll('[data-game]').forEach(node=>{node.disabled=saving;});
      document.querySelectorAll('[data-difficulty]').forEach(node=>{node.disabled=saving||state.screen==='win';});
      $('arena-win-form').setAttribute('aria-busy',String(saving));
    }
    function choose(game,source){
      if(!Object.hasOwn(names,game)||state.saving)return;
      stopClock();stopRun();elapsed=0;updateClock();if(source)originButton=source;
      state.game=game;state.name='';resetPuzzle();
      $('arena-title').textContent=names[game];$('arena-description').textContent=descriptions[game];
      $('arena-player-name').value='';$('arena-player-name').removeAttribute('aria-invalid');
      $('arena-start-error').textContent='';$('arena-save-error').textContent='';$('arena-win-form').reset();
      $('arena-win-form').hidden=false;$('arena-save-result').hidden=true;$('arena-content').replaceChildren();
      announce('');screen('enter');setSaving(false);updateLevel();stage.hidden=false;reveal(stage,$('arena-player-name'));
    }
    function close(){
      if(state.saving)return;stopClock();stopRun();state.game=null;state.proof=null;state.screen='closed';stage.hidden=true;
      $('arena-content').replaceChildren();$('arena-enter-form').reset();$('arena-win-form').reset();
      reveal($('arena-cards'),originButton||document.querySelector('[data-game]'));
    }
    function startPlay(){
      stopClock();stopRun();elapsed=0;resetPuzzle();screen('play');announce('');updateLevel();
      $('arena-player-label').textContent=`${state.name} · ${state.difficulty==='challenge'?'Meydan okuma':'Keşif'}`;
      if(state.game==='pattern')renderPattern();if(state.game==='maze')renderMaze();if(state.game==='matrix')renderMatrix();
      startClock();reveal(stage,$('arena-title'));
    }
    function begin(event){
      event.preventDefault();if(!state.game||state.screen!=='enter')return;
      const name=$('arena-player-name').value.trim().replace(/\s+/g,' ');
      if(name.length<2||name.length>40||/[<>\x00-\x1f\x7f]/.test(name)){
        $('arena-start-error').textContent='Adını 2–40 karakter arasında yaz.';$('arena-player-name').setAttribute('aria-invalid','true');$('arena-player-name').focus();return;
      }
      $('arena-start-error').textContent='';$('arena-player-name').removeAttribute('aria-invalid');state.name=name;startPlay();
    }
    function changeLevel(level){
      if(!['explore','challenge'].includes(level)||state.saving||state.screen==='win'||state.difficulty===level)return;
      state.difficulty=level;updateLevel();if(state.screen==='play'){startPlay();announce('Seviye değişti. Yeni bir denemeye başladın.');}
    }
    function win(proof){
      if(state.screen!=='play'||state.proof)return;
      stopClock();stopRun();state.proof=proof;screen('win');
      $('arena-win-title').textContent=`Başardın, ${state.name}!`;
      const explanation={pattern:'Dört farklı kuralı çözdün. İlişkileri görmek, iyi bir algoritmanın ilk adımı.',maze:`Robot hedefe ${state.path.length} geçerli adımda ulaştı. Planla, çalıştır, test et: bir programı böyle geliştirirsin.`,matrix:'Her satır ve sütunda üç farklı sembol var. İpuçlarını birleştirerek tek çözüme ulaştın.'};
      $('arena-win-explanation').textContent=explanation[state.game];
      const summary=$('arena-result-metrics');summary.replaceChildren();
      [`${state.difficulty==='challenge'?'Meydan okuma':'Keşif'} tamamlandı`,`${formattedTime(elapsed)} · bu deneme`,state.game==='maze'?`${state.path.length} adım`:state.game==='matrix'?`${state.matrixMoves} yerleştirme`:'4 / 4 örüntü'].forEach(text=>summary.append(element('span','',text)));
      $('arena-full-name').value=state.name;$('arena-grade').value='';$('arena-section').value='';$('arena-consent').checked=false;$('arena-save-error').textContent='';
      reveal(stage,$('arena-win-title'));
    }
    function visualTile(values,className){
      const node=element('span',`arena-visual-tile ${className||''}`);node.setAttribute('aria-hidden','true');
      if(!values){node.classList.add('is-question');node.textContent='?';return node;}
      values.forEach(value=>node.append(element('i','',value||'·')));return node;
    }
    function describeVisual(values){return values?values.map((v,i)=>`${['sol üst','sağ üst','sol alt','sağ alt'][i]} ${v==='●'?'daire':v==='◆'?'eşkenar dörtgen':'boş'}`).join(', '):'eksik tahta';}
    function renderPattern(){
      if(state.game!=='pattern'||state.screen!=='play')return;
      const content=$('arena-content'),roundIndex=state.round,session=state.session,item=rounds[state.difficulty][roundIndex];
      state.roundDone=false;state.wrong=0;progress(roundIndex,4);
      content.replaceChildren(element('h4','',item.visual?'Dönüşü takip et. Sıradaki tahta hangisi?':`${roundIndex+1}. örüntüde gizli kuralı bul.`));
      const sequence=element('div',`arena-pattern-sequence${item.visual?' is-visual':''}`);sequence.setAttribute('role','img');
      sequence.setAttribute('aria-label',item.visual?item.sequence.map(describeVisual).join('; '):item.sequence.join(', '));
      item.sequence.forEach(value=>sequence.append(item.visual?visualTile(value):element('span','',value)));
      const choices=element('div',`arena-pattern-options${item.visual?' is-visual':''}`);choices.setAttribute('role','group');choices.setAttribute('aria-label','Cevap seçenekleri');
      const next=button('Sonraki örüntü','button primary arena-pattern-next',()=>{
        if(session!==state.session||!state.roundDone||state.screen!=='play')return;
        state.round+=1;announce('');renderPattern();content.querySelector('button')?.focus({preventScroll:true});
      });next.id='arena-pattern-next';next.hidden=true;
      item.options.forEach((value,index)=>{
        const choice=button(item.visual?'':value,'arena-pattern-option',()=>{
          if(session!==state.session||state.roundDone||state.screen!=='play')return;
          if(index!==item.answer){state.wrong+=1;announce(state.wrong>=2?`İpucu: ${item.tip}`:'Henüz değil. Kuralı tüm adımlarda yeniden dene.',true);return;}
          state.roundDone=true;state.answers.push(index);choices.querySelectorAll('button').forEach(node=>{node.disabled=true;});choice.classList.add('is-correct');progress(state.answers.length,4);announce(`Doğru. ${item.tip}`);
          if(state.answers.length===4)win({answers:state.answers.slice()});else{next.hidden=false;next.focus({preventScroll:true});}
        });
        if(item.visual)choice.append(visualTile(value));else if(/^▲{3,}$/.test(value))choice.classList.add('arena-pattern-symbols');
        choice.dataset.option=String(index);choice.setAttribute('aria-label',`Seçenek ${index+1}: ${item.visual?describeVisual(value):value}`);choices.append(choice);
      });content.append(sequence,choices,next);
    }

    function renderMaze(){
      const content=$('arena-content');content.replaceChildren();
      const layout=element('div','arena-maze-layout');
      const boardPanel=element('div','arena-board-panel');
      const boardLabel=element('div','arena-panel-label');boardLabel.append(element('span','','ROBOT SAHASI'),element('span','','6 × 6'));boardPanel.append(boardLabel);
      const grid=element('div','arena-maze');grid.id='arena-maze';grid.tabIndex=0;grid.setAttribute('role','img');grid.setAttribute('aria-describedby','arena-maze-help');
      for(let row=0;row<6;row++)for(let col=0;col<6;col++){const cell=element('div','arena-maze-cell');cell.dataset.cell=`${row},${col}`;cell.setAttribute('aria-hidden','true');grid.append(cell);}
      const steps=element('div','arena-maze-step');steps.id='arena-maze-steps';
      const help=element('p','arena-maze-help','Başlangıç sol üstte, hedef sağ altta. Duvarları aşmadan yıldızlı hedefe ulaş.');help.id='arena-maze-help';
      boardPanel.append(grid,steps,help);
      const side=element('div','arena-code-panel');
      side.append(element('h4','','Rotanı programla.'));
      const description=element('p','arena-code-description','Yön seçerek komut ekle. Tekrar sayısıyla aynı komutu birkaç kez kullan.');side.append(description);
      const builder=element('div','arena-command-builder');
      const pad=element('div','arena-pad');pad.setAttribute('role','group');pad.setAttribute('aria-label','Programa yön komutu ekle');
      for(const move of ['U','L','D','R']){const control=button(directionGlyphs[move],'',()=>appendCommands(move));control.dataset.command=move;control.setAttribute('aria-label',`${directionNames[move]} komutu ekle`);pad.append(control);}
      const repeatLabel=element('label','arena-repeat');repeatLabel.append(element('span','','Tekrar'));
      const repeat=element('select');repeat.id='arena-repeat';repeat.setAttribute('aria-label','Eklenecek komutun tekrar sayısı');
      for(let n=1;n<=5;n++){const option=element('option','',`${n} kez`);option.value=String(n);repeat.append(option);}repeatLabel.append(repeat);builder.append(pad,repeatLabel);side.append(builder);
      const queueHeading=element('div','arena-panel-label');queueHeading.append(element('span','','KOMUT DİZİN'),element('span','','0 / 100'));queueHeading.lastChild.id='arena-queue-count';side.append(queueHeading);
      const queue=element('div','arena-command-queue');queue.id='arena-command-queue';queue.setAttribute('role','group');queue.setAttribute('aria-label','Program komutları; bir komutu seçerek kaldır');side.append(queue);
      const editActions=element('div','arena-queue-edit');const undo=button('Son komutu sil','arena-text-button',()=>editQueue(()=>state.queue.pop()));undo.id='arena-undo';const clear=button('Programı temizle','arena-text-button',()=>editQueue(()=>{state.queue=[];}));clear.id='arena-clear';editActions.append(undo,clear);side.append(editActions);
      const actions=element('div','arena-run-actions');
      const run=button('Programı çalıştır','button primary',runProgram);run.id='arena-run';
      const step=button('Adım adım','arena-console-button',stepProgram);step.id='arena-step';
      const pause=button('Duraklat','arena-console-button',()=>{stopRun();renderQueue();announce('Program durakladı. Çalıştır ile kaldığın komuttan devam et.');});pause.id='arena-stop';
      const rewind=button('Başa sar','arena-console-button',()=>{stopRun();resetRobot();updateMaze();renderQueue();announce('Robot başlangıçta. Komutların korundu.');});rewind.id='arena-maze-reset';
      actions.append(run,step,pause,rewind);side.append(actions);
      if(state.difficulty==='explore'){
        const manual=element('details','arena-manual');const summary=element('summary','','Önce yön kontrolüyle keşfet');manual.append(summary);
        manual.addEventListener('toggle',()=>{if(state.game!=='maze'||state.screen!=='play'||!manual.isConnected)return;stopRun();state.manual=manual.open;resetRobot();updateMaze();renderQueue();announce(manual.open?'Yön kontrolü açık. Düğmelerle veya tahta üzerinde ok tuşlarıyla ilerle.':'Programlama moduna döndün. Robot başlangıçta.');});
        const direct=element('div','arena-direct-pad');for(const move of ['U','L','D','R']){const control=button(directionGlyphs[move],'arena-console-button',()=>{if(state.manual)moveRobot(move);});control.dataset.move=move;control.setAttribute('aria-label',`${directionNames[move]} ilerle`);direct.append(control);}manual.append(direct);side.append(manual);
      }
      layout.append(boardPanel,side);content.append(layout);
      grid.addEventListener('keydown',event=>{const map={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R'};if(!map[event.key]||event.altKey||event.ctrlKey||event.metaKey)return;event.preventDefault();if(state.manual)moveRobot(map[event.key]);else appendCommands(map[event.key]);});
      updateMaze();renderQueue();
    }
    function appendCommands(move){
      if(state.game!=='maze'||state.screen!=='play'||state.manual)return;
      const count=Number($('arena-repeat').value)||1;if(state.queue.length+count>100){announce('Program en fazla 100 komut içerebilir. Gereksiz komutları sil.',true);return;}
      editQueue(()=>{for(let n=0;n<count;n++)state.queue.push(move);});announce(`${directionNames[move]} komutu ${count} kez eklendi.`);
    }
    function editQueue(edit){
      if(state.game!=='maze'||state.screen!=='play')return;
      const focusedIndex=document.activeElement?.dataset.commandIndex;
      stopRun();edit();resetRobot();updateMaze();renderQueue();
      if(focusedIndex!==undefined){
        const nextIndex=Math.min(Number(focusedIndex),state.queue.length-1);
        (nextIndex>=0?document.querySelector(`[data-command-index="${nextIndex}"]`):document.querySelector('[data-command=R]'))?.focus({preventScroll:true});
      }
    }
    function renderQueue(){
      const queue=$('arena-command-queue');if(!queue)return;
      const commands=state.queue.join('');
      if(queue.dataset.commands!==commands){
        queue.replaceChildren();
        if(!state.queue.length)queue.append(element('p','arena-empty-code','İlk yön komutunu ekle. Robotun izleyeceği yol burada oluşacak.'));
        state.queue.forEach((move,index)=>{
          const token=button(directionGlyphs[move],'arena-command',()=>editQueue(()=>state.queue.splice(index,1)));
          token.dataset.commandIndex=String(index);token.setAttribute('aria-label',`${index+1}. komut: ${directionNames[move]}; kaldır`);
          token.append(element('small','',String(index+1)));queue.append(token);
        });
        queue.dataset.commands=commands;
      }
      queue.querySelectorAll('[data-command-index]').forEach(token=>{
        const index=Number(token.dataset.commandIndex);
        token.classList.toggle('is-done',index<state.pc);token.classList.toggle('is-active',index===state.activeCommand);token.classList.toggle('is-collision',index===state.collision);
      });
      $('arena-queue-count').textContent=`${state.queue.length} / 100`;
      $('arena-run').disabled=state.running||!state.queue.length||state.manual;
      $('arena-run').textContent=state.pc>0&&state.pc<state.queue.length?'Devam et':'Programı çalıştır';
      $('arena-step').disabled=state.running||!state.queue.length||state.manual;
      $('arena-stop').disabled=!state.running;
      $('arena-undo').disabled=!state.queue.length;$('arena-clear').disabled=!state.queue.length;
      document.querySelectorAll('[data-command]').forEach(node=>{node.disabled=state.manual;});
      $('arena-repeat').disabled=state.manual;
    }
    function updateMaze(){
      const grid=$('arena-maze');if(!grid)return;
      for(const cell of grid.children){const coordinate=cell.dataset.cell,robot=coordinate===`${state.row},${state.col}`;
        cell.classList.toggle('is-wall',walls.has(coordinate));cell.classList.toggle('is-trail',state.trail.has(coordinate));cell.classList.toggle('is-goal',coordinate==='5,5');cell.classList.toggle('is-robot',robot);cell.replaceChildren();
        if(robot)cell.append(element('span','arena-robot-face','Robot'));else if(coordinate==='5,5')cell.textContent='✦';
      }
      grid.setAttribute('aria-label',`6 satır ve 6 sütun. Robot ${state.row+1}. satır, ${state.col+1}. sütunda. Hedef 6. satır, 6. sütunda.`);
      $('arena-maze-steps').textContent=`${state.path.length} geçerli adım · ${state.row+1}. satır / ${state.col+1}. sütun`;
      const distance=Math.abs(5-state.row)+Math.abs(5-state.col);progress(10-distance,10,`${state.path.length} adım · hedefe ${distance} kare`);
    }
    function moveRobot(move){
      if(state.game!=='maze'||state.screen!=='play'||state.proof||!moves[move])return false;
      const row=state.row+moves[move][0],col=state.col+moves[move][1];
      if(row<0||row>5||col<0||col>5||walls.has(`${row},${col}`)){
        announce(state.manual?'Bu yönde engel var. Başka bir yön dene.':`${state.pc+1}. komut engelle karşılaşıyor. Bu komutu sil veya programını düzenle; robot başa dönecek.`,true);return false;
      }
      if(state.path.length>=100){announce('100 adıma ulaştın. Başa sarıp daha kısa bir program dene.',true);return false;}
      state.row=row;state.col=col;state.path+=move;state.trail.add(`${row},${col}`);updateMaze();
      if(row===5&&col===5)win({path:state.path});return true;
    }
    function executeCommand(){
      if(state.pc>=state.queue.length)return false;
      const index=state.pc;state.activeCommand=index;state.collision=-1;
      if(!moveRobot(state.queue[index])){state.collision=index;stopRun();renderQueue();return false;}
      state.pc=index+1;renderQueue();
      if(state.screen!=='play')return false;
      if(state.pc>=state.queue.length){stopRun();renderQueue();announce('Program tamamlandı; robot henüz hedefte değil. Komut ekleyerek rotanı geliştir.');return false;}
      return true;
    }
    function prepareExecution(){if(state.pc>=state.queue.length){resetRobot();updateMaze();}state.collision=-1;}
    function runProgram(){
      if(state.game!=='maze'||state.screen!=='play'||state.running||state.manual||!state.queue.length)return;
      stopRun();prepareExecution();state.running=true;renderQueue();const token=state.session;
      const tick=()=>{runTimer=null;if(token!==state.session||!state.running||state.screen!=='play')return;
        if(document.hidden){stopRun();renderQueue();announce('Program duraklatıldı. Hazır olduğunda devam edebilirsin.');return;}
        const more=executeCommand();if(more&&token===state.session&&state.running)runTimer=setTimeout(tick,550);
      };tick();
    }
    function stepProgram(){
      if(state.game!=='maze'||state.screen!=='play'||state.manual||!state.queue.length)return;
      stopRun();prepareExecution();executeCommand();
    }

    function renderMatrix(){
      const content=$('arena-content');content.replaceChildren(element('h4','','Olasılıkları ele. Yerini bul.'));
      const layout=element('div','arena-matrix-layout');
      const boardPanel=element('div','arena-matrix-panel');
      const grid=element('div','arena-matrix');grid.setAttribute('role','group');grid.setAttribute('aria-label','Üçe üç mantık matrisi');
      state.cells.forEach((value,index)=>{
        const cell=button('','',()=>{
          if(state.screen!=='play'||state.game!=='matrix'||state.fixed.has(index))return;
          if(state.pencil&&state.selected){if(state.cells[index]){announce('Not almak için önce silgiyle bu hücreyi boşalt.',true);return;}
            if(state.notes[index].has(state.selected))state.notes[index].delete(state.selected);else state.notes[index].add(state.selected);
          }else{state.cells[index]=state.selected;state.notes[index].clear();state.matrixMoves+=1;}
          clearMatrixFeedback();updateMatrix();announce('');
        });cell.dataset.matrixCell=String(index);cell.disabled=state.fixed.has(index);grid.append(cell);
      });boardPanel.append(grid);layout.append(boardPanel);
      const side=element('div','arena-matrix-tools');side.append(element('p','arena-matrix-guide','Her satırda ve sütunda ●, ◆ ve ✦ sembollerinin her biri yalnızca bir kez bulunmalı.'));
      const palette=element('div','arena-symbol-palette');palette.setAttribute('role','group');palette.setAttribute('aria-label','Yerleştirilecek sembol');
      for(const value of ['A','B','C','']){const control=button(value?glyphs[value]:'Sil','arena-symbol',()=>{state.selected=value;updatePalette();});control.dataset.symbol=value;control.setAttribute('aria-label',value?`${symbolNames[value]} seç`:'Silgi seç');palette.append(control);}side.append(palette);
      side.append(element('p','arena-palette-help','Önce sembolü, sonra yerleştireceğin kareyi seç.'));
      const pencil=button('Not modu','arena-console-button',()=>{state.pencil=!state.pencil;updatePalette();});pencil.id='arena-pencil';pencil.setAttribute('aria-pressed','false');side.append(pencil);
      const pencilHelp=element('p','arena-palette-help','Emin olmadığın karelere küçük aday semboller bırak. Notlar çözüm sayılmaz.');side.append(pencilHelp);
      const rules=element('div','arena-matrix-rules');rules.id='arena-matrix-rules';rules.setAttribute('aria-live','polite');side.append(rules);
      const check=button('Matrisimi kontrol et','button primary arena-matrix-check',checkMatrix);check.id='arena-matrix-check';side.append(check);layout.append(side);content.append(layout);updateMatrix();updatePalette();
    }
    function updatePalette(){
      document.querySelectorAll('[data-symbol]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.symbol===state.selected)));
      $('arena-pencil').setAttribute('aria-pressed',String(state.pencil));$('arena-pencil').textContent=state.pencil?'Not modu açık':'Not modu';
    }
    function updateMatrix(){
      document.querySelectorAll('[data-matrix-cell]').forEach(cell=>{
        const index=Number(cell.dataset.matrixCell),value=state.cells[index];cell.replaceChildren();
        if(value)cell.textContent=glyphs[value];else if(state.notes[index].size){const notes=element('span','arena-cell-notes');['A','B','C'].forEach(symbol=>notes.append(element('i','',state.notes[index].has(symbol)?glyphs[symbol]:'')));cell.append(notes);}else cell.textContent='';
        cell.classList.toggle('is-empty',!value);cell.setAttribute('aria-label',`${Math.floor(index/3)+1}. satır, ${index%3+1}. sütun: ${symbolNames[value]}${state.fixed.has(index)?', sabit ipucu':state.notes[index].size?`, notlar: ${[...state.notes[index]].map(n=>symbolNames[n]).join(', ')}`:', düzenlenebilir'}`);
      });
      const count=state.cells.filter((v,i)=>!state.fixed.has(i)&&v).length,total=9-state.fixed.size;progress(count,total,`${count} / ${total} boşluk doldu`);
    }
    function clearMatrixFeedback(){document.querySelectorAll('[data-matrix-cell]').forEach(cell=>cell.classList.remove('is-conflict'));$('arena-matrix-rules')?.replaceChildren();}
    function checkMatrix(){
      if(state.screen!=='play'||state.game!=='matrix'||state.proof)return;clearMatrixFeedback();
      const rules=$('arena-matrix-rules');let conflict=false;
      for(let axis=0;axis<2;axis++)for(let n=0;n<3;n++){
        const indices=Array.from({length:3},(_,i)=>axis===0?n*3+i:i*3+n),values=indices.map(i=>state.cells[i]).filter(Boolean),repeated=values.length!==new Set(values).size;
        const complete=values.length===3&&!repeated;const status=element('span',`arena-rule ${repeated?'is-conflict':complete?'is-complete':''}`,`${n+1}. ${axis===0?'satır':'sütun'} · ${repeated?'tekrar var':complete?'tamam':'eksik'}`);rules.append(status);
        if(repeated){conflict=true;indices.forEach(i=>{if(state.cells[i]&&values.filter(v=>v===state.cells[i]).length>1)document.querySelector(`[data-matrix-cell="${i}"]`)?.classList.add('is-conflict');});}
      }
      if(conflict){announce('İşaretli satır veya sütunlarda aynı sembol tekrarlanıyor. Seçenekleri yeniden ele.',true);return;}
      if(state.cells.some(v=>!v)){announce('Doldurulan karelerde tekrar yok. Kalan boşlukları da tamamla; notlar henüz bir seçim değil.',true);return;}
      if(state.cells.join('')!==solution.join('')){announce('Sabit ipuçlarını koruyarak matrisi yeniden kontrol et.',true);return;}
      win({cells:state.cells.join('')});
    }

    function saveError(message, field) {
      $('arena-save-error').textContent = message;
      if (field) $(field).focus();
    }

    async function submitWin(event) {
      event.preventDefault();
      if (state.saving || state.saved || state.screen !== 'win' || !state.proof) return;
      const fullName = $('arena-full-name').value.trim().replace(/\s+/g, ' ');
      const grade = Number($('arena-grade').value);
      const section = $('arena-section').value.trim().toLocaleUpperCase('tr-TR');
      if (fullName.length < 3 || fullName.length > 90 || !fullName.includes(' ') || /[<>\x00-\x1f\x7f]/.test(fullName)) {
        saveError('Adını ve soyadını birlikte yaz.', 'arena-full-name'); return;
      }
      if (!supportedGrades.includes(grade)) { saveError('5–10. sınıflar arasından sınıfını seç.', 'arena-grade'); return; }
      if (!/^[A-Z0-9]{1,4}$/.test(section)) { saveError('Şubeni 1–4 harf veya rakamla yaz. Örneğin: A.', 'arena-section'); return; }
      if (!$('arena-consent').checked) { saveError('Gizlilik bilgilendirmesini okuyup kutuyu işaretle.', 'arena-consent'); return; }
      if (navigator.onLine === false) { saveError('İnternet bağlantın kesilmiş görünüyor. Bağlandığında tekrar deneyebilirsin.'); return; }

      const session = state.session;
      const payload = {
        game_id: state.game, play_name: state.name, full_name: fullName,
        grade, section, consent: true, ...state.proof
      };
      $('arena-save-error').textContent = '';
      setSaving(true);
      try {
        const {data, error} = await requestRpc('submit_arena_win', {p_payload: payload});
        if (error) throw error;
        if (!data || data.saved !== true) throw new Error('SAVE_NOT_CONFIRMED');
        if (session !== state.session) return;
        state.saved = true;
        $('arena-win-form').hidden = true;
        $('arena-save-result-title').textContent = 'Başarın kaydedildi!';
        $('arena-save-result-text').textContent = 'Öğretmenin sonucunu görebilir. Onaylandığında başarı panosunda kaşif kodun görünür.';
        $('arena-save-result').hidden = false;
        loadBoard();
      } catch (error) {
        if (session !== state.session) return;
        const message = String(error?.message || '');
        if (message.includes('ALREADY_RECORDED')) {
          state.saved = true;
          $('arena-win-form').hidden = true;
          $('arena-save-result-title').textContent = 'Bu oyun için kaydın zaten var.';
          $('arena-save-result-text').textContent = 'Öğretmenin önceki başarı kaydını görebilir. Yeni bir oyun deneyebilirsin.';
          $('arena-save-result').hidden = false;
        } else if (/VALIDATION_ERROR|PUZZLE_NOT_SOLVED/.test(message)) {
          saveError('Sonucun doğrulanamadı. Bilgilerini kontrol et; gerekirse oyunu yeniden çöz.');
        } else if (/REQUEST_TIMEOUT|AbortError/.test(message)) {
          saveError('Sunucudan zamanında yanıt alınamadı. Kayıt durumu doğrulanamadı; bilgilerin ve çözümün burada duruyor. Bağlantını kontrol ederek yeniden deneyebilir veya öğretmenine sorabilirsin.');
        } else if (message.includes('SAVE_NOT_CONFIRMED')) {
          saveError('Sunucu kayıt onayı vermedi. Başarının kaydedildiğini öğretmeninden kontrol etmesini iste.');
        } else {
          saveError('Sunucudan kayıt onayı alınamadı. Bilgilerin ve çözümün burada duruyor. Bağlantını kontrol ederek tekrar deneyebilir veya kaydını öğretmeninden kontrol etmesini isteyebilirsin.');
        }
      } finally {
        if (session === state.session) setSaving(false);
      }
    }

    function loadBoard() {
      if (pendingBoard) return pendingBoard;
      pendingBoard = fetchBoard().finally(() => { pendingBoard = null; });
      return pendingBoard;
    }

    async function fetchBoard() {
      const request = ++boardRequest;
      const list = $('arena-board-list');
      const refresh = $('arena-board-refresh');
      const message = element('p', 'arena-board-message', 'Başarı panosu yükleniyor…');
      list.replaceChildren(message);
      list.setAttribute('aria-busy', 'true');
      refresh.disabled = true;
      try {
        const {data, error} = await requestRpc('arena_public_board');
        if (error) throw error;
        const rows = typeof data === 'string' ? JSON.parse(data) : data;
        if (!Array.isArray(rows)) throw new Error('INVALID_BOARD');
        if (request !== boardRequest) return;
        if (!rows.length) {
          message.textContent = 'Onaylanan ilk başarı burada görünecek. Bir bulmaca seçip sen de katılabilirsin.';
          return;
        }
        list.replaceChildren();
        rows.slice(0, 30).forEach(item => {
          if (!item || typeof item !== 'object') return;
          const row = element('div', 'arena-board-row');
          const info = element('div');
          info.append(element('strong', '', typeof item.alias === 'string' ? item.alias : 'Kaşif'));
          const date = item.date ? new Date(item.date) : null;
          const label = date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('tr-TR', {timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short'}).format(date) : 'Öğretmen onaylı';
          info.append(element('small', '', label));
          row.append(info, element('span', 'arena-board-game', Object.hasOwn(names, item.game_id) ? names[item.game_id] : 'Zekâ oyunu'));
          list.append(row);
        });
        if (!list.children.length) {
          message.textContent = 'Henüz görüntülenecek onaylı başarı bulunmuyor.';
          list.append(message);
        }
      } catch {
        if (request !== boardRequest) return;
        message.textContent = 'Başarı panosu şu anda görüntülenemiyor. Oyunları oynamaya devam edebilir, listeyi daha sonra yenileyebilirsin.';
        list.replaceChildren(message);
      } finally {
        if (request === boardRequest) {
          list.setAttribute('aria-busy', 'false');
          refresh.disabled = false;
        }
      }
    }

    const gradeSelect = $('arena-grade');
    supportedGrades.forEach(grade => {
      if (!Array.from(gradeSelect.children).some(option => option.value === String(grade))) {
        const option = element('option', '', `${grade}. sınıf`);
        option.value = String(grade);
        gradeSelect.append(option);
      }
    });
    document.querySelectorAll('[data-game]').forEach(control=>control.addEventListener('click',()=>choose(control.dataset.game,control)));
    document.querySelectorAll('[data-difficulty]').forEach(control=>control.addEventListener('click',()=>changeLevel(control.dataset.difficulty)));
    $('arena-exit').addEventListener('click',close);
    $('arena-restart').addEventListener('click',()=>{if(state.screen==='play'&&!state.saving)startPlay();});
    $('arena-enter-form').addEventListener('submit',begin);
    $('arena-win-form').addEventListener('submit',submitWin);
    $('arena-another').addEventListener('click',close);
    $('arena-replay').addEventListener('click',()=>choose(state.game));
    $('arena-board-refresh').addEventListener('click',loadBoard);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){stopClock();if(state.game==='maze'&&state.screen==='play'){const wasRunning=state.running;stopRun();renderQueue();if(wasRunning)announce('Program duraklatıldı. Hazır olduğunda devam edebilirsin.');}}
      else startClock();
    });
    window.addEventListener('pagehide',()=>{stopClock();if(state.game==='maze'&&state.screen==='play')stopRun();});
    window.addEventListener('pageshow',()=>{if(state.screen==='play'){startClock();if(state.game==='maze')renderQueue();}});
    loadBoard();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
