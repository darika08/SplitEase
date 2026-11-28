
import { useEffect, useState } from 'react';
import './App.css';

const API = 'https://splitease-urw9.onrender.com/api';
const money = n => `₹${Number(n || 0).toFixed(2)}`;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('spliteaseToken') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('spliteaseUser') || 'null'));
  const [theme, setTheme] = useState(localStorage.getItem('spliteaseTheme') || 'light');

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [page, setPage] = useState('dashboard');
  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberEmail, setMemberEmail] = useState('');

  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [settlements, setSettlements] = useState([]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [splitWith, setSplitWith] = useState([]);
  const [paidTo, setPaidTo] = useState('');
  const [settleAmount, setSettleAmount] = useState('');

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem('spliteaseToken')}`,
    'Content-Type': 'application/json'
  });

  async function request(path, options = {}) {
    const r = await fetch(API + path, {
      ...options,
      headers: {
        ...headers(),
        ...(options.headers || {})
      }
    });

    const d = await r.json();

    if (!r.ok) {
      throw Error(d.message || 'Request failed');
    }

    return d;
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('spliteaseTheme', theme);
  }, [theme]);

  useEffect(() => {
    if (token) loadGroups();
  }, [token]);

  async function auth(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      const d = await request(
        '/auth/' + (mode === 'login' ? 'login' : 'register'),
        {
          method: 'POST',
          body: JSON.stringify(
            mode === 'login'
              ? { email, password }
              : { name, email, password }
          )
        }
      );

      localStorage.setItem('spliteaseToken', d.token);
      localStorage.setItem('spliteaseUser', JSON.stringify(d.user));

      setToken(d.token);
      setUser(d.user);
      setPassword('');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadGroups() {
    try {
      const d = await request('/groups');
      setGroups(d.groups || []);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function createGroup(e) {
    e.preventDefault();

    try {
      await request('/groups', {
        method: 'POST',
        body: JSON.stringify({ name: groupName })
      });

      setGroupName('');
      await loadGroups();
      setMessage('Group created successfully.');
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function openGroup(g) {
    setSelected(g);
    setPage('details');
    setMessage('');

    try {
      const d = await request('/groups/' + g.id);
      setSelected(d.group);
      setMembers(d.members || []);
      await loadFinance(g.id);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function loadFinance(id = selected?.id) {
    if (!id) return;

    try {
      const [e, b, s] = await Promise.all([
        request(`/groups/${id}/expenses`),
        request(`/groups/${id}/balances`),
        request(`/groups/${id}/settlements`)
      ]);

      setExpenses(e.expenses || []);
      setBalances(b.balances || []);
      setSettlements(s.settlements || []);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function addMember(e) {
    e.preventDefault();

    try {
      await request(`/groups/${selected.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail })
      });

      setMemberEmail('');
      await openGroup(selected);
      setMessage('Member added.');
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function addExpense(e) {
    e.preventDefault();

    try {
      await request(`/groups/${selected.id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          amount: Number(amount),
          splitWith
        })
      });

      setTitle('');
      setAmount('');
      setSplitWith([]);

      await loadFinance();
      setMessage('Expense added.');
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function removeExpense(id) {
    if (!confirm('Delete this expense?')) return;

    try {
      await request(`/expenses/${id}`, {
        method: 'DELETE'
      });

      await loadFinance();
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function addSettlement(e) {
    e.preventDefault();

    try {
      await request(`/groups/${selected.id}/settlements`, {
        method: 'POST',
        body: JSON.stringify({
          paidTo: Number(paidTo),
          amount: Number(settleAmount)
        })
      });

      setPaidTo('');
      setSettleAmount('');

      await loadFinance();
      setMessage('Settlement recorded.');
    } catch (e) {
      setMessage(e.message);
    }
  }

  // LOGOUT FUNCTION
  function logout() {
    localStorage.removeItem('spliteaseToken');
    localStorage.removeItem('spliteaseUser');

    setToken('');
    setUser(null);

    setGroups([]);
    setSelected(null);
    setMembers([]);

    setExpenses([]);
    setBalances([]);
    setSettlements([]);

    setPage('dashboard');
    setMode('login');

    setName('');
    setEmail('');
    setPassword('');
    setMessage('');

    setGroupName('');
    setMemberEmail('');
    setTitle('');
    setAmount('');
    setSplitWith([]);
    setPaidTo('');
    setSettleAmount('');
  }

  // LOGIN AND REGISTRATION PAGE
  if (!token) {
    return (
      <div className="auth-page">

        <header className="auth-topbar">
          <a className="brand">
            Split<span>Ease</span><i>.</i>
          </a>

          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? '◐ Dark' : '☀ Light'}
          </button>
        </header>

        <main className="auth-layout">

          <section className="auth-story">
            <div className="story-pill">✦ SHARING MADE SIMPLE</div>

            <h1>
              Great memories.<br />
              <span>Fairer splits.</span>
            </h1>

            <p className="story-description">
              From weekend plans to everyday expenses, keep everyone on
              the same page without awkward calculations.
            </p>

            <div className="story-benefits">

              <div className="benefit-item">
                <span className="benefit-icon">↗</span>
                <div>
                  <strong>Split without stress</strong>
                  <small>Share expenses with ease.</small>
                </div>
              </div>

              <div className="benefit-item">
                <span className="benefit-icon">◉</span>
                <div>
                  <strong>Know where you stand</strong>
                  <small>Track every shared payment.</small>
                </div>
              </div>

              <div className="benefit-item">
                <span className="benefit-icon">✓</span>
                <div>
                  <strong>Settle up simply</strong>
                  <small>Make every split feel fair.</small>
                </div>
              </div>

            </div>
          </section>

          <section className="auth-panel">
            <div className="auth-card">

              <div className="auth-card-top">
                <div className="auth-card-icon">✳</div>
                <span>
                  {mode === 'login' ? 'WELCOME BACK' : 'YOUR NEW START'}
                </span>
              </div>

              <h2>
                {mode === 'login'
                  ? 'Let’s get you in.'
                  : 'Create your account.'}
              </h2>

              <p className="auth-subtitle">
                {mode === 'login'
                  ? 'Log in to pick up where you left off.'
                  : 'A little less calculating, a lot more sharing.'}
              </p>

              <div className="auth-switch">
                <button
                  className={mode === 'login' ? 'selected' : ''}
                  onClick={() => {
                    setMode('login');
                    setMessage('');
                  }}
                >
                  Log in
                </button>

                <button
                  className={mode === 'register' ? 'selected' : ''}
                  onClick={() => {
                    setMode('register');
                    setMessage('');
                  }}
                >
                  Sign up
                </button>
              </div>

              <form className="auth-form" onSubmit={auth}>

                {mode === 'register' && (
                  <label className="field">
                    <span>Your name</span>
                    <input
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                      placeholder="Your name"
                    />
                  </label>
                )}

                <label className="field">
                  <span>Email address</span>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                  />
                </label>

                <label className="field">
                  <span>Password</span>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength="6"
                    required
                    placeholder="At least 6 characters"
                  />
                </label>

                {message && (
                  <p className="form-message">{message}</p>
                )}

                <button className="auth-submit" disabled={busy}>
                  {busy
                    ? 'Please wait…'
                    : mode === 'login'
                      ? 'Log in to SplitEase →'
                      : 'Create my account →'}
                </button>

              </form>

              <div className="auth-terms">
                Your shared moments are yours. Use SplitEase responsibly.
              </div>

            </div>
          </section>

        </main>

        <footer className="auth-footer">
          © 2026 SplitEase · Simple sharing. Happier living.
        </footer>

      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="app-shell">

      <aside className="sidebar">

        <a className="brand sidebar-brand">
          Split<span>Ease</span><i>.</i>
        </a>

        <div className="sidebar-label">WORKSPACE</div>

        <button
          className={`side-link ${page === 'dashboard' ? 'side-active' : ''}`}
          onClick={() => setPage('dashboard')}
        >
          ▦ Overview
        </button>

        <button
          className={`side-link ${page === 'groups' ? 'side-active' : ''}`}
          onClick={() => setPage('groups')}
        >
          ♧ My Groups <span className="side-count">{groups.length}</span>
        </button>

        {selected && (
          <>
            <div className="sidebar-label tools-label">GROUP TOOLS</div>

            <button
              className={`side-link ${page === 'details' ? 'side-active' : ''}`}
              onClick={() => setPage('details')}
            >
              ◫ Group details
            </button>

            <button
              className={`side-link ${page === 'expenses' ? 'side-active' : ''}`}
              onClick={() => setPage('expenses')}
            >
              ↗ Expenses
            </button>

            <button
              className={`side-link ${page === 'balances' ? 'side-active' : ''}`}
              onClick={() => setPage('balances')}
            >
              ₹ Balances
            </button>

            <button
              className={`side-link ${page === 'settlements' ? 'side-active' : ''}`}
              onClick={() => setPage('settlements')}
            >
              ⇄ Settlements
            </button>
          </>
        )}

        <div className="sidebar-bottom">
          <div className="sidebar-user">

            <div className="avatar">
              {user?.name?.[0]?.toUpperCase()}
            </div>

            <div className="user-details">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>

            <button
              className="logout-icon"
              onClick={logout}
              title="Logout"
            >
              ↪
            </button>

          </div>
        </div>

      </aside>

      <main className="main-area">

        <header className="dashboard-topbar">

          <div>
            <span className="breadcrumb">WORKSPACE</span>
            <span className="breadcrumb-separator"> / </span>
            <strong>
              {page === 'dashboard'
                ? 'Overview'
                : page === 'groups'
                  ? 'My Groups'
                  : selected?.name || 'Group'}
            </strong>
          </div>

          {/* TOP RIGHT LOGOUT BUTTON */}
          <div className="topbar-right">

            <button
              className="theme-toggle"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? '◐ Dark' : '☀ Light'}
            </button>

            <span className="online-dot" />
            <span>You're all set</span>

            <button
              className="logout-button"
              onClick={logout}
              title="Logout from SplitEase"
            >
              ↪ Logout
            </button>

          </div>

        </header>

        <div className="dashboard-content">

          {message && (
            <div className="dashboard-notice">
              {message}
              <button onClick={() => setMessage('')}>×</button>
            </div>
          )}

          {/* DASHBOARD PAGE */}
          {page === 'dashboard' && (
            <>
              <section className="dashboard-hero">

                <div className="hero-content">
                  <div className="hero-eyebrow">YOUR SHARED SPACE</div>

                  <h1>
                    Hey, {user?.name?.split(' ')[0] || 'there'}.<br />
                    <span>Good to see you!</span>
                  </h1>

                  <p>
                    Make room for memories, not money calculations.
                    Let’s keep sharing simple.
                  </p>

                  <button
                    className="hero-button"
                    onClick={() => setPage('groups')}
                  >
                    Explore your groups →
                  </button>
                </div>

                <div className="hero-art">
                  <div className="hero-coin">₹</div>
                  <div className="hero-card-mini mini-one">✳ Shared</div>
                  <div className="hero-card-mini mini-two">✓ All even</div>
                </div>

              </section>

              <section className="overview-grid">

                <div className="overview-card">
                  <div className="overview-icon icon-green">♧</div>
                  <span className="overview-label">YOUR GROUPS</span>
                  <strong className="overview-number">{groups.length}</strong>
                  <small>Groups you’ve joined</small>
                </div>

                <div className="overview-card">
                  <div className="overview-icon icon-yellow">₹</div>
                  <span className="overview-label">ACTIVE GROUP</span>
                  <strong className="overview-number">
                    {selected ? '1' : '—'}
                  </strong>
                  <small>
                    {selected?.name || 'Open a group to view activity'}
                  </small>
                </div>

                <div className="overview-card">
                  <div className="overview-icon icon-blue">✓</div>
                  <span className="overview-label">EXPENSE TRACKING</span>
                  <strong className="overview-number">Ready</strong>
                  <small>Add expenses inside a group</small>
                </div>

              </section>

              <section className="content-card">

                <div className="card-heading">
                  <div>
                    <span className="section-kicker">STAY CONNECTED</span>
                    <h2>Your groups</h2>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setPage('groups')}
                  >
                    View all →
                  </button>
                </div>

                {groups.length ? (
                  groups.slice(0, 4).map(g => (
                    <button
                      className="preview-group"
                      key={g.id}
                      onClick={() => openGroup(g)}
                    >
                      <span className="group-symbol">♧</span>

                      <span className="preview-group-info">
                        <strong>{g.name}</strong>
                        <small>Group #{g.id}</small>
                      </span>

                      <span className="active-tag">Open →</span>
                    </button>
                  ))
                ) : (
                  <div className="empty-state">
                    No groups yet. Create your first group.
                  </div>
                )}

              </section>
            </>
          )}

          {/* GROUPS PAGE */}
          {page === 'groups' && (
            <>
              <section className="page-intro">
                <span className="section-kicker">YOUR PEOPLE, YOUR PLANS</span>
                <h1>My Groups<span>.</span></h1>
                <p>
                  Bring your people together. Every shared plan starts here.
                </p>
              </section>

              <section className="create-group-panel">

                <div className="create-panel-icon">+</div>

                <div className="create-panel-copy">
                  <h2>Create a new group</h2>
                  <p>Trips, roommates, dinners or anything you share.</p>
                </div>

                <form className="create-group-form" onSubmit={createGroup}>
                  <input
                    placeholder="Give your group a name…"
                    value={groupName}
                    onChange={e => setGroupName(e.target.value)}
                    required
                  />

                  <button>Create group →</button>
                </form>

              </section>

              <div className="group-cards-grid">

                {groups.map((g, i) => (
                  <button
                    className="group-tile"
                    key={g.id}
                    onClick={() => openGroup(g)}
                  >
                    <div className={`tile-icon tile-color-${i % 4}`}>
                      {['♧', '✳', '◇', '⌂'][i % 4]}
                    </div>

                    <span className="tile-status">ACTIVE</span>

                    <h3>{g.name}</h3>
                    <p>Your shared space is ready.</p>

                    <div className="tile-footer">
                      <span>Group #{g.id}</span>
                      <span>Open group →</span>
                    </div>
                  </button>
                ))}

              </div>
            </>
          )}

          {/* GROUP DETAILS PAGE */}
          {page === 'details' && selected && (
            <>
              <section className="page-intro">

                <button
                  className="text-button"
                  onClick={() => setPage('groups')}
                >
                  ← Back to groups
                </button>

                <span className="section-kicker">YOUR SHARED SPACE</span>

                <h1>{selected.name}<span>.</span></h1>

                <p>
                  {members.length} members · shared expenses and balances
                </p>

              </section>

              <section className="content-card">

                <h2>Group members</h2>

                {members.map(m => (
                  <div className="member-row" key={m.id}>

                    <div className="avatar">
                      {m.name?.[0]?.toUpperCase()}
                    </div>

                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.email}</small>
                    </div>

                    <span>
                      {Number(m.id) === Number(user?.id) ? 'You' : ''}
                    </span>

                  </div>
                ))}

                <form className="inline-form" onSubmit={addMember}>
                  <input
                    type="email"
                    placeholder="Add member by registered email"
                    value={memberEmail}
                    onChange={e => setMemberEmail(e.target.value)}
                    required
                  />

                  <button className="primary-button">
                    + Add member
                  </button>
                </form>

              </section>

              <div className="finance-shortcuts">
                <button onClick={() => setPage('expenses')}>
                  ＋ Add / view expenses
                </button>

                <button onClick={() => setPage('balances')}>
                  ₹ View balances
                </button>

                <button onClick={() => setPage('settlements')}>
                  ⇄ Record settlement
                </button>
              </div>
            </>
          )}

          {/* EXPENSES PAGE */}
          {page === 'expenses' && selected && (
            <>
              <section className="page-intro">
                <span className="section-kicker">TRACK SHARED SPENDING</span>
                <h1>Expenses<span>.</span></h1>
                <p>
                  {selected.name} · Split equally among selected members.
                </p>
              </section>

              <section className="content-card">

                <h2>Add an expense</h2>

                <form className="finance-form" onSubmit={addExpense}>

                  <input
                    placeholder="What was it for?"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                  />

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Amount (₹)"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    required
                  />

                  <p className="full-row">
                    Select people to share with (you are included automatically):
                  </p>

                  <div className="member-checks">
                    {members
                      .filter(m => Number(m.id) !== Number(user?.id))
                      .map(m => (
                        <label key={m.id}>
                          <input
                            type="checkbox"
                            checked={splitWith.includes(m.id)}
                            onChange={e =>
                              setSplitWith(old =>
                                e.target.checked
                                  ? [...old, m.id]
                                  : old.filter(x => x !== m.id)
                              )
                            }
                          />
                          {m.name}
                        </label>
                      ))}
                  </div>

                  <button className="primary-button full-row">
                    Add expense
                  </button>

                </form>

              </section>

              <section className="content-card">

                <h2>Recent expenses</h2>

                {expenses.length ? (
                  expenses.map(x => (
                    <div className="expense-row" key={x.id}>

                      <div>
                        <strong>{x.title}</strong>
                        <small>
                          Paid by {x.paid_by_name} · {x.splits?.length || 0} people
                        </small>
                      </div>

                      <strong>{money(x.amount)}</strong>

                      {Number(x.paid_by) === Number(user?.id) && (
                        <button
                          className="danger-button"
                          onClick={() => removeExpense(x.id)}
                        >
                          Delete
                        </button>
                      )}

                    </div>
                  ))
                ) : (
                  <p className="empty-state">No expenses added yet.</p>
                )}

              </section>
            </>
          )}

          {/* BALANCES PAGE */}
          {page === 'balances' && selected && (
            <>
              <section className="page-intro">
                <span className="section-kicker">FAIR AND TRANSPARENT</span>
                <h1>Balances<span>.</span></h1>
                <p>Paid amount minus each member’s share.</p>
              </section>

              <section className="content-card">

                <h2>Group balances</h2>

                {balances.map(b => (
                  <div className="expense-row" key={b.id}>

                    <div>
                      <strong>
                        {b.name} {Number(b.id) === Number(user?.id) ? '(You)' : ''}
                      </strong>

                      <small>
                        Paid {money(b.paid)} · Share {money(b.share)}
                      </small>
                    </div>

                    <strong className={b.net >= 0 ? 'positive' : 'negative'}>
                      {b.net >= 0 ? '+' : ''}{money(b.net)}
                    </strong>

                  </div>
                ))}

              </section>
            </>
          )}

          {/* SETTLEMENTS PAGE */}
          {page === 'settlements' && selected && (
            <>
              <section className="page-intro">
                <span className="section-kicker">CLOSE THE LOOP</span>
                <h1>Settlements<span>.</span></h1>
                <p>Record payments made between group members.</p>
              </section>

              <section className="content-card">

                <h2>Record a payment you made</h2>

                <form className="inline-form" onSubmit={addSettlement}>

                  <select
                    value={paidTo}
                    onChange={e => setPaidTo(e.target.value)}
                    required
                  >
                    <option value="">Select recipient</option>

                    {members
                      .filter(m => Number(m.id) !== Number(user?.id))
                      .map(m => (
                        <option value={m.id} key={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Amount (₹)"
                    value={settleAmount}
                    onChange={e => setSettleAmount(e.target.value)}
                    required
                  />

                  <button className="primary-button">
                    Record payment
                  </button>

                </form>

              </section>

              <section className="content-card">

                <h2>Payment history</h2>

                {settlements.length ? (
                  settlements.map(s => (
                    <div className="expense-row" key={s.id}>

                      <div>
                        <strong>
                          {s.payer_name} paid {s.receiver_name}
                        </strong>

                        <small>{s.settled_at}</small>
                      </div>

                      <strong>{money(s.amount)}</strong>

                    </div>
                  ))
                ) : (
                  <p className="empty-state">
                    No settlements recorded yet.
                  </p>
                )}

              </section>
            </>
          )}

        </div>

        <footer className="dashboard-footer">
          <span>© 2026 SplitEase</span>
          <span>
            Simple sharing. Happier living. <b>✳</b>
          </span>
        </footer>

      </main>

    </div>
  );
}
