// app.js

// State
let state = {
  token: localStorage.getItem('token') || null,
  username: localStorage.getItem('username') || null,
  userId: localStorage.getItem('userId') ? parseInt(localStorage.getItem('userId')) : null,
  currentView: 'feed', // feed, auth, post
  currentPostId: null
};

// DOM Elements
const els = {
  navLogo: document.getElementById('nav-logo'),
  navActions: document.getElementById('nav-actions'),
  authSection: document.getElementById('auth-section'),
  feedSection: document.getElementById('feed-section'),
  singlePostSection: document.getElementById('single-post-section'),
  showLoginBtn: document.getElementById('show-login'),
  showRegisterBtn: document.getElementById('show-register'),
  authForm: document.getElementById('auth-form'),
  authSubmit: document.getElementById('auth-submit'),
  authError: document.getElementById('auth-error'),
  postsContainer: document.getElementById('posts-container'),
  btnNewPost: document.getElementById('btn-new-post'),
  postModal: document.getElementById('post-modal'),
  closeModal: document.querySelector('.close-modal'),
  postForm: document.getElementById('post-form'),
  postModalTitle: document.getElementById('post-modal-title'),
  btnBack: document.getElementById('btn-back'),
  singlePostContent: document.getElementById('single-post-content'),
  commentForm: document.getElementById('comment-form'),
  commentsContainer: document.getElementById('comments-container')
};

// --- Initialization ---
function init() {
  updateNav();
  if (state.currentView === 'feed') loadFeed();
  else setView(state.currentView);
}

// --- Navigation & Views ---
function setView(view) {
  state.currentView = view;
  els.authSection.classList.add('hidden');
  els.feedSection.classList.add('hidden');
  els.singlePostSection.classList.add('hidden');

  if (view === 'auth') els.authSection.classList.remove('hidden');
  else if (view === 'feed') {
    els.feedSection.classList.remove('hidden');
    loadFeed();
  }
  else if (view === 'post') {
    els.singlePostSection.classList.remove('hidden');
    loadSinglePost(state.currentPostId);
  }
}

els.navLogo.addEventListener('click', () => setView('feed'));
els.btnBack.addEventListener('click', () => setView('feed'));

function updateNav() {
  if (state.token) {
    els.navActions.innerHTML = `
      <span style="margin-right: 1rem; color: var(--text-secondary)">Hi, ${state.username}</span>
      <button id="btn-logout" class="btn-secondary">Logout</button>
    `;
    document.getElementById('btn-logout').addEventListener('click', logout);
    els.btnNewPost.classList.remove('hidden');
    els.commentForm.classList.remove('hidden');
  } else {
    els.navActions.innerHTML = `
      <button id="btn-nav-login" class="btn-primary">Login</button>
    `;
    document.getElementById('btn-nav-login').addEventListener('click', () => setView('auth'));
    els.btnNewPost.classList.add('hidden');
    els.commentForm.classList.add('hidden');
  }
}

function logout() {
  state.token = null; state.username = null; state.userId = null;
  localStorage.removeItem('token'); localStorage.removeItem('username'); localStorage.removeItem('userId');
  updateNav();
  setView('feed');
}

// --- Auth logic ---
let authMode = 'login'; // login or register
els.showLoginBtn.addEventListener('click', () => {
  authMode = 'login';
  els.showLoginBtn.classList.add('active');
  els.showRegisterBtn.classList.remove('active');
  els.authSubmit.textContent = 'Login';
  els.authError.textContent = '';
});
els.showRegisterBtn.addEventListener('click', () => {
  authMode = 'register';
  els.showRegisterBtn.classList.add('active');
  els.showLoginBtn.classList.remove('active');
  els.authSubmit.textContent = 'Register';
  els.authError.textContent = '';
});

els.authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  els.authError.textContent = '';

  try {
    const res = await fetch(`/api/auth/${authMode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    if (authMode === 'register') {
      authMode = 'login';
      els.showLoginBtn.click();
      els.authError.textContent = 'Registration successful! Please login.';
      els.authError.style.color = 'var(--accent-color)';
      document.getElementById('password').value = '';
    } else {
      state.token = data.token; state.username = data.username; state.userId = data.userId;
      localStorage.setItem('token', data.token);
      localStorage.setItem('username', data.username);
      localStorage.setItem('userId', data.userId);
      updateNav();
      setView('feed');
    }
  } catch (error) {
    els.authError.style.color = 'var(--error-color)';
    els.authError.textContent = error.message;
  }
});

// --- API Helpers ---
const apiFetch = async (url, options = {}) => {
  if (state.token) {
    options.headers = { ...options.headers, 'Authorization': `Bearer ${state.token}` };
  }
  const res = await fetch(url, options);
  if (res.status === 401 || res.status === 403) logout();
  return res;
}

// --- Feed Logic ---
async function loadFeed() {
  els.postsContainer.innerHTML = '<p>Loading...</p>';
  try {
    const res = await fetch('/api/posts');
    const posts = await res.json();
    if (posts.length === 0) {
      els.postsContainer.innerHTML = '<p style="color: var(--text-secondary)">No posts yet. Be the first to write one!</p>';
      return;
    }
    
    els.postsContainer.innerHTML = posts.map(post => `
      <div class="post-card" onclick="openPost(${post.id})">
        <h3 class="post-title">${escapeHTML(post.title)}</h3>
        <p class="post-meta">By ${escapeHTML(post.author)} &bull; ${new Date(post.createdAt).toLocaleDateString()}</p>
        <p class="post-preview">${escapeHTML(post.content)}</p>
      </div>
    `).join('');
  } catch(e) {
    els.postsContainer.innerHTML = '<p class="error-msg">Failed to load posts.</p>';
  }
}

// --- Post Modal Logic ---
els.btnNewPost.addEventListener('click', () => {
  document.getElementById('edit-post-id').value = '';
  document.getElementById('post-title').value = '';
  document.getElementById('post-content').value = '';
  els.postModalTitle.textContent = 'Create Post';
  els.postModal.classList.remove('hidden');
});
els.closeModal.addEventListener('click', () => els.postModal.classList.add('hidden'));

els.postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('edit-post-id').value;
  const title = document.getElementById('post-title').value;
  const content = document.getElementById('post-content').value;

  const url = id ? `/api/posts/${id}` : '/api/posts';
  const method = id ? 'PUT' : 'POST';

  try {
    const res = await apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content })
    });
    if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to save post');
    }
    
    els.postModal.classList.add('hidden');
    if (state.currentView === 'post') loadSinglePost(state.currentPostId);
    else loadFeed();
  } catch(e) {
    alert(e.message);
  }
});

// --- Single Post Logic ---
window.openPost = function(id) {
  state.currentPostId = id;
  setView('post');
}

async function loadSinglePost(id) {
  els.singlePostContent.innerHTML = '<p>Loading post...</p>';
  els.commentsContainer.innerHTML = '';
  
  try {
    const res = await fetch('/api/posts');
    const posts = await res.json();
    const post = posts.find(p => p.id === id);
    if (!post) throw new Error('Post not found');

    let actionsHTML = '';
    if (state.userId === post.user_id) {
      actionsHTML = `
        <div class="post-actions">
          <button class="btn-secondary" onclick="editPost(${post.id}, '${escapeHTML(post.title).replace(/'/g, "\\'")}', '${escapeHTML(post.content).replace(/'/g, "\\'")}')">Edit</button>
          <button class="btn-danger" onclick="deletePost(${post.id})">Delete</button>
        </div>
      `;
    }

    els.singlePostContent.innerHTML = `
      <h2>${escapeHTML(post.title)}</h2>
      <p class="single-meta">Written by ${escapeHTML(post.author)} &bull; ${new Date(post.createdAt).toLocaleDateString()}</p>
      <div class="post-body">${escapeHTML(post.content)}</div>
      ${actionsHTML}
    `;

    loadComments(id);
  } catch(e) {
    els.singlePostContent.innerHTML = `<p class="error-msg">${e.message}</p>`;
  }
}

window.editPost = function(id, title, content) {
  document.getElementById('edit-post-id').value = id;
  document.getElementById('post-title').value = title;
  document.getElementById('post-content').value = content;
  els.postModalTitle.textContent = 'Edit Post';
  els.postModal.classList.remove('hidden');
}

window.deletePost = async function(id) {
  if (!confirm('Are you sure you want to delete this post?')) return;
  try {
    const res = await apiFetch(`/api/posts/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete');
    setView('feed');
  } catch(e) {
    alert(e.message);
  }
}

// --- Comments Logic ---
async function loadComments(postId) {
  try {
    const res = await fetch(`/api/posts/${postId}/comments`);
    const comments = await res.json();
    if (comments.length === 0) {
      els.commentsContainer.innerHTML = '<p style="color: var(--text-secondary)">No comments yet.</p>';
      return;
    }
    
    els.commentsContainer.innerHTML = comments.map(c => `
      <div class="comment">
        <div class="comment-author">${escapeHTML(c.author)} <span style="font-weight: normal; color: var(--text-secondary); font-size: 0.8rem">(${new Date(c.createdAt).toLocaleDateString()})</span></div>
        <div class="comment-text">${escapeHTML(c.content)}</div>
      </div>
    `).join('');
  } catch(e) {
    els.commentsContainer.innerHTML = '<p class="error-msg">Failed to load comments.</p>';
  }
}

els.commentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const content = document.getElementById('comment-content').value;
  try {
    const res = await apiFetch(`/api/posts/${state.currentPostId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    if (!res.ok) throw new Error('Failed to post comment');
    document.getElementById('comment-content').value = '';
    loadComments(state.currentPostId);
  } catch(e) {
    alert(e.message);
  }
});

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag])
  );
}

// Start
init();
