import React, { useEffect, useMemo } from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import Contact from '../components/Contact';
import ContractorRegistration from '../components/ContractorRegistration';
import usePageMetadata from '../hooks/usePageMetadata';
import { servicesByKey, servicesList } from '../data/services';
import FaqAccordion from '../components/FaqAccordion';

const SITE_URL = 'https://allstructuremaintenance.com';

const ServiceNotFound = () => {
  useEffect(() => {
    document.title = 'Page Not Found | All Structure Maintenance';

    // No canonical on a missing page. Valid service pages add it back on mount.
    document.head.querySelector('link[rel="canonical"]')?.remove();

    const robots = document.createElement('meta');
    robots.setAttribute('name', 'robots');
    robots.setAttribute('content', 'noindex');
    robots.setAttribute('data-not-found-robots', '');
    document.head.appendChild(robots);

    return () => robots.remove();
  }, []);

  return (
    <section className="service-hero">
      <div className="container">
        <h1>Page Not Found</h1>
        <p>We couldn&apos;t find that service page.</p>
        <Link to="/services" className="cta-primary">View All Services</Link>
      </div>
    </section>
  );
};

const ServicePage = () => {
  const { serviceKey: paramKey } = useParams();
  const location = useLocation();
  const stateKey = location.state?.serviceKey;
  const key = (paramKey || stateKey || 'restoration').toLowerCase();
  const service = servicesByKey[key];

  if (!service) {
    return <ServiceNotFound />;
  }

  return <ServiceContent service={service} />;
};

const ServiceContent = ({ service }) => {
  const relatedServices = useMemo(
    () => servicesList.filter((item) => item.key !== service.key).slice(0, 3),
    [service.key]
  );

  const relatedLinks = [
    (service.slug === 'remodeling' || service.slug === 'tile') && {
      to: '/services/bathroom-remodeling',
      label: 'Bathroom Remodeling',
    },
    (service.slug === 'remodeling' || service.slug === 'tile' || service.slug === 'bathroom-remodeling') && {
      to: '/services/kitchen-remodeling',
      label: 'Kitchen Remodeling',
    },
    service.slug === 'restoration' && {
      to: '/services/water-damage-cleanup',
      label: 'Water Damage Cleanup & Mitigation',
    },
    (service.slug === 'restoration' || service.slug === 'water-damage-cleanup') && {
      to: '/services/fire-damage-restoration',
      label: 'Fire and Smoke Damage Restoration',
    },
    (service.slug === 'remodeling' || service.slug === 'kitchen-remodeling' || service.slug === 'bathroom-remodeling') && {
      to: '/services/basement-finishing',
      label: 'Basement Finishing',
    },
    (service.slug === 'basement-finishing' || service.slug === 'water-damage-cleanup') && {
      to: '/services/restoration',
      label: 'Water Damage Restoration',
    },
  ].filter(Boolean);

  const structuredData = useMemo(
    () => [
      {
        id: `service-${service.slug}`,
        data: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: service.heroHeading,
          description: service.metaDescription,
          areaServed: service.serviceAreas.map((city) => ({
            '@type': 'City',
            name: city,
          })),
          provider: {
            '@type': 'LocalBusiness',
            name: 'All Structure Maintenance',
            telephone: '+1-203-233-3862',
            url: SITE_URL,
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Meriden',
              addressRegion: 'CT',
              addressCountry: 'US',
            },
          },
          serviceType: service.listTitle,
        },
      },
      {
        id: `faq-${service.slug}`,
        data: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: service.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      },
    ],
    [service]
  );

  usePageMetadata({
    title: service.metaTitle,
    description: service.metaDescription,
    keywords: service.keywords,
    canonicalPath: `/services/${service.slug}`,
    openGraph: {
      title: service.metaTitle,
      description: service.metaDescription,
      type: 'article',
          image: service.heroImage ? `${SITE_URL}${service.heroImage}` : undefined,
      url: `${SITE_URL}/services/${service.slug}`,
    },
    structuredData,
  });

  return (
    <div>
      {/* Hero Section */}
      <section className="service-hero">
        <div className="container">
          <div className={`service-hero-content${service.heroImage ? '' : ' service-hero-content-text'}`}>
            <div className="service-hero-text">
              <h1>{service.heroHeading}</h1>
              {(service.slug === 'restoration' || service.slug === 'bathroom-remodeling' || service.slug === 'kitchen-remodeling' || service.slug === 'fire-damage-restoration' || service.slug === 'basement-finishing' || service.slug === 'water-damage-cleanup') && <ContractorRegistration />}
              <p className="service-hero-description">
                {service.overview}
              </p>
              {service.slug !== 'bathroom-remodeling' && service.slug !== 'kitchen-remodeling' && service.slug !== 'fire-damage-restoration' && service.slug !== 'basement-finishing' && service.slug !== 'water-damage-cleanup' && (
                <p>
                  As licensed general contractors serving {service.serviceAreas[0]} and nearby Connecticut towns, we manage every stage—from planning and permits to the final walkthrough—so you can enjoy stress-free results. Whether you need {service.primaryKeyword.toLowerCase()} or want to explore related upgrades, our team delivers craftsmanship and real local references.
                </p>
              )}
              {service.externalResource && (
                <p className="service-external-resource">
                  Stay informed: review the latest guidelines from{' '}
                  <a href={service.externalResource.url} target="_blank" rel="noopener noreferrer">
                    {service.externalResource.label}
                  </a>{' '}
                  to ensure your project meets Connecticut standards.
                </p>
              )}
            </div>
            {service.heroImage && (
              <div className="service-hero-image">
                <img
                  src={service.heroImage}
                  alt={service.heroAlt || `${service.heroHeading} by All Structure Maintenance`}
                />
              </div>
            )}
          </div>
          <div className="service-hero-actions">
            <a href="#contact-section" className="cta-primary">
              <span aria-hidden="true">⭐</span>
              <span>{service.ctaLabel || 'Get Free Estimate'}</span>
            </a>
            <a href="tel:2032333862" className="cta-secondary">
              <span aria-hidden="true">📞</span>
              <span>Call 203.233.3862</span>
            </a>
          </div>
        </div>
      </section>

      {/* Key Offerings */}
      <section className="service-details">
        <div className="container">
          <h2>What&apos;s Included in Our {service.listTitle}</h2>
          <div className="service-details-grid">
            {service.services.map((item) => (
              <div key={item.title} className="service-detail-card">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
          {relatedLinks.length > 0 && (
            <div className="service-related-links">
              <span className="service-related-links-label">Related services:</span>
              {relatedLinks.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Service Areas */}
      <section className="service-areas">
        <div className="container">
          <h2>Service Areas Across Central Connecticut</h2>
          <p>
            We regularly perform {service.primaryKeyword.toLowerCase()} projects in:
          </p>
          <ul className="service-areas-list">
            {service.serviceAreas.map((area) => (
              <li key={area}>📍 {area}</li>
            ))}
          </ul>
          {service.areaNote && <p>{service.areaNote}</p>}
        </div>
      </section>

      {service.gallery?.length > 0 && (
        <section className="service-details">
          <div className="container">
            <h2>{service.galleryHeading || 'Bathroom Remodel Photos'}</h2>
            <div className="portfolio-grid">
              {service.gallery.map((photo) => (
                <div key={photo.src} className="portfolio-single-image">
                  <img src={photo.src} alt={photo.alt} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Process Section */}
      <section className="service-process">
        <div className="container">
          <h2>How Our Process Works</h2>
          <div
            className="process-steps"
            style={{ '--process-count': service.process.length }}
          >
            {service.process.map((step, index) => (
              <div key={step.text} className="process-step">
                <div className="process-icon">{step.icon}</div>
                <div className="process-number">{index + 1}</div>
                <div className="process-text">{step.text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="service-benefits">
        <div className="container">
          <h2>Why Connecticut Clients Trust Us</h2>
          <div className="benefits-grid">
            {service.benefits.map((benefit) => (
              <div key={benefit} className="benefit-item">
                <span className="benefit-check">✅</span>
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="service-faq">
        <div className="container">
          <h2>{service.listTitle} FAQs</h2>
          <FaqAccordion items={service.faq} />
        </div>
      </section>

      {/* Related Services */}
      <section className="service-related related-services-section">
        <div className="container">
          <h2>Related Services You May Need</h2>
          <div className="related-services-grid">
            {relatedServices.map((item) => (
              <div key={item.key} className="related-service-card">
                <div className="related-service-icon">{item.icon}</div>
                <h3>{item.listTitle}</h3>
                <p>{item.cardDescription}</p>
                <Link to={`/services/${item.slug}`} className="service-btn">
                  <span>Explore {item.listTitle}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="service-cta">
        <div className="container">
          <div className="service-cta-card">
            <h2>Let&apos;s Plan Your Next Project</h2>
            <p>{service.ctaBlurb}</p>
            <div className="cta-buttons">
              <a href="tel:2032333862" className="cta-primary">
                <span aria-hidden="true">📞</span>
                <span>Call 203.233.3862</span>
              </a>
              <Link to="/contact" className="cta-secondary">Request a Detailed Estimate</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <div id="contact-section">
        <Contact />
      </div>
    </div>
  );
};

export default ServicePage;

