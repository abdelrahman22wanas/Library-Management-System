import axios from 'axios'
import demoAdapter from '../demo/adapter'

const apiUrl = import.meta.env.VITE_API_URL

// A production build with no backend configured runs on built-in demo data.
export const isDemo = !apiUrl && !import.meta.env.DEV

const client = axios.create(
  isDemo
    ? { adapter: demoAdapter }
    : { baseURL: apiUrl || 'http://localhost:8080/api' },
)

export default client
