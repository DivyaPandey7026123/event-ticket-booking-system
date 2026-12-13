
'use client';

import { useEffect, useState } from 'react';
import { apiRequest, clearToken, getToken, saveToken } from '@/lib/api';

type EventItem = {
  _id: string;
  title: string;
  description: string;
  location: string;
  date: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
};

type Booking = {
  _id: string;
  seats: number;
  status: string;
  eventId: EventItem;
};

export default function Home() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [seats, setSeats] = useState(1);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [view, setView] = useState<'events' | 'bookings'>('events');
  const [submitting, setSubmitting] = useState(false);

  async function loadEvents() {
    try {
      const data = await apiRequest('/events');
      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load events');
    } finally {
      setLoading(false);
    }
  }

  async function loadBookings() {
    try {
      const data = await apiRequest('/bookings/my-bookings');
      setBookings(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load bookings');
    }
  }

  useEffect(() => {
    setLoggedIn(Boolean(getToken()));
    loadEvents();
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const path = authMode === 'login'
        ? '/api/auth/login'
        : '/api/auth/register';

      const body = authMode === 'login'
        ? { email, password }
        : { name, email, password };

      const data = await apiRequest(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (data.accessToken) {
        saveToken(data.accessToken);
        setLoggedIn(true);
        setAuthOpen(false);
        setMessage('Welcome! You are now signed in.');
      } else {
        setMessage('Account created. Please sign in.');
        setAuthMode('login');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBooking() {
    if (!getToken()) {
      setAuthOpen(true);
      setSelectedEvent(null);
      setMessage('Please sign in before booking.');
      return;
    }

    if (!selectedEvent) return;

    setSubmitting(true);
    setMessage('');

    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEvent._id,
          seats,
        }),
      });

      setMessage('Your tickets have been booked successfully!');
      setSelectedEvent(null);
      await loadEvents();
      await loadBookings();
      setView('bookings');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelBooking(id: string) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      await apiRequest(`/bookings/${id}/cancel`, { method: 'PATCH' });
      setMessage('Booking cancelled successfully.');
      await loadBookings();
      await loadEvents();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Cancellation failed');
    }
  }

  function logout() {
    clearToken();
    setLoggedIn(false);
    setBookings([]);
    setView('events');
    setMessage('You have been signed out.');
  }

  const filteredEvents = events.filter((event) =>
    `${event.title} ${event.location} ${event.description}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const formatTime = (date: string) =>
    new Date(date).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });

  return (
    <main>
      <header className="navbar">
        <a className="brand" href="#">
          <span className="brand-icon">E</span>
          evently<span className="brand-dot">.</span>
        </a>

        <nav>
          <button onClick={() => setView('events')}>Discover events</button>
          {loggedIn && (
            <button onClick={() => {
              setView('bookings');
              loadBookings();
            }}>My bookings</button>
          )}
        </nav>

        <div className="nav-actions">
          {loggedIn ? (
            <button className="button button-outline" onClick={logout}>
              Sign out
            </button>
          ) : (
            <>
              <button className="login-button" onClick={() => {
                setAuthMode('login');
                setAuthOpen(true);
              }}>Log in</button>
              <button className="button button-primary" onClick={() => {
                setAuthMode('register');
                setAuthOpen(true);
              }}>Get started</button>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow"><span /> YOUR NEXT EXPERIENCE STARTS HERE</div>
          <h1>Make plans.<br /><span>Make memories.</span></h1>
          <p>Discover incredible experiences, find your people, and book tickets to the moments that matter.</p>
          <button className="button button-light" onClick={() =>
            document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })
          }>
            Explore events <span>↗</span>
          </button>
        </div>
        <div className="hero-art">
          <div className="art-circle circle-one" />
          <div className="art-circle circle-two" />
          <div className="art-card">
            <span className="art-label">THE GOOD TIMES CLUB</span>
            <div className="art-spark">✳</div>
            <h2>Life is<br />better<br /><i>together.</i></h2>
            <div className="art-bottom">LIVE · CONNECT · CELEBRATE</div>
          </div>
          <div className="floating-note">✦ Find your next favourite thing</div>
        </div>
      </section>

      <section className="stats">
        <div><strong>{events.length}+</strong><span>Experiences to explore</span></div>
        <div><strong>100%</strong><span>Good times guaranteed</span></div>
        <div><strong>One place</strong><span>For unforgettable moments</span></div>
      </section>

      <section className="events-section" id="events">
        <div className="section-heading">
          <div>
            <div className="eyebrow dark-eyebrow">FIND YOUR NEXT EXPERIENCE</div>
            <h2>{view === 'events' ? 'Explore events' : 'Your bookings'}</h2>
            <p>{view === 'events'
              ? 'From big nights out to new things to try.'
              : 'All your upcoming experiences, in one place.'}</p>
          </div>

          {view === 'events' && (
            <div className="search-box">
              <span>⌕</span>
              <input
                placeholder="Search events or locations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
        </div>

        {message && (
          <div className="notice">
            <span>{message}</span>
            <button onClick={() => setMessage('')}>×</button>
          </div>
        )}

        {view === 'events' ? (
          loading ? (
            <div className="empty-state">Finding great events for you...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✳</div>
              <h3>No events found</h3>
              <p>Try another search, or check back soon for new experiences.</p>
            </div>
          ) : (
            <div className="event-grid">
              {filteredEvents.map((event, index) => (
                <article className="event-card" key={event._id}>
                  <div className={`event-art event-art-${index % 4}`}>
                    <span className="event-art-symbol">
                      {['✳', '♫', '✦', '◈'][index % 4]}
                    </span>
                    <span className="event-date-chip">{formatDate(event.date)}</span>
                    <span className="event-number">EVENT NO. {String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <div className="event-info">
                    <div className="event-location">⌖ {event.location}</div>
                    <h3>{event.title}</h3>
                    <p>{event.description}</p>
                    <div className="event-meta">
                      <span>◷ {formatTime(event.date)}</span>
                      <span>{event.availableSeats} seats left</span>
                    </div>
                    <div className="event-footer">
                      <div className="price">
                        <strong>₹{event.price}</strong><span> / ticket</span>
                      </div>
                      <button
                        className="button button-primary book-button"
                        disabled={event.availableSeats < 1}
                        onClick={() => {
                          setSelectedEvent(event);
                          setSeats(1);
                        }}
                      >
                        {event.availableSeats < 1 ? 'Sold out' : 'Book now ↗'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="booking-list">
            {bookings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">♡</div>
                <h3>No bookings yet</h3>
                <p>Your next great experience is waiting.</p>
                <button className="button button-primary" onClick={() => setView('events')}>Explore events</button>
              </div>
            ) : bookings.map((booking) => (
              <article className="booking-card" key={booking._id}>
                <div className="booking-icon">✳</div>
                <div className="booking-details">
                  <h3>{booking.eventId?.title || 'Event'}</h3>
                  <p>{booking.eventId?.location} · {booking.eventId?.date ? formatDate(booking.eventId.date) : ''}</p>
                  <span>{booking.seats} ticket(s) · {booking.status}</span>
                </div>
                {booking.status === 'CONFIRMED' && (
                  <button className="button button-outline cancel-button" onClick={() => cancelBooking(booking._id)}>
                    Cancel booking
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>
        <a className="brand footer-brand" href="#"><span className="brand-icon">E</span> evently<span className="brand-dot">.</span></a>
        <span>Find your people. Find your moment.</span>
        <span>© 2026 Evently</span>
      </footer>

      {selectedEvent && (
        <div className="modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedEvent(null)}>×</button>
            <div className="eyebrow dark-eyebrow">RESERVE YOUR SPOT</div>
            <h2>{selectedEvent.title}</h2>
            <p>{selectedEvent.location} · {formatDate(selectedEvent.date)} at {formatTime(selectedEvent.date)}</p>
            <div className="booking-summary">
              <span>Ticket price</span><strong>₹{selectedEvent.price}</strong>
            </div>
            <label className="field-label" htmlFor="seats">Number of tickets</label>
            <input
              id="seats"
              className="form-input"
              type="number"
              min="1"
              max={selectedEvent.availableSeats}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, Math.min(selectedEvent.availableSeats, Number(e.target.value))))}
            />
            <div className="booking-total">
              <span>Total amount</span><strong>₹{selectedEvent.price * seats}</strong>
            </div>
            <button className="button button-primary modal-submit" disabled={submitting || seats < 1} onClick={handleBooking}>
              {submitting ? 'Please wait...' : 'Confirm booking ↗'}
            </button>
          </div>
        </div>
      )}

      {authOpen && (
        <div className="modal-backdrop" onClick={() => setAuthOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setAuthOpen(false)}>×</button>
            <div className="eyebrow dark-eyebrow">WELCOME TO EVENTLY</div>
            <h2>{authMode === 'login' ? 'Good to see you.' : 'Join the good times.'}</h2>
            <p>{authMode === 'login' ? 'Sign in to manage your tickets and bookings.' : 'Create an account to start discovering events.'}</p>
            <form onSubmit={handleAuth}>
              {authMode === 'register' && (
                <>
                  <label className="field-label" htmlFor="name">Full name</label>
                  <input id="name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </>
              )}
              <label className="field-label" htmlFor="email">Email address</label>
              <input id="email" className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <label className="field-label" htmlFor="password">Password</label>
              <input id="password" className="form-input" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button className="button button-primary modal-submit" disabled={submitting}>
                {submitting ? 'Please wait...' : authMode === 'login' ? 'Sign in ↗' : 'Create account ↗'}
              </button>
            </form>
            <div className="auth-switch">
              {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
                {authMode === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
