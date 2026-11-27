import React from 'react';
import type { ServiceItem } from '../../types';
import { ArrowRightIcon, CarIcon, MapPinIcon, PhoneIcon, UtensilsIcon } from '../common/Icons';
import './ServiceHub.css';

export type AutomotiveTab = 'location' | 'depannage' | 'appartements';
export type LoungeService = 'restaurant' | AutomotiveTab;

interface ServiceHubProps {
  services: ServiceItem[];
  onDiscover: (service: LoungeService) => void;
}

const serviceIcons: Record<LoungeService, React.ReactNode> = {
  restaurant: <UtensilsIcon size={20} />,
  location: <CarIcon size={20} />,
  depannage: <PhoneIcon size={20} />,
  appartements: <MapPinIcon size={20} />,
};

const requiredServiceCards: ServiceItem[] = [
  {
    id: 'discovery-menu', title: 'Menu', tagline: 'Ferrari Lounge 229',
    shortDescription: 'Découvrez la carte et passez votre commande en ligne ou par WhatsApp.',
    fullDescription: 'Consultez le menu Ferrari Lounge et commandez vos plats et boissons.',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=85',
    category: 'restaurant', isActive: true, highlights: [],
  },
  {
    id: 'discovery-apartments', title: 'Location d’appartements', tagline: 'Séjours & hébergement',
    shortDescription: 'Consultez les logements disponibles et envoyez une demande de séjour.',
    fullDescription: 'Découvrez les appartements proposés à la location à Cotonou.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56c9a?auto=format&fit=crop&w=1200&q=85',
    category: 'appartements', isActive: true, highlights: [],
  },
];

export const ServiceHub: React.FC<ServiceHubProps> = ({ services, onDiscover }) => {
  const discoverableServices = services.filter((service) => service.isActive);
  const serviceCards = [
    ...discoverableServices,
    ...requiredServiceCards.filter((required) => !discoverableServices.some((service) => service.category === required.category)),
  ];

  return (
  <section id="services" className="section-wrapper service-hub-section">
    <div className="container">
      <header className="service-hub-header text-center">
        <span className="section-tag">Ferrari Lounge 229</span>
        <h2 className="section-title">Découvrez nos services</h2>
        <p className="section-description mx-auto">
          Choisissez un service pour consulter les informations disponibles et contacter directement l’équipe.
        </p>
      </header>

      <div className="service-hub-grid">
        {serviceCards.map((service) => (
          <article className="service-hub-card" key={service.id}>
            <img src={service.image} alt={service.title} loading="lazy" />
            <div className="service-hub-shade" />
            <div className="service-hub-content">
              <span className="service-hub-icon" aria-hidden="true">{serviceIcons[service.category]}</span>
              <h3>{service.category === 'restaurant' ? 'Menu' : service.category === 'appartements' ? 'Location d’appartements' : service.title}</h3>
              <p>{service.shortDescription}</p>
              <button className="btn btn-outline-gold" type="button" onClick={() => onDiscover(service.category)}>
                Découvrir <ArrowRightIcon size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
  );
};
