const $ = (s) => document.querySelector(s);
const promptBox = $('#prompt'), sendBtn = $('#sendBtn'), messagesEl = $('#messages'), welcome = $('#welcome');
let messages = [], chats = JSON.parse(localStorage.getItem('amba-ai-chats') || '[]'), busy = false;

function toast(text) { const el = $('#toast'); el.textContent = text; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2800); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderHistory() {
  const el = $('#history');
  if (!chats.length) { el.innerHTML = '<div class="empty-history">Percakapan kamu akan muncul di sini.</div>'; return; }
  el.innerHTML = chats.slice(0,15).map((c,i) => `<button class="history-item" data-index="${i}" title="${esc(c.title)}">${esc(c.title)}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => loadChat(Number(b.dataset.index))));
}
function saveChat() {
  if (!messages.length) return;
  const title = messages.find(m=>m.role==='user')?.content?.slice(0,48) || 'Percakapan baru';
  const item = { title, messages: [...messages], updated: Date.now() };
  if (window.currentChatId) { const idx = chats.findIndex(c=>c.id===window.currentChatId); if(idx>=0) chats[idx]=item; else chats.unshift({...item,id:Date.now()}); }
  else { window.currentChatId=Date.now(); chats.unshift({...item,id:window.currentChatId}); }
  chats = chats.slice(0,30); localStorage.setItem('amba-ai-chats',JSON.stringify(chats)); renderHistory();
}
function loadChat(i) { const c=chats[i]; if(!c)return; messages=[...c.messages]; window.currentChatId=c.id; renderMessages(); $('#sidebar').classList.remove('open'); }
function renderMessages() {
  welcome.style.display = messages.length ? 'none' : '';
  messagesEl.innerHTML = messages.map(m => `<article class="message ${m.role==='user'?'user':'assistant'}"><div class="avatar">${m.role==='user'?'K':'✳'}</div><div class="bubble">${esc(m.content).replace(/\n/g,'<br>')}</div></article>`).join('');
  messagesEl.scrollIntoView({block:'end',behavior:'smooth'});
}
function addMessage(role, content, sources=[]) {
  const row=document.createElement('article'); row.className=`message ${role==='user'?'user':'assistant'}`;
  const avatar=document.createElement('div'); avatar.className='avatar'; avatar.textContent=role==='user'?'K':'✳';
  const bubble=document.createElement('div'); bubble.className='bubble'; bubble.textContent=content;
  if (sources.length) {
    const wrap=document.createElement('div'); wrap.className='sources'; const label=document.createElement('div'); label.className='sources-title'; label.textContent='SUMBER REFERENSI'; wrap.append(label);
    sources.forEach(s=>{const a=document.createElement('a');a.className='source-link';a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=s.title;a.title=s.url;wrap.append(a)});
    bubble.append(wrap);
  }
  row.append(avatar,bubble); messagesEl.append(row); row.scrollIntoView({block:'end',behavior:'smooth'});
}
function showTyping() { const row=document.createElement('article');row.className='message assistant';row.id='typing';row.innerHTML='<div class="avatar">✳</div><div class="bubble"><div class="typing"><i></i><i></i><i></i></div><span style="font-size:11px;color:#89938f">Sedang berpikir dan mencari informasi...</span></div>';messagesEl.append(row);row.scrollIntoView({block:'end',behavior:'smooth'}); }
async function send(text) {
  const content=(text ?? promptBox.value).trim(); if(!content||busy)return;
  busy=true;sendBtn.disabled=true;promptBox.value='';promptBox.style.height='auto';welcome.style.display='none';
  messages.push({role:'user',content});addMessage('user',content);showTyping();
  try {
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,useSearch:true})});
    const data=await response.json();$('#typing')?.remove();
    if(!response.ok) throw new Error(data.error||'Permintaan gagal.');
    messages.push({role:'assistant',content:data.answer});addMessage('assistant',data.answer,data.sources||[]);saveChat();
  } catch(err) { $('#typing')?.remove();const msg=err.message||'Terjadi kesalahan.';addMessage('assistant',`Maaf, gue belum bisa menjawab. ${msg}`);toast(msg); }
  finally {busy=false;sendBtn.disabled=false;promptBox.focus();}
}
function newChat() { messages=[];window.currentChatId=null;messagesEl.innerHTML='';welcome.style.display='';promptBox.value='';$('#sidebar').classList.remove('open'); }
sendBtn.addEventListener('click',()=>send());
promptBox.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});
promptBox.addEventListener('input',()=>{promptBox.style.height='auto';promptBox.style.height=Math.min(promptBox.scrollHeight,150)+'px';});
$('#newChat').addEventListener('click',newChat);$('#menuBtn').addEventListener('click',()=>$('#sidebar').classList.add('open'));$('#closeSidebar').addEventListener('click',()=>$('#sidebar').classList.remove('open'));
document.querySelectorAll('.suggestion').forEach(b=>b.addEventListener('click',()=>send(b.dataset.prompt)));
renderHistory();


// Video studio
let videoMode = 'text';
const videoArea = $('#videoArea'), chatArea = $('#chatArea'), composerWrap = document.querySelector('.composer-wrap');
$('#chatTab').addEventListener('click', () => { videoArea.hidden = true; chatArea.hidden = false; composerWrap.hidden = false; $('#chatTab').classList.add('active'); $('#videoTab').classList.remove('active'); });
$('#videoTab').addEventListener('click', () => { videoArea.hidden = false; chatArea.hidden = true; composerWrap.hidden = true; $('#videoTab').classList.add('active'); $('#chatTab').classList.remove('active'); $('#sidebar').classList.remove('open'); });
function setVideoMode(mode) { videoMode = mode; $('#textMode').classList.toggle('active', mode === 'text'); $('#imageMode').classList.toggle('active', mode === 'image'); $('#imagePicker').hidden = mode !== 'image'; }
$('#textMode').addEventListener('click', () => setVideoMode('text'));
$('#imageMode').addEventListener('click', () => setVideoMode('image'));
$('#videoImage').addEventListener('change', () => {
  const file = $('#videoImage').files[0]; $('#imagePreview').innerHTML = '';
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { $('#videoImage').value = ''; toast('Foto maksimal 5 MB.'); return; }
  const img = document.createElement('img'); img.alt = 'Pratinjau foto'; img.src = URL.createObjectURL(file); $('#imagePreview').append(img);
});
function readAsDataURL(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); }); }
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
$('#generateVideo').addEventListener('click', async () => {
  const button = $('#generateVideo'), status = $('#videoStatus'), result = $('#videoResult');
  const prompt = $('#videoPrompt').value.trim(), file = $('#videoImage').files[0];
  if (!prompt && !file) { toast('Tulis deskripsi atau pilih foto dulu.'); return; }
  if (videoMode === 'image' && !file) { toast('Pilih foto yang mau digerakkan.'); return; }
  if (file && file.size > 5 * 1024 * 1024) { toast('Foto maksimal 5 MB.'); return; }
  button.disabled = true; result.innerHTML = ''; status.textContent = 'Mengirim permintaan ke AI video...';
  try {
    const imageData = file ? await readAsDataURL(file) : '';
    const started = await fetch('/api/video', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ prompt, imageData }) });
    const task = await started.json(); if (!started.ok) throw new Error(task.error || 'Gagal memulai video.');
    status.textContent = 'Video sedang dibuat. Ini bisa memerlukan beberapa menit...';
    let finished = false;
    for (let i = 0; i < 40; i++) {
      await wait(15000);
      const check = await fetch('/api/video/' + encodeURIComponent(task.id)); const data = await check.json();
      if (!check.ok) throw new Error(data.error || 'Gagal memeriksa proses video.');
      if (data.status === 'SUCCESS' && data.videoUrl) {
        const video = document.createElement('video'); video.controls = true; video.playsInline = true; video.src = data.videoUrl; if (data.coverUrl) video.poster = data.coverUrl;
        const link = document.createElement('a'); link.href = data.videoUrl; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Buka / unduh video';
        result.append(video, link); status.textContent = 'Video berhasil dibuat!'; finished = true; break;
      }
      if (data.status === 'FAIL') throw new Error(data.error || 'Pembuatan video gagal. Coba prompt atau foto lain.');
      status.textContent = `Masih diproses oleh AI... (${i + 1}/40)`;
    }
    if (!finished) status.textContent = 'Proses masih berjalan. Coba cek lagi beberapa saat kemudian.';
  } catch (err) { status.textContent = 'Gagal: ' + err.message; toast(err.message); }
  finally { button.disabled = false; }
});
