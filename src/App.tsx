import { useState, useEffect } from 'react';
import type {
  AdminUser,
  ContactMessage,
  EstablishmentConfig,
  Reservation,
  ServiceItem,
  TableTheme,
  MenuItem,
  EventItem,
  GalleryItem,
  CustomerReview,
  Vehicle,
  ApartmentListing,
  ApartmentRequest,
} from './types';
import { storageService } from './services/storageService';
import { isFirebaseConfigured, loadFirebaseServices } from './services/firebaseClient';
import { getCurrentFirebaseAdmin, signOutFirebaseAdmin } from './services/firebaseAdminService';
import { subscribeFirebaseDataToLocalCache } from './services/firebaseDataService';

import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { WhatsappIcon } from './components/common/Icons';
import { Hero } from './components/sections/Hero';
import { About } from './components/sections/About';
import { ReservationSection } from './components/sections/Reservation';
import { Evenements } from './components/sections/Evenements';
import { Galerie } from './components/sections/Galerie';
import { Avis } from './components/sections/Avis';
import { AutomotiveServices } from './components/sections/AutomotiveServices';
import { Contact } from './components/sections/Contact';
import { Livraison } from './components/sections/Livraison';
import { ServiceHub, type AutomotiveTab, type LoungeService } from './components/sections/ServiceHub';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminLayout } from './components/admin/AdminLayout';
import { CustomerAccount } from './components/customer/CustomerAccount';
import './App.css';

type AppView = 'public' | 'admin-login' | 'admin' | 'customer';
type PublicPage = 'hero' | 'about' | 'services' | 'commander' | 'reserver' | 'evenements' | 'galerie' | 'avis' | 'contact';
const publicPagePaths: Record<PublicPage, string> = {
  hero: '/',
  about: '/a-propos',
  services: '/services',
  commander: '/commande',
  reserver: '/reservation',
  evenements: '/evenements',
  galerie: '/galerie',
  avis: '/avis',
  contact: '/contact',
};
const getPublicPageFromPath = (): PublicPage => {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return (Object.entries(publicPagePaths).find(([page, route]) => {
    if (page === 'hero') return path === '/';
    return path === route || path.endsWith(route);
  })?.[0] as PublicPage | undefined) || 'hero';
};
const isAdminRoute = () => {
  const pathSegments = window.location.pathname.toLowerCase().split('/').filter(Boolean);
  const query = new URLSearchParams(window.location.search);
  return pathSegments.includes('admin') || pathSegments.includes('admin-login') || query.has('admin') || window.location.hash.startsWith('#admin');
};
const isCustomerRoute = () => window.location.pathname.toLowerCase().split('/').filter(Boolean).includes('compte')
  || window.location.pathname.toLowerCase().split('/').filter(Boolean).includes('account');

const getInitialAdminUser = (): AdminUser | null => {
  if (isFirebaseConfigured) return null;
  const session = storageService.getAdminSession();
  return session ? { name: session.displayName, username: session.username, role: 'Superadmin' } : null;
};

function App() {
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(getInitialAdminUser);
  const [view, setView] = useState<AppView>(() => {
    if (isCustomerRoute()) return 'customer';
    if (!isAdminRoute()) return 'public';
    return !isFirebaseConfigured && storageService.getAdminSession() ? 'admin' : 'admin-login';
  });
  const [publicPage, setPublicPage] = useState<PublicPage>(getPublicPageFromPath);
  const [establishment, setEstablishment] = useState<EstablishmentConfig>(storageService.getEstablishment());
  const [reservations, setReservations] = useState<Reservation[]>(storageService.getReservations());
  const [themes, setThemes] = useState<TableTheme[]>(storageService.getTableThemes());
  const [menuItems, setMenuItems] = useState<MenuItem[]>(storageService.getMenuItems());
  const [services, setServices] = useState<ServiceItem[]>(storageService.getServices());
  const [events, setEvents] = useState<EventItem[]>(storageService.getEvents());
  const [gallery, setGallery] = useState<GalleryItem[]>(storageService.getGallery());
  const [reviews, setReviews] = useState<CustomerReview[]>(storageService.getReviews());
  const [messages, setMessages] = useState<ContactMessage[]>(storageService.getMessages());
  const [vehicles, setVehicles] = useState<Vehicle[]>(storageService.getVehicles());
  const [apartments, setApartments] = useState<ApartmentListing[]>(storageService.getApartments());
  const [apartmentRequests, setApartmentRequests] = useState<ApartmentRequest[]>(storageService.getApartmentRequests());
  const [activeAutomotiveTab, setActiveAutomotiveTab] = useState<AutomotiveTab>('location');
  const [orderCart, setOrderCart] = useState<Record<string, number>>({});
  const [returnToOrder, setReturnToOrder] = useState(false);
  const whatsappContactNumber = establishment.whatsapp.replace(/\D/g, '');

  const refreshData = () => {
    setEstablishment(storageService.getEstablishment());
    setReservations(storageService.getReservations());
    setThemes(storageService.getTableThemes());
    setMenuItems(storageService.getMenuItems());
    setServices(storageService.getServices());
    setEvents(storageService.getEvents());
    setGallery(storageService.getGallery());
    setReviews(storageService.getReviews());
    setMessages(storageService.getMessages());
    setVehicles(storageService.getVehicles());
    setApartments(storageService.getApartments());
    setApartmentRequests(storageService.getApartmentRequests());
  };

  useEffect(() => {
    let latestSessionCheck = 0;
    const handleHashChange = async () => {
      const sessionCheck = ++latestSessionCheck;
      if (isCustomerRoute()) {
        setView('customer');
        try {
          await subscribeFirebaseDataToLocalCache(false);
        } catch (error) {
          console.error('Firebase public data could not be loaded:', error);
        }
        return;
      }
      if (!isAdminRoute()) {
        let firebaseAdmin = null;
        if (isFirebaseConfigured) {
          try {
            firebaseAdmin = await getCurrentFirebaseAdmin();
          } catch (error) {
            console.error('Firebase admin session could not be checked:', error);
          }
          if (sessionCheck !== latestSessionCheck) return;
          setCurrentUser(firebaseAdmin
            ? { name: firebaseAdmin.displayName, username: firebaseAdmin.email, role: 'admin' }
            : null);
        }
        setView('public');
        setPublicPage(getPublicPageFromPath());
        try {
          await subscribeFirebaseDataToLocalCache(false);
        } catch (error) {
          console.error('Firebase public data could not be loaded:', error);
        }
        return;
      }

      if (isFirebaseConfigured) {
        let firebaseAdmin = null;
        try {
          firebaseAdmin = await getCurrentFirebaseAdmin();
        } catch (error) {
          console.error('Firebase admin session could not be checked:', error);
        }
        if (sessionCheck !== latestSessionCheck) return;

        if (firebaseAdmin) {
          setCurrentUser({ name: firebaseAdmin.displayName, username: firebaseAdmin.email, role: 'admin' });
          setView('admin');
          try {
            await subscribeFirebaseDataToLocalCache(true);
          } catch (error) {
            console.error('Firebase admin data could not be loaded:', error);
          }
        } else {
          setCurrentUser(null);
          setView('admin-login');
          try {
            await subscribeFirebaseDataToLocalCache(false);
          } catch (error) {
            console.error('Firebase public data could not be loaded:', error);
          }
        }
        return;
      }

      const session = storageService.getAdminSession();
      if (session) {
        setCurrentUser({ name: session.displayName, username: session.username, role: 'Superadmin' });
        setView('admin');
      } else {
        setCurrentUser(null);
        setView('admin-login');
      }
    };

    window.addEventListener('ferrari_data_updated', refreshData);
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    let isMounted = true;
    let latestAuthIdentityCheck = 0;
    let unsubscribeAuth: (() => void) | undefined;
    if (isFirebaseConfigured) {
      void loadFirebaseServices().then(async (services) => {
        if (!services || !isMounted) return;
        const { onAuthStateChanged } = await import('firebase/auth');
        if (!isMounted) return;
        unsubscribeAuth = onAuthStateChanged(services.auth, () => {
          const identityCheck = ++latestAuthIdentityCheck;
          void getCurrentFirebaseAdmin().then((firebaseAdmin) => {
            if (!isMounted || identityCheck !== latestAuthIdentityCheck) return;
            setCurrentUser(firebaseAdmin
              ? { name: firebaseAdmin.displayName, username: firebaseAdmin.email, role: 'admin' }
              : null);
          }).catch((error: unknown) => {
            console.error('Firebase admin identity could not be refreshed:', error);
          });
          void handleHashChange();
        });
      });
    }

    return () => {
      window.removeEventListener('ferrari_data_updated', refreshData);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
      isMounted = false;
      unsubscribeAuth?.();
    };
  }, []);

  const navigateToPage = (page: string) => {
    const nextPage = (page in publicPagePaths ? page : 'hero') as PublicPage;
    setView('public');
    setPublicPage(nextPage);
    window.history.pushState(null, '', publicPagePaths[nextPage]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const discoverService = (service: LoungeService) => {
    if (service === 'restaurant') {
      navigateToPage('commander');
      return;
    }
    setActiveAutomotiveTab(service);
    navigateToPage('services');
  };

  const openAdmin = () => {
    window.history.pushState(null, '', '/admin');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const openCustomerAccount = () => {
    setReturnToOrder(false);
    window.history.pushState(null, '', '/compte');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const offerAccountForOrder = () => {
    setReturnToOrder(true);
    window.history.pushState(null, '', '/compte?retour=commande');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const continueOrderAfterLogin = () => {
    setReturnToOrder(false);
    window.history.pushState(null, '', publicPagePaths.commander);
    setView('public');
    setPublicPage('commander');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: AdminUser) => {
    setCurrentUser(user);
    setView('admin');
    window.history.pushState(null, '', '/admin');
  };

  const handleLogout = () => {
    storageService.logoutAdmin();
    void signOutFirebaseAdmin();
    setCurrentUser(null);
    setView('public');
    setPublicPage('hero');
    window.history.pushState(null, '', '/');
  };

  const backToPublic = () => {
    setReturnToOrder(false);
    setView('public');
    setPublicPage('hero');
    window.history.pushState(null, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'admin-login') {
    return <AdminLogin onSuccess={handleLoginSuccess} onBackToSite={backToPublic} />;
  }

  if (view === 'admin' && currentUser) {
    return (
      <AdminLayout
        user={currentUser}
        stats={storageService.getDashboardStats()}
        reservations={reservations}
        themes={themes}
        menuItems={menuItems}
        services={services}
        messages={messages}
        establishment={establishment}
        apartments={apartments}
        apartmentRequests={apartmentRequests}
        onLogout={handleLogout}
        onBackToSite={backToPublic}
      />
    );
  }

  if (view === 'customer') {
    return <CustomerAccount onBackToSite={backToPublic} onAuthenticated={returnToOrder ? continueOrderAfterLogin : undefined} />;
  }

  const pageLabels: Record<PublicPage, string> = {
    hero: 'Accueil',
    about: 'À propos',
    services: 'Nos services',
    commander: 'Commander',
    reserver: 'Réservation',
    evenements: 'Événements',
    galerie: 'Galerie',
    avis: 'Avis clients',
    contact: 'Contact & localisation',
  };

  const renderPublicPage = () => {
    switch (publicPage) {
      case 'hero':
        return <>
          <Hero
            establishment={establishment}
            onDiscover={() => navigateToPage('services')}
            onReserve={() => navigateToPage('reserver')}
          />
          <About establishment={establishment} />
        </>;
      case 'about':
        return <About establishment={establishment} />;
      case 'services':
        return <>
          <ServiceHub services={services} onDiscover={discoverService} />
          <AutomotiveServices
            vehicles={vehicles}
            activeTab={activeAutomotiveTab}
            onTabChange={setActiveAutomotiveTab}
            phone={establishment.phone}
            whatsapp={establishment.whatsapp}
            apartments={apartments}
          />
        </>;
      case 'commander':
        return <Livraison
          menuItems={menuItems}
          phone={establishment.phone}
          whatsapp={establishment.whatsapp}
          cart={orderCart}
          onQuantityChange={(itemId, delta) => setOrderCart((current) => {
            const quantity = Math.max(0, (current[itemId] || 0) + delta);
            if (quantity === 0) {
              const next = { ...current };
              delete next[itemId];
              return next;
            }
            return { ...current, [itemId]: quantity };
          })}
          onClearCart={() => setOrderCart({})}
          onOfferAccount={offerAccountForOrder}
        />;
      case 'reserver':
        return <ReservationSection themes={themes} phone={establishment.phone} whatsapp={establishment.whatsapp} />;
      case 'evenements':
        return <Evenements events={events} onReserveForEvent={() => navigateToPage('reserver')} />;
      case 'galerie':
        return <Galerie galleryItems={gallery} />;
      case 'avis':
        return <Avis reviews={reviews} whatsapp={establishment.whatsapp} />;
      case 'contact':
        return <Contact establishment={establishment} />;
    }
  };

  return (
    <div
      className="app-root"
      onContextMenu={(event) => {
        if (event.target instanceof Element && event.target.closest('img')) event.preventDefault();
      }}
      onDragStart={(event) => {
        if (event.target instanceof Element && event.target.closest('img')) event.preventDefault();
      }}
    >
      <Navbar
        establishment={establishment}
        activePage={publicPage}
        showAdminLink={isFirebaseConfigured
          && currentUser?.role === 'admin'
          && currentUser.username.toLowerCase() === 'hermannjilla7@gmail.com'}
        onNavigate={navigateToPage}
        onOpenCustomerAccount={openCustomerAccount}
      />

      <main className="site-page-frame">
        <div className="site-page-panel">
          {publicPage !== 'hero' && (
            <div className="site-page-breadcrumb">
              <span>FERRARI LOUNGE 229</span>
              <span className="breadcrumb-separator">/</span>
              <strong>{pageLabels[publicPage]}</strong>
              <button type="button" onClick={() => navigateToPage('hero')}>Accueil</button>
            </div>
          )}
          <div className="site-page-content" key={publicPage}>
            {renderPublicPage()}
          </div>
        </div>
      </main>

      <section className="local-business-seo" aria-labelledby="local-business-seo-title">
        <div className="container local-business-seo-content">
          <h2 id="local-business-seo-title">Ferrari Lounge Cotonou by Auto Craze 229</h2>
          <p>
            Bienvenue chez <strong>Ferrari Lounge</strong>, le premier café-restaurant-lounge inspiré de l'univers Ferrari à <strong>Cotonou, Bénin</strong>. Créé par <strong>Auto Craze 229</strong>, <strong>Ferrari Lounge 229</strong> vous accueille à <strong>Akpakpa</strong> dans une ambiance unique mêlant gastronomie internationale, cuisine africaine, cocktails signature et chicha premium.
          </p>
          <p>
            Que vous cherchiez <strong>Ferrari 229</strong>, <strong>Ferrari Lounge Cotonou</strong> ou <strong>Auto Craze Cotonou</strong>, vous êtes au bon endroit. Notre lounge propose des soirées DJ, des événements exclusifs et une carte riche en pizzas, grillades, burgers et plats du monde entier.
          </p>
          <p className="local-business-seo-contact">
            Ferrari Lounge · Auto Craze 229 · Akpakpa, Cotonou, Bénin · +229 01 42 68 88 37
          </p>
        </div>
      </section>

      <Footer establishment={establishment} onNavigate={navigateToPage} onOpenAdmin={openAdmin} />
      {whatsappContactNumber.length > 0 && (
        <a
          className="floating-whatsapp-button"
          href={`https://wa.me/${whatsappContactNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contacter Ferrari Lounge sur WhatsApp"
          title="Contacter Ferrari Lounge sur WhatsApp"
        >
          <WhatsappIcon size={28} />
        </a>
      )}
    </div>
  );
}

export default App;
