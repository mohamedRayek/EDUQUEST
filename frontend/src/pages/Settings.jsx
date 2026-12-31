import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { initials } from '../lib/format.js';

/**
 * Settings, from the Figma frames 17-student-settings and 26_Instructor_Settings.
 * Student: Account settings, orange Save Changes, New Password field.
 * Instructor: Account Settings with Phone Number + Biography, purple Save, Social Profile,
 * Notifications and Change password.
 */
export default function Settings() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const teacher = pathname.startsWith('/teacher');
  const [title, setTitle] = useState('');
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="set">
      <h2 className="set-title">{teacher ? 'Account Settings' : 'Account settings'}</h2>

      <div className="set-top">
        <div className="set-form">
          <label className="set-label">Full name</label>
          <div className="set-two">
            <input className="set-input" placeholder="First name" defaultValue={(user?.name || '').split(' ')[0]} />
            <input className="set-input" placeholder="Last name" defaultValue={(user?.name || '').split(' ').slice(1).join(' ')} />
          </div>

          <label className="set-label">Username</label>
          <input className="set-input" placeholder="Enter your username" defaultValue={user?.name || ''} />

          {teacher && (
            <>
              <label className="set-label">Phone Number</label>
              <div className="set-phone">
                <span className="set-cc">+20</span>
                <input className="set-input" placeholder="Your phone number..." />
              </div>
            </>
          )}

          {!teacher && (
            <>
              <label className="set-label">Email</label>
              <input className="set-input" placeholder="Email address" defaultValue={user?.email || ''} />
            </>
          )}

          <label className="set-label">Title</label>
          <div className="set-counter">
            <input
              className="set-input"
              placeholder="Your title, profession or small biography"
              maxLength={50}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <span>{title.length}/50</span>
          </div>

          {teacher && (
            <>
              <label className="set-label">Biography</label>
              <textarea className="set-area" placeholder="Your title, profession or small biography" />
            </>
          )}

          {!teacher && (
            <>
              <label className="set-label">New Password</label>
              <div className="set-pw">
                <input className="set-input" placeholder="Password" type={showPw ? 'text' : 'password'} />
                <button type="button" className="set-eye" onClick={() => setShowPw((v) => !v)} aria-label="Show password">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8C94A3" strokeWidth="1.6">
                    <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.6" />
                  </svg>
                </button>
              </div>
            </>
          )}

          <button type="button" className={`set-save ${teacher ? 'purple' : ''}`}>Save Changes</button>
        </div>

        <div className="set-photo">
          <div className="set-avatar">
            <span>{initials(user?.name || user?.email)}</span>
            <button type="button" className="set-upload">
              <img src="/icons/set-upload.svg" alt="" width="14" /> Upload Photo
            </button>
          </div>
          <p className="set-caption">Image size should be under 1MB and image {teacher ? 'ration' : 'ration'} needs to be 1:1</p>
        </div>
      </div>

      {teacher && (
        <>
          <h3 className="set-sub">Social Profile</h3>
          <label className="set-label">Personal Website</label>
          <input className="set-input" placeholder="Personal website or portfolio url..." />

          <div className="set-social">
            {[
              ['set-fb', 'Facebook', 'Username'],
              ['set-ig', 'Instagram', 'Username'],
              ['set-in', 'Linkedin', 'Username'],
              ['set-tw', 'Twitter', 'Username'],
              ['set-wa', 'Whatsapp', 'Phone number'],
              ['set-yt', 'Youtube', 'Username']
            ].map(([icon, label, hint]) => (
              <div key={label}>
                <label className="set-label">{label}</label>
                <div className="set-social-field">
                  <img src={`/icons/${icon}.svg`} alt="" width="14" />
                  <input placeholder={hint} />
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="set-save purple">Save Changes</button>

          <div className="set-cols">
            <div>
              <h3 className="set-sub">Notifications</h3>
              <label className="set-check"><input type="checkbox" /> I want to know who buy my course.</label>
            </div>
            <div>
              <h3 className="set-sub">Change password</h3>
              <label className="set-label">Current Password</label>
              <input className="set-input" placeholder="Password" type="password" />
            </div>
          </div>
        </>
      )}

      {!teacher && (
        <div className="set-out">
          <p className="bold">Sign out</p>
          <button type="button" className="set-save" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  );
}
