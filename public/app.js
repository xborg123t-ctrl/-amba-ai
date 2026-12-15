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
let videoMode = 'text', selectedImageData = null, videoBusy = false;
const videoPanel = $('#videoPanel'), videoPrompt = $('#videoPrompt'), videoStatus = $('#videoStatus');
$('#openVideo').addEventListener('click', () => { videoPanel.hidden = false; $('#sidebar').classList.remove('open'); });
$('#closeVideo').addEventListener('click', () => { videoPanel.hidden = true; });
document.querySelectorAll('.video-tab').forEach(tab => tab.addEventListener('click', () => {
  videoMode = tab.dataset.mode;
  document.querySelectorAll('.video-tab').forEach(t => t.classList.toggle('active', t === tab));
  $('#imagePickerWrap').hidden = videoMode !== 'image';
}));
$('#videoImage').addEventListener('change', e => {
  const file = e.target.files?.[0]; selectedImageData = null; $('#imagePreview').hidden = true;
  if (!file) return;
  if (file.size > 7 * 1024 * 1024) { toast('Ukuran foto maksimal 7 MB.'); e.target.value = ''; return; }
  const reader = new FileReader(); reader.onload = () => { selectedImageData = reader.result; $('#imagePreview').src = reader.result; $('#imagePreview').hidden = false; };
  reader.readAsDataURL(file);
});
$('#generateVideo').addEventListener('click', async () => {
  const prompt = videoPrompt.value.trim();
  if (videoBusy) return;
  if (!prompt) { toast('Tulis deskripsi videonya dulu.'); return; }
  if (videoMode === 'image' && !selectedImageData) { toast('Pilih foto yang mau digerakkan.'); return; }
  videoBusy = true; const btn = $('#generateVideo'); btn.disabled = true; btn.textContent = 'Menyiapkan video...';
  $('#videoResult').hidden = true; videoStatus.textContent = 'Mengirim permintaan ke AI video...';
  try {
    const create = await fetch('/api/video', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ prompt, imageData: videoMode === 'image' ? selectedImageData : null }) });
    const created = await create.json(); if (!create.ok) throw new Error(created.error || 'Gagal membuat tugas video.');
    videoStatus.textContent = 'AI sedang membuat video. Tunggu sebentar, jangan tutup halaman ini.';
    let finished = false;
    for (let i = 0; i < 90; i++) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      const check = await fetch(`/api/video/${encodeURIComponent(created.taskId)}`); const status = await check.json();
      if (!check.ok) throw new Error(status.error || 'Gagal memeriksa status video.');
      const state = String(status.status || '').toUpperCase();
      if (status.videoUrl && (state.includes('SUCCESS') || state.includes('SUCCEED') || state === 'COMPLETED')) {
        $('#videoResult').src = status.videoUrl; $('#videoResult').hidden = false; videoStatus.textContent = 'Video berhasil dibuat!'; finished = true; break;
      }
      if (state.includes('FAIL') || state.includes('ERROR') || state.includes('CANCEL')) throw new Error(status.error || 'Proses video gagal. Coba prompt lain.');
      videoStatus.textContent = `Sedang diproses oleh AI... (${Math.min(i + 1, 90) * 5} detik)`;
    }
    if (!finished) videoStatus.textContent = 'Prosesnya masih berjalan lama. Coba periksa lagi nanti dengan membuat permintaan baru.';
  } catch (err) { videoStatus.textContent = err.message; toast(err.message); }
  finally { videoBusy = false; btn.disabled = false; btn.textContent = '✦ Buat Video'; }
});
