import axios from 'axios';

// Cliente dedicado ao backend do JobHunter: sem token nem interceptors do template.
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
});

export default http;
