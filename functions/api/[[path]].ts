import { scrypt } from '@noble/hashes/scrypt.js';

type Env = {
  DB: D1Database;
};

type UserRow = {
  id: string;
  email: string;
  password_hash?: string;
  name: string;
  currency?: string | null;
  calendar_type?: string | null;
};

type SessionRow = {
  token: string;
  user_id: string;
  expires_at: number;
};

type IncomeRow = {
  id: string;
  user_id: string;
  amount: number;
  type: string;
  deposit_date: string;
  target_month?: string | null;
};

type ExpenseRow = {
  id: string;
  user_id: string;
  amount: number;
  date?: string | null;
  category: string;
  description?: string | null;
  status: string;
  target_month?: string | null;
};

type AuthenticatedUser = Pick<UserRow, 'id' | 'email' | 'name'>;

const SESSION_COOKIE = 'session_token';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const PBKDF2_ITERATIONS = 210_000;
const PBKDF2_KEY_LENGTH = 32;

function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { ...init, headers });
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const cookie of cookieHeader.split(';')) {
    const [rawName, ...rawValue] = cookie.trim().split('=');
    if (!rawName || rawValue.length === 0) continue;
    cookies[rawName] = decodeURIComponent(rawValue.join('='));
  }

  return cookies;
}

function shouldUseSecureCookie(request: Request): boolean {
  return new URL(request.url).protocol === 'https:';
}

function createSessionCookie(token: string, request: Request): string {
  const secure = shouldUseSecureCookie(request) ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`;
}

function clearSessionCookie(request: Request): string {
  const secure = shouldUseSecureCookie(request) ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

function getSessionToken(request: Request): string | null {
  return parseCookies(request.headers.get('Cookie'))[SESSION_COOKIE] ?? null;
}

function randomHex(byteLength: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function arrayBufferToHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function derivePasswordHash(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(salt),
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    PBKDF2_KEY_LENGTH * 8,
  );

  return arrayBufferToHex(bits);
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomHex(16);
  const hash = await derivePasswordHash(password, salt);
  return `pbkdf2:${PBKDF2_ITERATIONS}:${salt}:${hash}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, iterations, salt, hash] = stored.split(':');

  if (algorithm === 'pbkdf2') {
    if (iterations !== String(PBKDF2_ITERATIONS) || !salt || !hash) {
      return false;
    }

    const verifyHash = await derivePasswordHash(password, salt);
    return timingSafeEqual(verifyHash, hash);
  }

  const [legacySalt, legacyHash] = stored.split(':');
  if (!legacySalt || !legacyHash) return false;

  const encoder = new TextEncoder();
  const verifyHash = arrayBufferToHex(
    scrypt(encoder.encode(password), encoder.encode(legacySalt), {
      N: 16_384,
      r: 8,
      p: 1,
      dkLen: 64,
    }).buffer,
  );
  return timingSafeEqual(verifyHash, legacyHash);
}

async function readJsonBody<T extends Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

function parseRoutePath(paramsPath: string | string[] | undefined): string[] {
  if (!paramsPath) return [];
  return Array.isArray(paramsPath) ? paramsPath : [paramsPath];
}

function formatUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    currency: user.currency || '$',
    calendar_type: user.calendar_type || 'Gregorian',
  };
}

async function getAuthenticatedUser(db: D1Database, request: Request): Promise<AuthenticatedUser | Response> {
  const token = getSessionToken(request);
  if (!token) {
    return json({ error: 'Unauthorized: No session token provided' }, { status: 401 });
  }

  const session = await db
    .prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > ?')
    .bind(token, Date.now())
    .first<SessionRow>();

  if (!session) {
    return json({ error: 'Unauthorized: Invalid or expired session' }, { status: 401 });
  }

  const user = await db
    .prepare('SELECT id, email, name FROM users WHERE id = ?')
    .bind(session.user_id)
    .first<AuthenticatedUser>();

  if (!user) {
    return json({ error: 'Unauthorized: User not found' }, { status: 401 });
  }

  return user;
}

async function handleHealth(): Promise<Response> {
  return json({ status: 'ok', timestamp: new Date().toISOString() });
}

async function handleRegister(db: D1Database, request: Request): Promise<Response> {
  const { email, password, name } = await readJsonBody<{
    email?: string;
    password?: string;
    name?: string;
  }>(request);

  if (!email || !password || !name) {
    return json({ error: 'Email, password, and name are required' }, { status: 400 });
  }

  const existingUser = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existingUser) {
    return json({ error: 'User with this email already exists' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(password);
  const token = randomHex(32);
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;

  await db.batch([
    db
      .prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)')
      .bind(id, email, passwordHash, name),
    db
      .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
      .bind(token, id, expiresAt),
  ]);

  return json(
    {
      message: 'User registered successfully',
      user: { id, email, name, currency: '$', calendar_type: 'Gregorian' },
    },
    {
      status: 201,
      headers: { 'Set-Cookie': createSessionCookie(token, request) },
    },
  );
}

async function handleLogin(db: D1Database, request: Request): Promise<Response> {
  const { email, password } = await readJsonBody<{
    email?: string;
    password?: string;
  }>(request);

  if (!email || !password) {
    return json({ error: 'Email and password are required' }, { status: 400 });
  }

  const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();

  if (!user || !user.password_hash || !(await verifyPassword(password, user.password_hash))) {
    return json({ error: 'Invalid email or password' }, { status: 401 });
  }

  if (!user.password_hash.startsWith('pbkdf2:')) {
    const upgradedPasswordHash = await hashPassword(password);
    await db
      .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(upgradedPasswordHash, user.id)
      .run();
  }

  const token = randomHex(32);
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  await db
    .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(token, user.id, expiresAt)
    .run();

  return json(
    {
      message: 'Login successful',
      user: formatUser(user),
    },
    {
      headers: { 'Set-Cookie': createSessionCookie(token, request) },
    },
  );
}

async function handleLogout(db: D1Database, request: Request): Promise<Response> {
  const token = getSessionToken(request);

  if (token) {
    await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
  }

  return json(
    { message: 'Logged out successfully' },
    {
      headers: { 'Set-Cookie': clearSessionCookie(request) },
    },
  );
}

async function handleMe(db: D1Database, request: Request): Promise<Response> {
  const token = getSessionToken(request);
  if (!token) return json({ user: null });

  const session = await db
    .prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > ?')
    .bind(token, Date.now())
    .first<SessionRow>();

  if (!session) return json({ user: null });

  const user = await db
    .prepare('SELECT id, email, name, currency, calendar_type FROM users WHERE id = ?')
    .bind(session.user_id)
    .first<UserRow>();

  return json({ user: user ? formatUser(user) : null });
}

async function handleSettings(db: D1Database, request: Request): Promise<Response> {
  const authUser = await getAuthenticatedUser(db, request);
  if (authUser instanceof Response) return authUser;

  const { currency, calendar_type, name } = await readJsonBody<{
    currency?: string;
    calendar_type?: string;
    name?: string;
  }>(request);

  await db
    .prepare(
      'UPDATE users SET currency = COALESCE(?, currency), calendar_type = COALESCE(?, calendar_type), name = COALESCE(?, name) WHERE id = ?',
    )
    .bind(currency ?? null, calendar_type ?? null, name ?? null, authUser.id)
    .run();

  const user = await db
    .prepare('SELECT id, email, name, currency, calendar_type FROM users WHERE id = ?')
    .bind(authUser.id)
    .first<UserRow>();

  return json({
    message: 'Settings updated successfully',
    user: user ? formatUser(user) : formatUser(authUser),
  });
}

async function handleGetIncomes(db: D1Database, request: Request, userId: string): Promise<Response> {
  const url = new URL(request.url);
  const year = url.searchParams.get('year');

  let query = 'SELECT * FROM incomes WHERE user_id = ?';
  const params: (string | number | null)[] = [userId];

  if (year) {
    query += " AND strftime('%Y', deposit_date) = ?";
    params.push(year);
  }

  query += ' ORDER BY deposit_date DESC';

  const { results } = await db.prepare(query).bind(...params).all<IncomeRow>();
  return json(results);
}

async function handleCreateIncome(db: D1Database, request: Request, userId: string): Promise<Response> {
  const { amount, type, deposit_date, target_month } = await readJsonBody<{
    amount?: string | number;
    type?: string;
    deposit_date?: string;
    target_month?: string | null;
  }>(request);

  if (!amount || !type || !deposit_date) {
    return json({ error: 'Amount, income type, and deposit date are required' }, { status: 400 });
  }

  const parsedAmount = Number.parseFloat(String(amount));
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return json({ error: 'Amount must be a positive number' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const storedTargetMonth = type === 'Fixed Salary' ? target_month || null : null;

  await db
    .prepare('INSERT INTO incomes (id, user_id, amount, type, deposit_date, target_month) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, userId, parsedAmount, type, deposit_date, storedTargetMonth)
    .run();

  return json(
    {
      id,
      user_id: userId,
      amount: parsedAmount,
      type,
      deposit_date,
      target_month: storedTargetMonth,
    },
    { status: 201 },
  );
}

async function handleDeleteIncome(db: D1Database, id: string, userId: string): Promise<Response> {
  const income = await db
    .prepare('SELECT * FROM incomes WHERE id = ? AND user_id = ?')
    .bind(id, userId)
    .first<IncomeRow>();

  if (!income) {
    return json({ error: 'Income not found or unauthorized' }, { status: 404 });
  }

  await db.prepare('DELETE FROM incomes WHERE id = ?').bind(id).run();
  return json({ message: 'Income deleted successfully' });
}

async function handleGetExpenses(db: D1Database, request: Request, userId: string): Promise<Response> {
  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const category = url.searchParams.get('category');
  const year = url.searchParams.get('year');
  const month = url.searchParams.get('month');
  const search = url.searchParams.get('search');

  let query = 'SELECT * FROM expenses WHERE user_id = ?';
  const params: (string | number | null)[] = [userId];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  if (year) {
    if (month) {
      query += " AND ((status = 'Paid' AND strftime('%Y-%m', date) = ?) OR (status = 'Draft/Committed' AND target_month = ?))";
      const formattedMonth = `${year}-${month.padStart(2, '0')}`;
      params.push(formattedMonth, formattedMonth);
    } else {
      query += " AND ((status = 'Paid' AND strftime('%Y', date) = ?) OR (status = 'Draft/Committed' AND strftime('%Y', target_month || '-01') = ?))";
      params.push(year, year);
    }
  }

  if (search) {
    query += ' AND description LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY CASE WHEN status = "Draft/Committed" THEN 0 ELSE 1 END, date DESC, target_month DESC';

  const { results } = await db.prepare(query).bind(...params).all<ExpenseRow>();
  return json(results);
}

async function handleCreateExpense(db: D1Database, request: Request, userId: string): Promise<Response> {
  const { amount, date, category, description, status, target_month } = await readJsonBody<{
    amount?: string | number;
    date?: string | null;
    category?: string;
    description?: string;
    status?: string;
    target_month?: string | null;
  }>(request);

  if (!amount || !category || !status) {
    return json({ error: 'Amount, category, and status are required' }, { status: 400 });
  }

  const parsedAmount = Number.parseFloat(String(amount));
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return json({ error: 'Amount must be a positive number' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const actualDate = status === 'Paid' ? date || null : null;
  const actualTargetMonth = status === 'Draft/Committed' ? target_month || null : null;
  const safeDescription = description || '';

  await db
    .prepare(
      'INSERT INTO expenses (id, user_id, amount, date, category, description, status, target_month) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(id, userId, parsedAmount, actualDate, category, safeDescription, status, actualTargetMonth)
    .run();

  return json(
    {
      id,
      user_id: userId,
      amount: parsedAmount,
      date: actualDate,
      category,
      description: safeDescription,
      status,
      target_month: actualTargetMonth,
    },
    { status: 201 },
  );
}

async function handleUpdateExpense(db: D1Database, request: Request, id: string, userId: string): Promise<Response> {
  const expense = await db
    .prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?')
    .bind(id, userId)
    .first<ExpenseRow>();

  if (!expense) {
    return json({ error: 'Expense not found or unauthorized' }, { status: 404 });
  }

  const { amount, date, category, description, status, target_month } = await readJsonBody<{
    amount?: string | number;
    date?: string | null;
    category?: string;
    description?: string;
    status?: string;
    target_month?: string | null;
  }>(request);

  const updatedAmount = amount !== undefined ? Number.parseFloat(String(amount)) : expense.amount;
  if (!Number.isFinite(updatedAmount) || updatedAmount <= 0) {
    return json({ error: 'Amount must be a positive number' }, { status: 400 });
  }

  const updatedCategory = category !== undefined ? category : expense.category;
  const updatedDescription = description !== undefined ? description : expense.description || '';
  const updatedStatus = status !== undefined ? status : expense.status;

  let updatedDate = expense.date || null;
  let updatedTargetMonth = expense.target_month || null;

  if (updatedStatus === 'Paid') {
    updatedDate = date || new Date().toISOString().split('T')[0];
    updatedTargetMonth = null;
  } else if (updatedStatus === 'Draft/Committed') {
    updatedDate = null;
    updatedTargetMonth = target_month || new Date().toISOString().slice(0, 7);
  }

  await db
    .prepare('UPDATE expenses SET amount = ?, date = ?, category = ?, description = ?, status = ?, target_month = ? WHERE id = ?')
    .bind(updatedAmount, updatedDate, updatedCategory, updatedDescription, updatedStatus, updatedTargetMonth, id)
    .run();

  return json({
    id,
    user_id: userId,
    amount: updatedAmount,
    date: updatedDate,
    category: updatedCategory,
    description: updatedDescription,
    status: updatedStatus,
    target_month: updatedTargetMonth,
  });
}

async function handleDeleteExpense(db: D1Database, id: string, userId: string): Promise<Response> {
  const expense = await db
    .prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?')
    .bind(id, userId)
    .first<ExpenseRow>();

  if (!expense) {
    return json({ error: 'Expense not found or unauthorized' }, { status: 404 });
  }

  await db.prepare('DELETE FROM expenses WHERE id = ?').bind(id).run();
  return json({ message: 'Expense deleted successfully' });
}

async function handleAnalytics(db: D1Database, request: Request, userId: string): Promise<Response> {
  const url = new URL(request.url);
  const timeframe = url.searchParams.get('timeframe');
  const year = url.searchParams.get('year');
  const month = url.searchParams.get('month');
  const startDate = url.searchParams.get('startDate');
  const endDate = url.searchParams.get('endDate');

  const targetYear = year || new Date().getFullYear().toString();
  const targetMonth = month ? month.padStart(2, '0') : (new Date().getMonth() + 1).toString().padStart(2, '0');

  let incomeQuery = 'SELECT * FROM incomes WHERE user_id = ?';
  let expenseQuery = 'SELECT * FROM expenses WHERE user_id = ?';
  const incomeParams: (string | number | null)[] = [userId];
  const expenseParams: (string | number | null)[] = [userId];

  if (timeframe === 'monthly') {
    incomeQuery += " AND strftime('%Y-%m', deposit_date) = ?";
    incomeParams.push(`${targetYear}-${targetMonth}`);

    expenseQuery += " AND ((status = 'Paid' AND strftime('%Y-%m', date) = ?) OR (status = 'Draft/Committed' AND target_month = ?))";
    expenseParams.push(`${targetYear}-${targetMonth}`, `${targetYear}-${targetMonth}`);
  } else if (timeframe === 'annual') {
    incomeQuery += " AND strftime('%Y', deposit_date) = ?";
    incomeParams.push(targetYear);

    expenseQuery += " AND ((status = 'Paid' AND strftime('%Y', date) = ?) OR (status = 'Draft/Committed' AND strftime('%Y', target_month || '-01') = ?))";
    expenseParams.push(targetYear, targetYear);
  } else if (timeframe === 'custom' && startDate && endDate) {
    incomeQuery += ' AND deposit_date BETWEEN ? AND ?';
    incomeParams.push(startDate, endDate);

    expenseQuery += " AND ((status = 'Paid' AND date BETWEEN ? AND ?) OR (status = 'Draft/Committed' AND (target_month || '-01') BETWEEN ? AND ?))";
    expenseParams.push(startDate, endDate, startDate, endDate);
  } else {
    incomeQuery += " AND strftime('%Y-%m', deposit_date) = ?";
    incomeParams.push(`${targetYear}-${targetMonth}`);

    expenseQuery += " AND ((status = 'Paid' AND strftime('%Y-%m', date) = ?) OR (status = 'Draft/Committed' AND target_month = ?))";
    expenseParams.push(`${targetYear}-${targetMonth}`, `${targetYear}-${targetMonth}`);
  }

  const [{ results: incomes }, { results: expenses }] = await db.batch([
    db.prepare(incomeQuery).bind(...incomeParams),
    db.prepare(expenseQuery).bind(...expenseParams),
  ]) as [D1Result<IncomeRow>, D1Result<ExpenseRow>];

  let totalIncome = 0;
  let fixedSalaryTotal = 0;
  let freelanceTotal = 0;
  let investmentTotal = 0;
  let giftTotal = 0;
  let otherIncomeTotal = 0;

  for (const income of incomes) {
    totalIncome += income.amount;
    if (income.type === 'Fixed Salary') fixedSalaryTotal += income.amount;
    else if (income.type === 'Freelance') freelanceTotal += income.amount;
    else if (income.type === 'Investment') investmentTotal += income.amount;
    else if (income.type === 'Gift') giftTotal += income.amount;
    else otherIncomeTotal += income.amount;
  }

  let totalExpense = 0;
  let totalPaidExpense = 0;
  let totalDraftExpense = 0;
  const categoryTotals: Record<string, number> = {};

  for (const expense of expenses) {
    totalExpense += expense.amount;
    if (expense.status === 'Paid') totalPaidExpense += expense.amount;
    else totalDraftExpense += expense.amount;
    categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
  }

  const netBalance = totalIncome - totalExpense;
  const fixedSalaryCoverage = totalExpense > 0 ? (fixedSalaryTotal / totalExpense) * 100 : 0;
  const freelanceCoverage = totalExpense > 0 ? (freelanceTotal / totalExpense) * 100 : 0;
  const isOverspendingFixedSalary = totalExpense > fixedSalaryTotal;
  const fixedSalaryDeficit = isOverspendingFixedSalary ? totalExpense - fixedSalaryTotal : 0;

  let momTrend = null;
  if (timeframe === 'monthly' || !timeframe) {
    const prevYear = Number.parseInt(targetMonth, 10) === 1 ? Number.parseInt(targetYear, 10) - 1 : Number.parseInt(targetYear, 10);
    const prevMonth = Number.parseInt(targetMonth, 10) === 1 ? 12 : Number.parseInt(targetMonth, 10) - 1;
    const prevMonthStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;

    const [{ results: prevIncomes }, { results: prevExpenses }] = await db.batch([
      db
        .prepare("SELECT amount FROM incomes WHERE user_id = ? AND strftime('%Y-%m', deposit_date) = ?")
        .bind(userId, prevMonthStr),
      db
        .prepare("SELECT amount, status FROM expenses WHERE user_id = ? AND ((status = 'Paid' AND strftime('%Y-%m', date) = ?) OR (status = 'Draft/Committed' AND target_month = ?))")
        .bind(userId, prevMonthStr, prevMonthStr),
    ]) as [D1Result<Pick<IncomeRow, 'amount'>>, D1Result<Pick<ExpenseRow, 'amount' | 'status'>>];

    const prevTotalIncome = prevIncomes.reduce((sum, income) => sum + income.amount, 0);
    const prevTotalExpense = prevExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    momTrend = {
      previousMonth: prevMonthStr,
      prevIncome: prevTotalIncome,
      prevExpense: prevTotalExpense,
      incomeChangePercent: prevTotalIncome > 0 ? ((totalIncome - prevTotalIncome) / prevTotalIncome) * 100 : 0,
      expenseChangePercent: prevTotalExpense > 0 ? ((totalExpense - prevTotalExpense) / prevTotalExpense) * 100 : 0,
      incomeChangeAbsolute: totalIncome - prevTotalIncome,
      expenseChangeAbsolute: totalExpense - prevTotalExpense,
    };
  }

  return json({
    timeframe: timeframe || 'monthly',
    range: { year: targetYear, month: targetMonth, startDate, endDate },
    summary: {
      totalIncome,
      totalExpense,
      totalPaidExpense,
      totalDraftExpense,
      netBalance,
      remainingProgrammableBudget: totalIncome - totalDraftExpense,
    },
    incomeBreakdown: {
      'Fixed Salary': fixedSalaryTotal,
      Freelance: freelanceTotal,
      Investment: investmentTotal,
      Gift: giftTotal,
      Other: otherIncomeTotal,
    },
    expenseBreakdown: categoryTotals,
    coverage: {
      fixedSalaryCoverage,
      freelanceCoverage,
      fixedSalaryTotal,
      freelanceTotal,
    },
    alerter: {
      isOverspendingFixedSalary,
      fixedSalaryDeficit,
      message: isOverspendingFixedSalary
        ? `Expenses exceed Fixed Salary by $${fixedSalaryDeficit.toFixed(2)}. Past savings or freelance income of $${Math.min(freelanceTotal, fixedSalaryDeficit).toFixed(2)} consumed.`
        : 'Expenses are within Fixed Salary budget.',
    },
    momTrend,
  });
}

async function handleApiRequest(request: Request, env: Env, segments: string[]): Promise<Response> {
  const [resource, subResource, id] = segments;
  const method = request.method.toUpperCase();

  if (!env.DB) {
    return json({ error: 'D1 binding DB is not configured' }, { status: 500 });
  }

  if (method === 'GET' && resource === 'health') return handleHealth();

  if (resource === 'auth') {
    if (method === 'POST' && subResource === 'register') return handleRegister(env.DB, request);
    if (method === 'POST' && subResource === 'login') return handleLogin(env.DB, request);
    if (method === 'POST' && subResource === 'logout') return handleLogout(env.DB, request);
    if (method === 'GET' && subResource === 'me') return handleMe(env.DB, request);
    if (method === 'PUT' && subResource === 'settings') return handleSettings(env.DB, request);
  }

  const authUser = await getAuthenticatedUser(env.DB, request);
  if (authUser instanceof Response) return authUser;

  if (resource === 'incomes') {
    if (method === 'GET' && !subResource) return handleGetIncomes(env.DB, request, authUser.id);
    if (method === 'POST' && !subResource) return handleCreateIncome(env.DB, request, authUser.id);
    if (method === 'DELETE' && subResource) return handleDeleteIncome(env.DB, subResource, authUser.id);
  }

  if (resource === 'expenses') {
    if (method === 'GET' && !subResource) return handleGetExpenses(env.DB, request, authUser.id);
    if (method === 'POST' && !subResource) return handleCreateExpense(env.DB, request, authUser.id);
    if (method === 'PUT' && subResource) return handleUpdateExpense(env.DB, request, subResource, authUser.id);
    if (method === 'DELETE' && subResource) return handleDeleteExpense(env.DB, subResource, authUser.id);
  }

  if (method === 'GET' && resource === 'analytics') {
    return handleAnalytics(env.DB, request, authUser.id);
  }

  return json({ error: 'Not found' }, { status: 404 });
}

export const onRequest: PagesFunction<Env> = async (context) => {
  try {
    const segments = parseRoutePath(context.params.path);
    return await handleApiRequest(context.request, context.env, segments);
  } catch (error) {
    console.error('API error:', error);
    return json({ error: 'Internal Server Error' }, { status: 500 });
  }
};
