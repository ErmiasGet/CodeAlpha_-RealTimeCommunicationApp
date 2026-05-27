function setupFileSharing(socket, roomId) {
  const fileInput = document.getElementById('fileInput');
  const uploadBtn = document.getElementById('uploadFileBtn');
  const filesList = document.getElementById('filesList');

  if (!fileInput || !uploadBtn || !filesList) return;

  socket.on('file-shared', (data) => addFileToList(data));

  async function uploadFile() {
    const files = fileInput.files;
    if (!files.length) return;

    const formData = new FormData();
    formData.append('file', files[0]);
    formData.append('roomId', roomId);

    try {
      const res = await fetch(`${API_URL}/files/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        socket.emit('file-shared', { roomId, ...data, username: getUser().username });
        showNotification('File uploaded');
        fileInput.value = '';
      } else {
        showNotification(data.message || 'Upload failed');
      }
    } catch {
      showNotification('Upload failed');
    }
  }

  uploadBtn.addEventListener('click', uploadFile);

  function addFileToList(fileData) {
    const iconMap = {
      'image/': '🖼️', 'application/pdf': '📄', 'text/': '📝', 'application/zip': '📦',
    };
    let icon = '📁';
    for (const [key, val] of Object.entries(iconMap)) {
      if (fileData.mimeType && fileData.mimeType.startsWith(key)) { icon = val; break; }
    }

    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `
      <span class="f-icon">${icon}</span>
      <div class="f-info">
        <div class="f-name">${fileData.originalName || 'file'}</div>
        <div class="f-meta">${fileData.size ? (fileData.size / 1024).toFixed(1) + ' KB' : ''}</div>
      </div>
      <button class="f-download" data-id="${fileData.id}">&#8595;</button>
    `;
    div.querySelector('.f-download').addEventListener('click', () => {
      window.open(`${API_URL}/files/download/${fileData.id}`, '_blank');
    });
    filesList.appendChild(div);
  }
}
