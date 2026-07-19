import env from '../config/env';

const getHeaders = () => {
  const headers = {
    'Content-Type': 'application/json'
  };
  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const getUrl = (url) => {
  if (url.startsWith('/') && env.API_URL) {
    return `${env.API_URL}${url}`;
  }
  return url;
};

export const api = {
  get: async (url) => {
    const res = await fetch(getUrl(url), {
      method: 'GET',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  },

  post: async (url, body) => {
    const res = await fetch(getUrl(url), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  }
};

