import React from 'react';
import type { EstablishmentConfig } from '../../types';
import './About.css';

interface AboutProps {
  establishment: EstablishmentConfig;
}

export const About: React.FC<AboutProps> = ({ establishment }) => (
  <section id="about" className="section-wrapper about-section">
    <div className="container">
      <header className="history-heading">
        <div className="section-tag">Notre Histoire</div>
        <h2 className="section-title">De la mécanique à la gastronomie</h2>
      </header>

      <div className="history-timeline">
        <article className="history-step history-step-left">
          <div className="history-card">
            <span className="history-era">Les origines</span>
            <h3>Auto Craze 229</h3>
            <p>
              Tout a commencé avec un garage automobile à Akpakpa. <strong>Auto Craze 229</strong>,
              c’était la passion de la mécanique, le style et la performance. L’esprit racing était déjà là.
            </p>
            <img src="/logo-auto-craze.jpeg" alt="Auto Craze 229" loading="lazy" />
          </div>
          <span className="history-marker" aria-hidden="true">01</span>
        </article>

        <article className="history-step history-step-right">
          <div className="history-card">
            <span className="history-era">L’évolution</span>
            <h3>Les Chill Out</h3>
            <p>
              Un jour, l’idée est née : pourquoi ne pas créer un espace de détente ? Les vendredis,
              samedis et dimanches, le garage s’est transformé en lieu de vie.
            </p>
            <span className="history-vibe">Chill Out Vibes</span>
          </div>
          <span className="history-marker" aria-hidden="true">02</span>
        </article>

        <article className="history-step history-step-left">
          <div className="history-card">
            <span className="history-era">Aujourd’hui</span>
            <h3>{establishment.name}</h3>
            <p>
              Le garage a déménagé, et l’espace s’est totalement transformé en un Café-Resto-Lounge
              unique à Cotonou. L’esprit mécanique vit toujours dans chaque détail.{' '}
              <strong>Ferrari Lounge by Auto Craze 229.</strong>
            </p>
            <img src="/logo-ferrari-lounge.jpeg" alt="Ferrari Lounge Logo" loading="lazy" />
          </div>
          <span className="history-marker" aria-hidden="true">03</span>
        </article>
      </div>
    </div>
  </section>
);
