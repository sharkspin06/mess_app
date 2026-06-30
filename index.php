<?php
session_start();
if (isset($_SESSION['user_id'])) {
    header('Location: app.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <meta name="theme-color" content="#6C63FF">
  <title>ZapChat — Connect Instantly</title>
  <link rel="stylesheet" href="css/style.css">
  <style>
    #register-form { display: none; }
  </style>
</head>
<body>
<div id="auth-page">
  <div class="auth-logo">
    <div class="logo-icon">
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.37 5.07L2 22l5.1-1.34A9.93 9.93 0 0012 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.66 0-3.22-.44-4.57-1.22l-.33-.19-3.02.79.82-2.96-.21-.34A7.96 7.96 0 014 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8zm4.45-5.87c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.48-.4-.41-.54-.42l-.46-.01c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.18 1.11.16 1.52.1.46-.07 1.43-.59 1.63-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28z"/>
      </svg>
    </div>
    <h1>ZapChat</h1>
    <p>Connect. Chat. Share.</p>
  </div>

  <div class="auth-card">
    <div class="auth-tabs">
      <button class="auth-tab active" onclick="switchTab('login')">Sign In</button>
      <button class="auth-tab" onclick="switchTab('register')">Sign Up</button>
    </div>

    <!-- Login Form -->
    <form id="login-form" onsubmit="handleLogin(event)">
      <div class="form-group">
        <label>Username or Email</label>
        <input type="text" name="identifier" placeholder="Enter username or email" autocomplete="username" required>
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="password" name="password" placeholder="Enter password" autocomplete="current-password" required>
      </div>
      <button type="submit" class="btn-primary" id="login-btn">Sign In</button>
      <div class="auth-error" id="login-error"></div>
    </form>

    <!-- Register Form -->
    <form id="register-form" onsubmit="handleRegister(event)">
      <div class="form-group">
        <label>Username</label>
        <input type="text" name="username" placeholder="Choose a username (3-20 chars)" autocomplete="username" required>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input type="email" name="email" placeholder="Your email address" autocomplete="email" required>
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="password" name="password" placeholder="Min 6 characters" autocomplete="new-password" required>
      </div>
      <button type="submit" class="btn-primary" id="register-btn">Create Account</button>
      <div class="auth-error" id="register-error"></div>
    </form>
  </div>
</div>

<script>
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (i === 0 && tab==='login') || (i === 1 && tab==='register'));
  });
  document.getElementById('login-form').style.display = tab === 'login' ? '' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? '' : 'none';
  document.getElementById('login-error').style.display = 'none';
  document.getElementById('register-error').style.display = 'none';
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const err = document.getElementById('login-error');
  const form = e.target;
  btn.textContent = 'Signing in...';
  btn.disabled = true;
  err.style.display = 'none';

  const data = new FormData();
  data.append('action', 'login');
  data.append('identifier', form.identifier.value.trim());
  data.append('password', form.password.value);

  try {
    const res = await fetch('api/auth.php', { method: 'POST', body: data });
    const json = await res.json();
    if (json.success) {
      window.location.href = 'app.php';
    } else {
      err.textContent = json.error || 'Login failed';
      err.style.display = 'block';
    }
  } catch {
    err.textContent = 'Connection error. Please try again.';
    err.style.display = 'block';
  }
  btn.textContent = 'Sign In';
  btn.disabled = false;
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('register-btn');
  const err = document.getElementById('register-error');
  const form = e.target;
  btn.textContent = 'Creating account...';
  btn.disabled = true;
  err.style.display = 'none';

  const data = new FormData();
  data.append('action', 'register');
  data.append('username', form.username.value.trim());
  data.append('email', form.email.value.trim());
  data.append('password', form.password.value);

  try {
    const res = await fetch('api/auth.php', { method: 'POST', body: data });
    const json = await res.json();
    if (json.success) {
      window.location.href = 'app.php';
    } else {
      err.textContent = json.error || 'Registration failed';
      err.style.display = 'block';
    }
  } catch {
    err.textContent = 'Connection error. Please try again.';
    err.style.display = 'block';
  }
  btn.textContent = 'Create Account';
  btn.disabled = false;
}
</script>
</body>
</html>
