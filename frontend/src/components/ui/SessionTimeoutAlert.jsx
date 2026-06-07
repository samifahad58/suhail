import React, { useState, useEffect } from 'react';
import { AlertCircle, Clock, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/useUI';
import { sessionManager } from '../../utils/security';

/**
 * Session Timeout Alert Component
 * ==========================================
 */

export default function SessionTimeoutAlert() {
  const { logout } = useAuth();
  const { t } = useUI();
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [warningMessage, setWarningMessage] = useState('');

  useEffect(() => {
    // Listen for session timeout events
    const handleSessionEvent = (event) => {
      try {
        if (event === 'warning') {
          setShowWarning(true);
          setWarningMessage(t('sessionTimeout.warningMsg'));
          setTimeRemaining(5 * 60); // 5 minutes in seconds
        } else if (event === 'warning-expired') {
          setShowWarning(false);
          setWarningMessage(t('sessionTimeout.expiredMsg'));
        } else if (event === 'timeout') {
          setShowWarning(false);
          // logout() will be called by AuthContext
        }
      } catch (error) {
        console.error('Error handling session event:', error);
      }
    };

    // Add listener to session manager with defensive checks
    try {
      if (sessionManager && typeof sessionManager === 'object') {
        // Check if sessionManager has the expected methods
        if (typeof sessionManager.addListener === 'function') {
          sessionManager.addListener('session', handleSessionEvent);
        } else if (typeof sessionManager.addEventListener === 'function') {
          sessionManager.addEventListener('session', handleSessionEvent);
        }
      }
    } catch (error) {
      console.error('Error adding session listener:', error);
    }

    return () => {
      // Cleanup listener with comprehensive defensive checks
      try {
        if (sessionManager && typeof sessionManager === 'object') {
          // Try removeEventListener first (preferred)
          if (typeof sessionManager.removeEventListener === 'function') {
            sessionManager.removeEventListener('session', handleSessionEvent);
          }
          // Fallback to removeListener if it exists
          else if (typeof sessionManager.removeListener === 'function') {
            sessionManager.removeListener('session', handleSessionEvent);
          }
        }
      } catch (error) {
        console.error('Error removing session listener:', error);
        // Don't throw - prevent the "نظام يعيد التحميل" screen
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!showWarning || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showWarning, timeRemaining]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleExtendSession = () => {
    try {
      // Update last activity to extend session with defensive checks
      if (sessionManager && typeof sessionManager === 'object') {
        if (typeof sessionManager.updateLastActivity === 'function') {
          sessionManager.updateLastActivity();
        } else if (typeof sessionManager.updateActivity === 'function') {
          sessionManager.updateActivity();
        }
      }
      setShowWarning(false);
      setTimeRemaining(0);
    } catch (error) {
      console.error('Error extending session:', error);
      // Still hide the warning even if extension fails
      setShowWarning(false);
      setTimeRemaining(0);
    }
  };

  const handleLogoutNow = () => {
    logout();
  };

  if (!showWarning) return null;

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm">
      <div className="bg-white border border-amber-200 rounded-lg shadow-lg p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            {timeRemaining > 0 ? (
              <Clock className="h-5 w-5 text-amber-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-slate-900">
              {timeRemaining > 0
                ? t('sessionTimeout.warningTitle')
                : t('sessionTimeout.expiredTitle')}
            </h3>
            <p className="text-sm text-slate-600 mt-1">{warningMessage}</p>
            {timeRemaining > 0 && (
              <div className="mt-2">
                <div className="text-xs text-slate-500">
                  {t('sessionTimeout.timeRemaining')} {formatTime(timeRemaining)}
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 mt-1">
                  <div
                    className="bg-amber-600 h-2 rounded-full transition-all duration-1000"
                    style={{ width: `${(timeRemaining / 300) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          {timeRemaining > 0 ? (
            <>
              <button
                onClick={handleExtendSession}
                className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 transition-colors"
              >
                {t('sessionTimeout.extendButton')}
              </button>
              <button
                onClick={handleLogoutNow}
                className="flex-1 bg-slate-600 text-white px-3 py-2 rounded text-sm hover:bg-slate-700 transition-colors"
              >
                {t('sessionTimeout.logoutButton')}
              </button>
            </>
          ) : (
            <button
              onClick={handleLogoutNow}
              className="flex items-center gap-2 w-full bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              {t('sessionTimeout.loginAgainButton')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
