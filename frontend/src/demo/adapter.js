// Stands in for the Spring Boot backend on the hosted demo, which only serves the frontend.
// Mirrors the /api endpoints and keeps changes in this browser's localStorage.
import { AxiosError } from 'axios'
import seedBooks from './books.json'

const KEY = 'library-demo-v1'
const DAY = 24 * 60 * 60 * 1000

const isoDate = (offsetDays = 0) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10)

function seed() {
  const books = seedBooks.map(b => ({ ...b }))
  const users = [
    ['Mona Hassan', 'mona@example.com'],
    ['Omar Adel', 'omar@example.com'],
    ['Salma Nabil', 'salma@example.com'],
  ].map(([name, email]) => ({ id: crypto.randomUUID(), name, email }))
  const loans = [[0, 0, -20], [1, 3, -5]].map(([u, b, borrowed]) => {
    books[b].availableCopies -= 1
    return {
      id: crypto.randomUUID(), userId: users[u].id, bookId: books[b].id,
      borrowedDate: isoDate(borrowed), dueDate: isoDate(borrowed + 14),
      returnedDate: null, fineAccrued: 0,
    }
  })
  return { books, users, loans }
}

let memory

function load() {
  if (memory) return memory
  try {
    memory = JSON.parse(localStorage.getItem(KEY))
  } catch {
    memory = null
  }
  memory ||= seed()
  save()
  return memory
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch {
    // Storage can be blocked; the demo then lasts until the page reloads.
  }
}

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function handle(method, path, body, params) {
  const db = load()

  if (method === 'get') {
    if (path === '/books') return [200, db.books]
    if (path === '/users') return [200, db.users]
    if (path === '/loans') return [200, db.loans]
    if (path === '/loans/active') return [200, db.loans.filter(l => !l.returnedDate)]
  }

  if (method === 'post' && path === '/books') {
    const copies = Math.max(1, Number(body.copies) || 1)
    const book = { id: crypto.randomUUID(), title: body.title, author: body.author, totalCopies: copies, availableCopies: copies }
    db.books.push(book)
    return [201, book]
  }

  if (method === 'post' && path === '/users') {
    if (db.users.some(u => u.email === body.email)) throw new ApiError(400, `User with email ${body.email} already exists`)
    const user = { id: crypto.randomUUID(), name: body.name, email: body.email }
    db.users.push(user)
    return [201, user]
  }

  if (method === 'post' && path === '/loans/borrow') {
    const book = db.books.find(b => b.id === params.bookId)
    if (!book) throw new ApiError(400, 'Book not found')
    if (book.availableCopies < 1) throw new ApiError(409, `No copies available for book: ${book.title}`)
    if (!db.users.some(u => u.id === params.userId)) throw new ApiError(400, 'User not found')
    const loan = {
      id: crypto.randomUUID(), userId: params.userId, bookId: book.id,
      borrowedDate: isoDate(), dueDate: isoDate(Math.max(1, Number(params.loanDays) || 1)),
      returnedDate: null, fineAccrued: 0,
    }
    book.availableCopies -= 1
    db.loans.push(loan)
    return [201, loan]
  }

  if (method === 'post' && path === '/loans/return') {
    const loan = db.loans.find(l => l.id === params.loanId)
    if (!loan) throw new ApiError(400, 'Loan not found')
    if (!loan.returnedDate) {
      const book = db.books.find(b => b.id === loan.bookId)
      if (book) book.availableCopies += 1
      loan.returnedDate = params.returnDate || isoDate()
      // 1.00 per day overdue, the backend's daily fine rate
      loan.fineAccrued = Math.max(0, Math.round((Date.parse(loan.returnedDate) - Date.parse(loan.dueDate)) / DAY))
    }
    return [200, loan]
  }

  throw new ApiError(404, 'Not found')
}

export default async function demoAdapter(config) {
  const respond = (status, data) => ({ status, statusText: '', headers: {}, config, data: structuredClone(data) })
  try {
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    const [status, data] = handle(config.method, config.url, body, config.params || {})
    save()
    return respond(status, data)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, null, respond(error.status, error.message))
  }
}
