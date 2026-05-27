function setupChat(socket, roomId) {
  const chatInput = document.getElementById('chatInput');
  const sendBtn = document.getElementById('sendChatBtn');
  const messagesEl = document.getElementById('chatMessages');
  const typingEl = document.getElementById('typingIndicator');

  if (!chatInput || !sendBtn) return;

  socket.emit('get-messages', { roomId });

  socket.on('message-history', (messages) => {
    messagesEl.innerHTML = '';
    messages.forEach((msg) => appendMessage(msg));
  });

  socket.on('chat-message', (msg) => appendMessage(msg));

  socket.on('typing', (data) => {
    typingEl.textContent = data.isTyping ? `${data.username} is typing...` : '';
  });

  function appendMessage(msg) {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `
      <div class="msg-user">${msg.username}</div>
      <div class="msg-text">${escapeHtml(msg.content)}</div>
      <div class="msg-time">${msg.timestamp ? formatDate(msg.timestamp) : 'now'}</div>
    `;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
  }

  function sendMessage() {
    const content = chatInput.value.trim();
    if (!content) return;
    socket.emit('chat-message', { roomId, content });
    chatInput.value = '';
    socket.emit('typing', { roomId, isTyping: false });
  }

  sendBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMessage(); });

  let typingTimer;
  chatInput.addEventListener('input', () => {
    socket.emit('typing', { roomId, isTyping: true });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => socket.emit('typing', { roomId, isTyping: false }), 1000);
  });
}
