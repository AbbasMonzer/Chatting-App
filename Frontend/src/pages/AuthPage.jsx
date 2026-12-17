import { useState } from 'react'
import RegisterForm from '../components/RegisterForm'
import LoginForm from '../components/LoginForm'
import './AuthPage.css'

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('register') // which form is shown
  const isRegister = mode === 'register'

  return (
    <div className="authPage">
      <div className="card">
        <div className="first-part">
          {/* Decoration only: three shapes behind the content */}
          <span className="shape shape-big" aria-hidden="true"></span>
          <span className="shape shape-ring" aria-hidden="true"></span>
          <span className="shape shape-dot" aria-hidden="true"></span>

          <div className="auth-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10" /><path d="M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2" /></svg>
            <span>Chat App</span>
          </div>

          <div className="welcome">
            <h1>{isRegister ? 'Welcome!' : 'Welcome back'}</h1>
            <p>
              {isRegister
                ? 'Create an account and start talking with your friends in real time.'
                : 'Log in to pick up your conversations where you left them.'}
            </p>
          </div>
        </div>

        <div className="second-part">
          <h2 className="form-title">{isRegister ? 'Create your account' : 'Log in'}</h2>

          {/* The sliding switch: the pill moves under the active button */}
          <div className={`switch ${isRegister ? '' : 'switch-right'}`}>
            <span className="switch-pill" aria-hidden="true"></span>
            <button type="button" aria-pressed={isRegister} onClick={() => setMode('register')}>
              Sign up
            </button>
            <button type="button" aria-pressed={!isRegister} onClick={() => setMode('login')}>
              Log in
            </button>
          </div>

          {isRegister ? <RegisterForm onAuth={onAuth} /> : <LoginForm onAuth={onAuth} />}
        </div>
      </div>
    </div>
  )
}

export default AuthPage
