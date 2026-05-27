exports.validationResult = (req) => {
  const errors = [];
  const { username, email, password } = req.body;

  if (req.path === '/register') {
    if (!username || username.length < 3) {
      errors.push('Username must be at least 3 characters');
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      errors.push('Valid email is required');
    }
    if (!password || password.length < 6) {
      errors.push('Password must be at least 6 characters');
    }
  }

  if (req.path === '/login') {
    if (!email) errors.push('Email is required');
    if (!password) errors.push('Password is required');
  }

  return { isEmpty: () => errors.length === 0, join: (sep) => errors.join(sep) };
};

exports.sanitizeInput = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>"'&]/g, '');
};
