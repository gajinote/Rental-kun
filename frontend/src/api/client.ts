import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  headers: {
    'Content-Type': 'application/json',
    ...(import.meta.env.VITE_API_KEY
      ? { 'X-API-Key': import.meta.env.VITE_API_KEY }
      : {}),
  },
})

client.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        error.message = 'サーバーに接続できません'
      } else {
        const detail = error.response.data?.detail
        if (detail) {
          error.message = typeof detail === 'string' ? detail : JSON.stringify(detail)
        }
      }
    }
    return Promise.reject(error)
  }
)

export default client
