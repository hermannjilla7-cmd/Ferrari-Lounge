import React, { useState, useEffect } from 'react';
import type { EstablishmentConfig } from '../../types';
import { MenuIcon, CloseIcon, ArrowRightIcon, PhoneIcon } from '../common/Icons';
import { isFirebaseConfigured, loadFirebaseServices } from '../../services/firebaseClient';
import { signOutCustomer } from '../../services/firebaseCustomerService';
import './Navbar.css';

interface NavbarProps {
  establishment: EstablishmentConfig;
  activePage: string;
  showAdminLink: boolean;
  onNavigate: (page: string) => void;
  onOpenCustomerAccount: () => void;
}

const pagePaths: Record<string, string> = {
  hero: '/', about: '/a-propos', services: '/services', commander: '/commande',
  reserver: '/reservation', evenements: '/evenements', galerie: '/galerie', avis: '/avis', contact: '/contact',
};

export const Navbar: React.FC<NavbarProps> = ({ establishment, activePage, showAdminLink, onNavigate, onOpenCustomerAccount }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false);
  const [accountActionError, setAccountActionError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadFirebaseServices().then(async (services) => {
      if (!services || !active) return;
      const { onAuthStateChanged } = await import('firebase/auth');
      if (!active) return;
      unsubscribe = onAuthStateChanged(services.auth, (user) => setIsUserAuthenticated(Boolean(user)));
    }).catch((error: unknown) => {
      console.error('Firebase authentication state could not be loaded:', error);
    });
    return () => { active = false; unsubscribe?.(); };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Accueil', id: 'hero' },
    { label: 'À propos', id: 'about' },
    { label: 'Découvrir nos services', id: 'services' },
    { label: 'Réserver une place', id: 'reserver' },
    { label: 'Avis', id: 'avis' },
    { label: 'Infos / Contact', id: 'contact' },
  ];

  const handleLinkClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const handleCustomerAccountClick = () => {
    setMobileMenuOpen(false);
    if (!isUserAuthenticated) {
      onOpenCustomerAccount();
      return;
    }
    setAccountActionError('');
    void signOutCustomer().catch((error: unknown) => {
      setAccountActionError(error instanceof Error ? error.message : 'La déconnexion a échoué.');
    });
  };

  return (
    <header className={`site-header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="container header-container">
        {/* Lien vers l'accueil */}
        <a
          href="/"
          className="brand-link"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('hero');
          }}
          aria-label={`${establishment.name} - Accueil`}
        >
          <img
            src="/logo-ferrari-shield.jpeg"
            onError={(e) => {
              // Secours vers ferrari-logo.png
              (e.target as HTMLImageElement).src = '/ferrari-logo.png';
            }}
            alt={establishment.name}
            className="brand-logo-img"
          />
          <div className="brand-titles">
            <span className="brand-name font-brand">{establishment.name}</span>
            <span className="brand-signature">{establishment.signature}</span>
          </div>
        </a>

        {showAdminLink && (
          <a
            href="/admin"
            className="header-admin-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            Admin
          </a>
        )}

        {/* Desktop Navigation */}
        <nav className="desktop-nav" aria-label="Navigation principale">
          <ul className="nav-list">
            {navLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={pagePaths[link.id]}
                  className={`nav-link ${activePage === link.id ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(link.id);
                  }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Header Right Actions */}
        <div className="header-actions">
          <button type="button" className="header-order-button" onClick={() => handleLinkClick('commander')}>
            Commander
          </button>
          <button type="button" className="customer-account-nav-button" onClick={handleCustomerAccountClick}>
            {isUserAuthenticated ? 'Déconnexion' : 'Connexion'}
          </button>
          {/* Mobile Menu Trigger */}
          <button
            type="button"
            className="mobile-toggle-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {mobileMenuOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <div
        className={`mobile-drawer-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden={!mobileMenuOpen}
      >
        <div
          className="mobile-drawer-panel"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="drawer-header">
            <div className="drawer-brand">
              <img
                src="/logo-ferrari-shield.jpeg"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/ferrari-logo.png';
                }}
                alt={establishment.name}
                className="drawer-logo-img"
              />
              <div>
                <span className="font-brand drawer-title">{establishment.name}</span>
                <span className="drawer-signature">{establishment.signature}</span>
              </div>
            </div>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fermer le menu"
            >
              <CloseIcon size={22} />
            </button>
          </div>

          <div className="drawer-slogan-box">
            <span className="drawer-slogan font-brand">{establishment.slogan}</span>
            <span className="drawer-activity">{establishment.activity}</span>
          </div>

          <nav className="mobile-nav" aria-label="Menu mobile">
            <ul className="mobile-nav-list">
              {showAdminLink && (
                <li>
                  <a href="/admin" className="mobile-nav-link mobile-admin-link" onClick={() => setMobileMenuOpen(false)}>
                    <span>Admin</span>
                    <ArrowRightIcon size={16} className="link-arrow" />
                  </a>
                </li>
              )}
              {navLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={pagePaths[link.id]}
                    className={`mobile-nav-link ${activePage === link.id ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(link.id);
                    }}
                  >
                    <span>{link.label}</span>
                    <ArrowRightIcon size={16} className="link-arrow" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="drawer-footer">
            <button type="button" className="btn btn-red drawer-cta" onClick={() => handleLinkClick('commander')}>
              Commander
              <ArrowRightIcon size={16} />
            </button>
            <button type="button" className="customer-account-nav-button drawer-account-button" onClick={handleCustomerAccountClick}>
              {isUserAuthenticated ? 'Déconnexion' : 'Connexion'}
            </button>
            {accountActionError && <p className="nav-account-error" role="alert">{accountActionError}</p>}
            <button
              type="button"
              className="btn btn-red drawer-cta"
              onClick={() => handleLinkClick('reserver')}
            >
              <span>Réserver une place</span>
              <ArrowRightIcon size={16} />
            </button>

            <a
              href={`tel:${establishment.phone.replace(/\s+/g, '')}`}
              className="drawer-phone-btn"
            >
              <PhoneIcon size={16} />
              <span>{establishment.phone}</span>
            </a>

          </div>
        </div>
      </div>
    </header>
  );
};
